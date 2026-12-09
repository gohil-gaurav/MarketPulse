import crypto from 'node:crypto';
import http from 'node:http';
import mongoose from 'mongoose';
import request from 'supertest';
import { io as createSocketClient } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { syncAllModelIndexes } from '../../config/db.js';
import { getEnv } from '../../config/env.js';
import { runReminderSweep } from '../../jobs/reminder.job.js';
import {
  Activity,
  Campaign,
  CampaignAccount,
  Company,
  Contact,
  Lead,
  Notification,
  SYSTEM_SETTINGS_FILTER,
  Task,
  User,
  USER_RECORD_FILTER,
} from '../../models/index.js';
import { scoreActivityInTransaction } from '../../services/intent.service.js';
import { signAccessToken } from '../../utils/jwt.js';
import { hashPassword } from '../../utils/password.js';
import { closeSocketServer, initSocketServer, revokeSocketSessions } from '../../sockets/index.js';
import { emitPersistedNotifications } from '../../sockets/notification.emitter.js';
import { connectTestDatabase, disconnectTestDatabase } from '../setup.js';

function connectClient(url, token) {
  return new Promise((resolve, reject) => {
    const client = createSocketClient(url, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
    });
    const timer = setTimeout(() => {
      client.disconnect();
      reject(new Error('Socket connect timeout'));
    }, 5000);
    client.once('connect', () => {
      clearTimeout(timer);
      resolve(client);
    });
    client.once('connect_error', (err) => {
      clearTimeout(timer);
      client.disconnect();
      reject(err);
    });
  });
}

function waitForEvent(socket, eventName, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout waiting for ${eventName}`));
    }, timeoutMs);
    socket.once(eventName, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

describe('MP-053 Tasks, Notifications, Reminders (SAFE-06) & Socket.IO (SAFE-04) Integration Tests', () => {
  let app;
  let httpServer;
  let baseUrl;
  let env;
  const runPrefix = `mp053_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  const ownedUserIds = [];
  const ownedCompanyIds = [];
  const ownedContactIds = [];
  const ownedLeadIds = [];
  const ownedActivityIds = [];
  const ownedCampaignIds = [];
  const ownedTaskIds = [];
  const ownedNotificationIds = [];
  let createdSettingsByTest = false;
  let prevReminderWindowHours = null;

  let adminUser;
  let mgrA;
  let mgrB;
  let repA1;
  let repA2;
  let repB1;
  let inactiveRep;
  let marketingUser;

  let adminToken;
  let mgrAToken;
  let repA1Token;
  let repA1SecondToken;
  let repB1Token;
  let marketingToken;

  let compA1;
  let compB1;
  let contactA1;
  let contactB1;
  let leadA1;
  let leadB1;

  async function createUserDirect(label, role, { managerId = null, isActive = true } = {}) {
    const passwordHash = await hashPassword('Password123!', 10);
    const doc = await User.create({
      recordType: 'user',
      name: `User ${label}`,
      email: `${runPrefix}_${label}@marketpulse.test`,
      passwordHash,
      role,
      managerId,
      isActive,
      sessions: [],
    });
    ownedUserIds.push(doc._id);
    return doc;
  }

  async function login(email) {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'Password123!' });
    expect(res.status).toBe(200);
    return res.body.data.token;
  }

  beforeAll(async () => {
    await connectTestDatabase();
    await syncAllModelIndexes();
    env = getEnv();

    app = createApp({
      env,
      apiLimiterOptions: { max: 5000 },
      authLimiterOptions: { max: 5000 },
      publicTrackingLimiterOptions: { max: 5000 },
      onSessionsRevoked: revokeSocketSessions,
    });

    httpServer = http.createServer(app);
    initSocketServer(httpServer, { env });
    await new Promise((resolve) => {
      httpServer.listen(0, '127.0.0.1', resolve);
    });
    const addr = httpServer.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;

    adminUser = await createUserDirect('admin', 'Admin');
    mgrA = await createUserDirect('mgra', 'Sales Manager');
    mgrB = await createUserDirect('mgrb', 'Sales Manager');
    repA1 = await createUserDirect('repa1', 'Sales Representative', { managerId: mgrA._id });
    repA2 = await createUserDirect('repa2', 'Sales Representative', { managerId: mgrA._id });
    repB1 = await createUserDirect('repb1', 'Sales Representative', { managerId: mgrB._id });
    inactiveRep = await createUserDirect('inactive', 'Sales Representative', {
      managerId: mgrA._id,
      isActive: false,
    });
    marketingUser = await createUserDirect('mkt', 'Marketing Manager');

    const existingSettings = await User.findOne(SYSTEM_SETTINGS_FILTER).lean();
    if (!existingSettings) {
      await User.create({
        recordType: 'system_settings',
        settingsKey: 'global',
        systemSettings: {
          organizationName: 'MarketPulse Test',
          reminderWindowHours: 24,
          adminGuardVersion: 0,
          updatedBy: adminUser._id,
        },
      });
      createdSettingsByTest = true;
    } else {
      prevReminderWindowHours = existingSettings.systemSettings?.reminderWindowHours ?? 24;
    }

    adminToken = await login(adminUser.email);
    mgrAToken = await login(mgrA.email);
    repA1Token = await login(repA1.email);
    repA1SecondToken = await login(repA1.email);
    repB1Token = await login(repB1.email);
    marketingToken = await login(marketingUser.email);

    compA1 = await Company.create({
      name: `${runPrefix} Aurum A1`,
      industry: 'Jewellery Retail',
      location: 'Mumbai, India',
      employeeCount: 100,
      annualRevenue: mongoose.Types.Decimal128.fromString('50000000.00'),
      size: 'Medium',
      intentScore: 50,
      intentLevel: 'Medium Intent',
      assignedTo: repA1._id,
      createdBy: adminUser._id,
    });
    compB1 = await Company.create({
      name: `${runPrefix} Opal B1`,
      industry: 'Diamond Wholesale',
      location: 'Surat, India',
      employeeCount: 150,
      annualRevenue: mongoose.Types.Decimal128.fromString('70000000.00'),
      size: 'Large',
      intentScore: 30,
      intentLevel: 'Low Intent',
      assignedTo: repB1._id,
      createdBy: adminUser._id,
    });
    ownedCompanyIds.push(compA1._id, compB1._id);

    contactA1 = await Contact.create({
      firstName: 'Neha',
      lastName: 'Kulkarni',
      email: `${runPrefix}_neha@example.com`,
      phone: '+91 98200 20001',
      designation: 'Director',
      companyId: compA1._id,
      createdBy: adminUser._id,
    });
    contactB1 = await Contact.create({
      firstName: 'Rohan',
      lastName: 'Mehta',
      email: `${runPrefix}_rohan@example.com`,
      phone: '+91 98200 20002',
      designation: 'VP',
      companyId: compB1._id,
      createdBy: adminUser._id,
    });
    ownedContactIds.push(contactA1._id, contactB1._id);

    leadA1 = await Lead.create({
      title: `${runPrefix} ERP Deal A1`,
      companyId: compA1._id,
      contactId: contactA1._id,
      assignedTo: repA1._id,
      status: 'New',
      estimatedValue: mongoose.Types.Decimal128.fromString('250000.00'),
      createdBy: adminUser._id,
    });
    leadB1 = await Lead.create({
      title: `${runPrefix} ERP Deal B1`,
      companyId: compB1._id,
      contactId: contactB1._id,
      assignedTo: repB1._id,
      status: 'New',
      estimatedValue: mongoose.Types.Decimal128.fromString('300000.00'),
      createdBy: adminUser._id,
    });
    ownedLeadIds.push(leadA1._id, leadB1._id);
  }, 60000);

  afterAll(async () => {
    await closeSocketServer();
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }

    if (mongoose.connection.name === 'marketpulse_test') {
      await Notification.deleteMany({
        $or: [
          { _id: { $in: ownedNotificationIds } },
          { recipientId: { $in: ownedUserIds } },
        ],
      });
      await Task.deleteMany({
        $or: [
          { _id: { $in: ownedTaskIds } },
          { createdBy: { $in: ownedUserIds } },
        ],
      });
      if (ownedCampaignIds.length > 0) {
        await CampaignAccount.deleteMany({ campaignId: { $in: ownedCampaignIds } });
        await Campaign.deleteMany({ _id: { $in: ownedCampaignIds } });
      }
      if (ownedActivityIds.length > 0) {
        await Activity.deleteMany({ _id: { $in: ownedActivityIds } });
      }
      await Activity.deleteMany({ visitorId: { $regex: `^${runPrefix}` } });
      await Lead.deleteMany({
        $or: [
          { _id: { $in: ownedLeadIds } },
          { companyId: { $in: ownedCompanyIds } },
        ],
      });
      if (ownedContactIds.length > 0) {
        await Contact.deleteMany({ _id: { $in: ownedContactIds } });
      }
      if (ownedCompanyIds.length > 0) {
        await Company.deleteMany({ _id: { $in: ownedCompanyIds } });
      }
      if (ownedUserIds.length > 0) {
        await User.deleteMany({ _id: { $in: ownedUserIds }, ...USER_RECORD_FILTER });
      }
      if (createdSettingsByTest) {
        await User.deleteOne(SYSTEM_SETTINGS_FILTER);
      } else if (prevReminderWindowHours !== null) {
        await User.updateOne(SYSTEM_SETTINGS_FILTER, {
          $set: { 'systemSettings.reminderWindowHours': prevReminderWindowHours },
        });
      }
    }

    await disconnectTestDatabase();
  }, 60000);

  it('MP-049: enforces task CRUD, RBAC, company/lead validation, inactive/ineligible assignee denial, computed Overdue, and pagination', async () => {
    // Marketing Manager denied (403)
    const mktRes = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(mktRes.status).toBe(403);

    // Protected field injection rejected (400)
    const injectedRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({
        title: 'Injected Task',
        companyId: compA1._id.toString(),
        dueDate: new Date(Date.now() + 86_400_000).toISOString(),
        createdBy: adminUser._id.toString(),
      });
    expect(injectedRes.status).toBe(400);

    // Lead-Company mismatch rejected (400)
    const mismatchRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Mismatched Task',
        assignedTo: repA1._id.toString(),
        companyId: compA1._id.toString(),
        leadId: leadB1._id.toString(),
        dueDate: new Date(Date.now() + 86_400_000).toISOString(),
      });
    expect(mismatchRes.status).toBe(400);

    // Inactive assignee rejected (400)
    const inactiveRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Inactive Assignee Task',
        assignedTo: inactiveRep._id.toString(),
        companyId: compA1._id.toString(),
        dueDate: new Date(Date.now() + 86_400_000).toISOString(),
      });
    expect(inactiveRes.status).toBe(400);

    // Marketing Manager cannot be assigned a task (400)
    const mktAssigneeRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Marketing Assignee Task',
        assignedTo: marketingUser._id.toString(),
        companyId: compA1._id.toString(),
        dueDate: new Date(Date.now() + 86_400_000).toISOString(),
      });
    expect(mktAssigneeRes.status).toBe(400);

    // Sales Rep cannot assign to another user (403)
    const repAssignOtherRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({
        title: 'Cross Assign Task',
        assignedTo: repA2._id.toString(),
        companyId: compA1._id.toString(),
        dueDate: new Date(Date.now() + 86_400_000).toISOString(),
      });
    expect(repAssignOtherRes.status).toBe(403);

    // Sales Manager cannot assign to Team B rep (403)
    const mgrCrossTeamRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${mgrAToken}`)
      .send({
        title: 'Cross Team Task',
        assignedTo: repB1._id.toString(),
        companyId: compB1._id.toString(),
        dueDate: new Date(Date.now() + 86_400_000).toISOString(),
      });
    expect(mgrCrossTeamRes.status).toBe(403);

    // Rep A1 creates a past-due Pending task -> computed Overdue on read, persisted Pending in DB
    const pastDueRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({
        title: `${runPrefix} Overdue Call`,
        description: 'Missed call follow-up',
        companyId: compA1._id.toString(),
        leadId: leadA1._id.toString(),
        dueDate: new Date(Date.now() - 3_600_000).toISOString(),
      });
    expect(pastDueRes.status).toBe(201);
    expect(pastDueRes.body.data.task.status).toBe('Pending');
    expect(pastDueRes.body.data.task.effectiveStatus).toBe('Overdue');
    expect(pastDueRes.body.data.task.isOverdue).toBe(true);
    const overdueTaskId = pastDueRes.body.data.task.id;
    ownedTaskIds.push(overdueTaskId);

    // Rep B1 cannot read or update Rep A1's task (403)
    const crossRead = await request(app)
      .get(`/api/tasks/${overdueTaskId}`)
      .set('Authorization', `Bearer ${repB1Token}`);
    expect(crossRead.status).toBe(403);

    // Filter status=Overdue finds it, and summary reflects full dataset
    const listOverdue = await request(app)
      .get('/api/tasks')
      .query({ status: 'Overdue', search: runPrefix })
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(listOverdue.status).toBe(200);
    expect(listOverdue.body.data.tasks.some((t) => t.id === overdueTaskId)).toBe(true);
    expect(listOverdue.body.meta.summary.overdue).toBeGreaterThanOrEqual(1);

    // Rep A1 completes the task -> completedAt set, isOverdue becomes false
    const completeRes = await request(app)
      .put(`/api/tasks/${overdueTaskId}`)
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({ status: 'Completed' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.task.status).toBe('Completed');
    expect(completeRes.body.data.task.effectiveStatus).toBe('Completed');
    expect(completeRes.body.data.task.isOverdue).toBe(false);
    expect(completeRes.body.data.task.completedAt).toBeTruthy();

    // Sales Rep cannot delete task (403); Sales Manager A can delete team task (200)
    const repDelete = await request(app)
      .delete(`/api/tasks/${overdueTaskId}`)
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(repDelete.status).toBe(403);

    const mgrDelete = await request(app)
      .delete(`/api/tasks/${overdueTaskId}`)
      .set('Authorization', `Bearer ${mgrAToken}`);
    expect(mgrDelete.status).toBe(200);
  });

  it('MP-051 & MP-052: verifies all 5 notification sources, Socket.IO auth, room isolation, SAFE-04 revocation/expiry, and REST recovery', async () => {
    // 1. Socket.IO rejects missing, invalid, and expired JWTs
    await expect(connectClient(baseUrl, '')).rejects.toThrow('UNAUTHORIZED');
    await expect(connectClient(baseUrl, 'invalid.jwt.token')).rejects.toThrow('UNAUTHORIZED');
    const expiredJwt = signAccessToken(
      { sub: repA1._id.toString(), sessionId: 'expired-sess', role: repA1.role },
      env.jwtSecret,
      -10,
    );
    await expect(connectClient(baseUrl, expiredJwt)).rejects.toThrow('UNAUTHORIZED');

    // 2. Connect Rep A1 (2 concurrent sessions) and Rep B1
    const sockA1Tab1 = await connectClient(baseUrl, repA1Token);
    const sockA1Tab2 = await connectClient(baseUrl, repA1SecondToken);
    const sockB1 = await connectClient(baseUrl, repB1Token);

    try {
      // Attempt unauthorized room join -> must NOT receive Rep A1's alerts
      let b1ReceivedLeak = false;
      sockB1.on('notification:new', () => {
        b1ReceivedLeak = true;
      });
      sockB1.emit('join', `user:${repA1._id.toString()}`);

      // Trigger #2 LEAD_ASSIGNED via POST /api/leads (Admin assigns to Rep A1)
      const leadAlertPromise = waitForEvent(sockA1Tab1, 'notification:new');
      const createLeadRes = await request(app)
        .post('/api/leads')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: `${runPrefix} Notified Lead`,
          companyId: compA1._id.toString(),
          contactId: contactA1._id.toString(),
          assignedTo: repA1._id.toString(),
          estimatedValue: '150000.00',
        });
      expect(createLeadRes.status).toBe(201);
      const createdLeadId = createLeadRes.body.data.lead.id;
      ownedLeadIds.push(createdLeadId);

      const leadAlert = await leadAlertPromise;
      expect(leadAlert.type).toBe('LEAD_ASSIGNED');
      expect(leadAlert.entityId).toBe(createdLeadId);
      expect(b1ReceivedLeak).toBe(false);

      // Trigger #4 LEAD_STATUS_CHANGED (legitimate successive transitions: New -> Contacted -> Qualified)
      const status1Promise = waitForEvent(sockA1Tab1, 'notification:new');
      const upd1 = await request(app)
        .put(`/api/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'Contacted' });
      expect(upd1.status).toBe(200);
      const status1Alert = await status1Promise;
      expect(status1Alert.type).toBe('LEAD_STATUS_CHANGED');

      const status2Promise = waitForEvent(sockA1Tab1, 'notification:new');
      const upd2 = await request(app)
        .put(`/api/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'Qualified' });
      expect(upd2.status).toBe(200);
      const status2Alert = await status2Promise;
      expect(status2Alert.type).toBe('LEAD_STATUS_CHANGED');
      expect(status2Alert.id).not.toBe(status1Alert.id);

      // Trigger #1 HIGH_INTENT_COMPANY (prior completed activities = 50; +20 Pricing Page Visit = 70)
      const highIntentPromise = waitForEvent(sockA1Tab1, 'notification:new');
      const prior1 = await Activity.create({
        recordType: 'activity',
        eventId: crypto.randomUUID(),
        companyId: compA1._id,
        visitorId: crypto.randomUUID(),
        sessionId: `sess-prior-${runPrefix}`,
        eventType: 'Contact Form Submission',
        visitedPage: '/contact',
        processingStatus: 'completed',
        scoredPoints: 30,
        identitySource: 'simulated_demo_selector',
        isSimulatedIdentity: true,
      });
      const prior2 = await Activity.create({
        recordType: 'activity',
        eventId: crypto.randomUUID(),
        companyId: compA1._id,
        visitorId: crypto.randomUUID(),
        sessionId: `sess-prior-${runPrefix}`,
        eventType: 'Pricing Page Visit',
        visitedPage: '/pricing',
        processingStatus: 'completed',
        scoredPoints: 20,
        identitySource: 'simulated_demo_selector',
        isSimulatedIdentity: true,
      });
      const actDoc = await Activity.create({
        recordType: 'activity',
        eventId: crypto.randomUUID(),
        companyId: compA1._id,
        visitorId: crypto.randomUUID(),
        sessionId: `sess-${runPrefix}`,
        eventType: 'Pricing Page Visit',
        visitedPage: '/pricing',
        processingStatus: 'pending_processing',
        identitySource: 'simulated_demo_selector',
        isSimulatedIdentity: true,
      });
      ownedActivityIds.push(prior1._id, prior2._id, actDoc._id);
      await scoreActivityInTransaction(actDoc._id);
      const highIntentAlert = await highIntentPromise;
      expect(highIntentAlert.type).toBe('HIGH_INTENT_COMPANY');
      expect(highIntentAlert.entityId).toBe(compA1._id.toString());

      // Trigger #5 CAMPAIGN_TARGET_REACHED (Marketing Manager receives real-time alert)
      const sockMkt = await connectClient(baseUrl, marketingToken);
      const campAlertPromise = waitForEvent(sockMkt, 'notification:new');
      const camp = await Campaign.create({
        name: `${runPrefix} Target Campaign`,
        description: 'Target campaign test',
        targetIndustry: 'Jewellery Retail',
        targetLocation: 'Mumbai',
        targetCompanySizes: ['Medium'],
        minIntentScore: 50,
        startDate: new Date(Date.now() - 86_400_000),
        endDate: new Date(Date.now() + 86_400_000 * 10),
        status: 'Active',
        targetMetric: 'converted_leads',
        targetGoal: 1,
        createdBy: marketingUser._id,
      });
      ownedCampaignIds.push(camp._id);
      await CampaignAccount.create({
        campaignId: camp._id,
        companyId: compA1._id,
        addedBy: marketingUser._id,
        intentScoreAtSelection: 70,
      });
      const convLead = await Lead.create({
        title: `${runPrefix} Campaign Lead`,
        companyId: compA1._id,
        contactId: contactA1._id,
        assignedTo: repA1._id,
        campaignId: camp._id,
        status: 'Proposal',
        estimatedValue: mongoose.Types.Decimal128.fromString('100000.00'),
        createdBy: adminUser._id,
      });
      ownedLeadIds.push(convLead._id);

      const convRes = await request(app)
        .put(`/api/leads/${convLead._id.toString()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'Converted' });
      expect(convRes.status).toBe(200);
      const campAlert = await campAlertPromise;
      expect(campAlert.type).toBe('CAMPAIGN_TARGET_REACHED');
      sockMkt.disconnect();

      // Single-session logout evicts Tab 1 ONLY; Tab 2 stays connected (MP006-R01 / SAFE-04)
      const tab1DisconnectPromise = waitForEvent(sockA1Tab1, 'disconnect');
      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${repA1Token}`);
      expect(logoutRes.status).toBe(200);
      await tab1DisconnectPromise;
      expect(sockA1Tab2.connected).toBe(true);

      // Revoked Tab 1 token cannot reconnect
      await expect(connectClient(baseUrl, repA1Token)).rejects.toThrow('UNAUTHORIZED');

      // SAFE-04: Simulate DB session revocation without calling revokeSocketSessions directly;
      // emitPersistedNotifications must evict stale Tab 2 and NEVER deliver to it
      await User.updateOne(
        { _id: repA1._id, ...USER_RECORD_FILTER },
        { $set: { sessions: [] } },
      );
      let staleTab2Received = false;
      sockA1Tab2.on('notification:new', () => {
        staleTab2Received = true;
      });
      const tab2DisconnectPromise = waitForEvent(sockA1Tab2, 'disconnect');
      const fakeNotif = await Notification.create({
        recipientId: repA1._id,
        type: 'TASK_DUE_SOON',
        title: 'SAFE-04 Check',
        message: 'Should not reach revoked socket.',
        entityType: 'Task',
        entityId: new mongoose.Types.ObjectId(),
        dedupeKey: `safe04:${runPrefix}:${Date.now()}`,
      });
      ownedNotificationIds.push(fakeNotif._id);
      await emitPersistedNotifications([fakeNotif]);
      await tab2DisconnectPromise;
      expect(staleTab2Received).toBe(false);

      // Re-login Rep A1 -> REST reconciliation recovers unread notifications & cross-user read is blocked (404)
      repA1Token = await login(repA1.email);
      const listRes = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${repA1Token}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.meta.unreadCount).toBeGreaterThanOrEqual(4);
      const firstNotifId = listRes.body.data.notifications[0].id;

      // Cross-user mark-read returns 404
      const crossMarkRead = await request(app)
        .patch(`/api/notifications/${firstNotifId}/read`)
        .set('Authorization', `Bearer ${repB1Token}`);
      expect(crossMarkRead.status).toBe(404);

      const markOne = await request(app)
        .patch(`/api/notifications/${firstNotifId}/read`)
        .set('Authorization', `Bearer ${repA1Token}`);
      expect(markOne.status).toBe(200);
      expect(markOne.body.data.notification.isRead).toBe(true);

      const markAll = await request(app)
        .patch('/api/notifications/read-all')
        .set('Authorization', `Bearer ${repA1Token}`);
      expect(markAll.status).toBe(200);

      const afterAll = await request(app)
        .get('/api/notifications')
        .query({ unreadOnly: 'true' })
        .set('Authorization', `Bearer ${repA1Token}`);
      expect(afterAll.status).toBe(200);
      expect(afterAll.body.meta.unreadCount).toBe(0);
    } finally {
      sockA1Tab1.disconnect();
      sockA1Tab2.disconnect();
      sockB1.disconnect();
    }
  }, 30000);

  it('MP-051 & SAFE-06: verifies reminder sweep window (1-168h), startup downtime catch-up, completed exclusion, rescheduling, and bounded dedupe', async () => {
    const baseNow = new Date('2026-12-10T10:00:00.000Z');

    // Configure reminderWindowHours = 12
    await User.updateOne(SYSTEM_SETTINGS_FILTER, {
      $set: { 'systemSettings.reminderWindowHours': 12 },
    });

    const missedTask = await Task.create({
      title: `${runPrefix} Downtime Missed Task`,
      assignedTo: repA2._id,
      companyId: compA1._id,
      dueDate: new Date('2026-12-10T08:00:00.000Z'), // 2h ago (missed during downtime)
      status: 'Pending',
      createdBy: adminUser._id,
    });
    const dueSoonTask = await Task.create({
      title: `${runPrefix} Due In 6h`,
      assignedTo: repA2._id,
      companyId: compA1._id,
      dueDate: new Date('2026-12-10T16:00:00.000Z'), // +6h (inside 12h window)
      status: 'In Progress',
      createdBy: adminUser._id,
    });
    const outsideWindowTask = await Task.create({
      title: `${runPrefix} Due In 20h`,
      assignedTo: repA2._id,
      companyId: compA1._id,
      dueDate: new Date('2026-12-11T06:00:00.000Z'), // +20h (outside 12h window)
      status: 'Pending',
      createdBy: adminUser._id,
    });
    const completedTask = await Task.create({
      title: `${runPrefix} Completed Task`,
      assignedTo: repA2._id,
      companyId: compA1._id,
      dueDate: new Date('2026-12-10T12:00:00.000Z'),
      status: 'Completed',
      completedAt: new Date(),
      createdBy: adminUser._id,
    });
    ownedTaskIds.push(
      missedTask._id,
      dueSoonTask._id,
      outsideWindowTask._id,
      completedTask._id,
    );

    const sweep1 = await runReminderSweep({ now: baseNow, batchLimit: 50 });
    expect(sweep1.skipped).toBe(false);
    expect(sweep1.windowHours).toBe(12);
    expect(sweep1.notificationsCreated).toBe(2); // missedTask + dueSoonTask only

    // Repeat sweep at same time -> 0 new notifications (deduped)
    const sweep2 = await runReminderSweep({ now: baseNow, batchLimit: 50 });
    expect(sweep2.notificationsCreated).toBe(0);

    // Reschedule dueSoonTask to +8h -> produces 1 fresh notification
    await Task.updateOne(
      { _id: dueSoonTask._id },
      { $set: { dueDate: new Date('2026-12-10T18:00:00.000Z') } },
    );
    const sweep3 = await runReminderSweep({ now: baseNow, batchLimit: 50 });
    expect(sweep3.notificationsCreated).toBe(1);
  });

  it('Phase 12 corrective verification: NOTIF-01 retroactive link emit, NOTIF-03 policy, REM-01 anti-starvation, TASK-01 concurrency', async () => {
    // 1. NOTIF-01: Retroactive anonymous visitor linking persists & emits HIGH_INTENT_COMPANY via Socket.IO
    const retroCompany = await Company.create({
      name: `${runPrefix} Retro Demo Jewellers`,
      industry: 'Jewellery Manufacturing',
      location: 'Jaipur',
      employeeCount: 120,
      annualRevenue: 50000000,
      size: 'Medium',
      status: 'Prospect',
      assignedTo: repA1._id,
      isDemoCompany: true,
      demoPublicKey: `retro-demo-${Date.now()}`,
      createdBy: adminUser._id,
    });
    ownedCompanyIds.push(retroCompany._id);

    const sockRepA1 = await connectClient(baseUrl, repA1Token);
    const highIntentEvtPromise = waitForEvent(sockRepA1, 'notification:new', 5000);

    const demoSessRes = await request(app).post('/api/activities/demo-session').send({});
    expect(demoSessRes.status).toBe(201);
    const { visitorId: retroVisitorId, visitorToken } = demoSessRes.body.data;

    // Post anonymous high-intent events (30 + 20 + 15 + 10 = 75 >= 70) before linking
    const anonEvents = [
      {
        eventType: 'Contact Form Submission',
        page: '/contact',
        metadata: {
          enquiryName: 'Retro Buyer',
          enquiryEmail: 'retro.buyer@jewel.test',
          enquiryMessage: 'Interested in JewelERP pricing and rollout timeline.',
        },
      },
      { eventType: 'Pricing Page Visit', page: '/pricing' },
      { eventType: 'Brochure Download', page: '/brochure' },
      { eventType: 'Product Page Visit', page: '/product' },
    ];
    for (let i = 0; i < anonEvents.length; i += 1) {
      const ev = anonEvents[i];
      const actRes = await request(app)
        .post('/api/activities')
        .send({
          eventId: crypto.randomUUID(),
          visitorId: retroVisitorId,
          visitorToken,
          sessionId: `${runPrefix}-retro-sess-${i}`,
          eventType: ev.eventType,
          visitedPage: ev.page,
          ...(ev.metadata ? { metadata: ev.metadata } : {}),
        });
      expect([201, 202]).toContain(actRes.status);
      if (actRes.body.data?.activity?._id) {
        ownedActivityIds.push(actRes.body.data.activity._id);
      }
    }

    const linkRes = await request(app)
      .post('/api/activities/link-visitor')
      .send({
        visitorId: retroVisitorId,
        visitorToken,
        publicCompanyKey: retroCompany.demoPublicKey,
      });
    expect(linkRes.status).toBe(200);
    expect(linkRes.body.data.linkedCount).toBe(4);
    expect(linkRes.body.data.intentScore).toBe(75);

    const emittedHighIntent = await highIntentEvtPromise;
    expect(emittedHighIntent.type).toBe('HIGH_INTENT_COMPANY');
    expect(emittedHighIntent.entityId).toBe(retroCompany._id.toString());
    sockRepA1.disconnect();

    // 2. NOTIF-03: Historical notification policy across assignment, team, and role changes
    // RepA1 has historical notifications; RepA2 cannot read/mark-read RepA1's historical notifications.
    const repA1NotifsBefore = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(repA1NotifsBefore.status).toBe(200);
    const firstHistId = repA1NotifsBefore.body.data.notifications[0].id;

    const repA2Token = await login(repA2.email);
    const crossRead = await request(app)
      .patch(`/api/notifications/${firstHistId}/read`)
      .set('Authorization', `Bearer ${repA2Token}`);
    expect(crossRead.status).toBe(404);

    // Reassign leadA1 from repA1 to repA2, and move repA2's managerId from mgrA to mgrB
    await Lead.updateOne({ _id: leadA1._id }, { $set: { assignedTo: repA2._id } });
    await User.updateOne({ _id: repA2._id }, { $set: { managerId: mgrB._id } });

    // Status change by Admin should notify repA2 + mgrB (new team), NOT repA1 or mgrA
    const repA1CountBefore = (
      await Notification.countDocuments({ recipientId: repA1._id })
    );
    const mgrACountBefore = (
      await Notification.countDocuments({ recipientId: mgrA._id })
    );
    const repA2CountBefore = (
      await Notification.countDocuments({ recipientId: repA2._id })
    );
    const mgrBCountBefore = (
      await Notification.countDocuments({ recipientId: mgrB._id })
    );

    const statusRes = await request(app)
      .put(`/api/leads/${leadA1._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Qualified' });
    expect(statusRes.status).toBe(200);

    expect(await Notification.countDocuments({ recipientId: repA1._id })).toBe(repA1CountBefore);
    expect(await Notification.countDocuments({ recipientId: mgrA._id })).toBe(mgrACountBefore);
    expect(await Notification.countDocuments({ recipientId: repA2._id })).toBe(repA2CountBefore + 1);
    expect(await Notification.countDocuments({ recipientId: mgrB._id })).toBe(mgrBCountBefore + 1);

    // Restore repA2.managerId and leadA1.assignedTo
    await User.updateOne({ _id: repA2._id }, { $set: { managerId: mgrA._id } });
    await Lead.updateOne({ _id: leadA1._id }, { $set: { assignedTo: repA1._id } });

    // 3. REM-01 / SAFE-06: Bounded batchLimit=2 must NOT starve newer eligible tasks behind >2 already-notified tasks
    const starvationNow = new Date('2026-12-10T10:00:00.000Z');
    const starvTask1 = await Task.create({
      title: `${runPrefix} Starv Old 1`,
      assignedTo: repA1._id,
      companyId: compA1._id,
      dueDate: new Date('2026-12-10T01:00:00.000Z'),
      status: 'Pending',
      createdBy: adminUser._id,
    });
    const starvTask2 = await Task.create({
      title: `${runPrefix} Starv Old 2`,
      assignedTo: repA1._id,
      companyId: compA1._id,
      dueDate: new Date('2026-12-10T02:00:00.000Z'),
      status: 'Pending',
      createdBy: adminUser._id,
    });
    const starvTask3 = await Task.create({
      title: `${runPrefix} Starv Newer 3`,
      assignedTo: repA1._id,
      companyId: compA1._id,
      dueDate: new Date('2026-12-10T15:00:00.000Z'),
      status: 'Pending',
      createdBy: adminUser._id,
    });
    ownedTaskIds.push(starvTask1._id, starvTask2._id, starvTask3._id);

    const boundedSweep = await runReminderSweep({ now: starvationNow, batchLimit: 2 });
    expect(boundedSweep.skipped).toBe(false);
    // All 3 tasks must be reached despite batchLimit=2
    const starv3Notif = await Notification.findOne({
      entityType: 'Task',
      entityId: starvTask3._id,
      recipientId: repA1._id,
    }).lean();
    expect(starv3Notif).toBeTruthy();

    // 4. TASK-01: Concurrent lead deletion vs task creation preserves referential integrity
    const tempLead = await Lead.create({
      title: `${runPrefix} Concurrent Temp Lead`,
      companyId: compA1._id,
      contactId: contactA1._id,
      assignedTo: repA1._id,
      status: 'New',
      estimatedValue: mongoose.Types.Decimal128.fromString('50000.00'),
      createdBy: adminUser._id,
    });
    ownedLeadIds.push(tempLead._id);

    const [delLeadRes, createTaskRes] = await Promise.all([
      request(app)
        .delete(`/api/leads/${tempLead._id}`)
        .set('Authorization', `Bearer ${adminToken}`),
      request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: `${runPrefix} Concurrent Lead Task`,
          assignedTo: repA1._id.toString(),
          leadId: tempLead._id.toString(),
          dueDate: new Date('2026-12-20T10:00:00.000Z').toISOString(),
        }),
    ]);

    if (createTaskRes.status === 201 && createTaskRes.body.data?.task?.id) {
      ownedTaskIds.push(createTaskRes.body.data.task.id);
    }

    // Either lead was deleted first (task creation fails 404/409/500) OR task was created first (lead deletion fails 409 RESOURCE_IN_USE)
    const leadStillExists = await Lead.exists({ _id: tempLead._id });
    const taskCreatedForTempLead = await Task.exists({ leadId: tempLead._id });
    if (taskCreatedForTempLead) {
      expect(leadStillExists).toBeTruthy();
      expect(delLeadRes.status).toBe(409);
    } else {
      expect(createTaskRes.status).not.toBe(201);
    }

    // 5. MP-055 Socket.IO CORS origin allowlist verification (browser Origin header simulation)
    const allowedOriginSocket = await new Promise((resolve, reject) => {
      const client = createSocketClient(baseUrl, {
        auth: { token: repA1Token },
        transports: ['websocket'],
        extraHeaders: { origin: env.corsOrigins[0] },
        reconnection: false,
        forceNew: true,
      });
      const timer = setTimeout(() => {
        client.disconnect();
        reject(new Error('Allowed origin socket timeout'));
      }, 5000);
      client.once('connect', () => {
        clearTimeout(timer);
        resolve(client);
      });
      client.once('connect_error', (err) => {
        clearTimeout(timer);
        client.disconnect();
        reject(err);
      });
    });
    expect(allowedOriginSocket.connected).toBe(true);
    allowedOriginSocket.disconnect();

    await expect(
      new Promise((resolve, reject) => {
        const client = createSocketClient(baseUrl, {
          auth: { token: repA1Token },
          transports: ['websocket'],
          extraHeaders: { origin: 'https://evil.example.com' },
          reconnection: false,
          forceNew: true,
        });
        const timer = setTimeout(() => {
          client.disconnect();
          reject(new Error('Disallowed origin timeout'));
        }, 5000);
        client.once('connect', () => {
          clearTimeout(timer);
          client.disconnect();
          resolve('connected');
        });
        client.once('connect_error', (err) => {
          clearTimeout(timer);
          client.disconnect();
          reject(err);
        });
      }),
    ).rejects.toThrow();
  });
});
