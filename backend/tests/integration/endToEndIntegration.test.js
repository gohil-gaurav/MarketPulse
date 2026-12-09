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
  Task,
  User,
  USER_RECORD_FILTER,
} from '../../models/index.js';
import { closeSocketServer, initSocketServer, revokeSocketSessions } from '../../sockets/index.js';
import { hashPassword } from '../../utils/password.js';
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

function waitForEvent(socket, eventName, timeoutMs = 5000) {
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

describe('MP-054 Complete End-to-End Integration Suite', () => {
  const runId = `mp054-${Date.now()}`;
  let env;
  let app;
  let httpServer;
  let baseUrl;

  const ownedUserIds = [];
  const ownedCompanyIds = [];
  const ownedContactIds = [];
  const ownedLeadIds = [];
  const ownedCampaignIds = [];
  const ownedActivityIds = [];
  const ownedTaskIds = [];
  const ownedVisitorIds = [];

  let adminUser;
  let mgrA;
  let mgrB;
  let repA1;
  let repA2;
  let repB1;
  let mktUser;

  async function createStaff(label, role, { managerId = null, isActive = true } = {}) {
    const passwordHash = await hashPassword('Password123!', 10);
    const doc = await User.create({
      recordType: 'user',
      name: `E2E ${label}`,
      email: `${runId}-${label}@marketpulse.test`,
      passwordHash,
      role,
      managerId,
      isActive,
      sessions: [],
    });
    ownedUserIds.push(doc._id);
    return doc;
  }

  async function loginAs(email, password = 'Password123!') {
    const res = await request(app).post('/api/auth/login').send({ email, password });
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
    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${httpServer.address().port}`;

    adminUser = await createStaff('admin', 'Admin');
    mgrA = await createStaff('mgra', 'Sales Manager');
    mgrB = await createStaff('mgrb', 'Sales Manager');
    repA1 = await createStaff('repa1', 'Sales Representative', { managerId: mgrA._id });
    repA2 = await createStaff('repa2', 'Sales Representative', { managerId: mgrA._id });
    repB1 = await createStaff('repb1', 'Sales Representative', { managerId: mgrB._id });
    mktUser = await createStaff('mkt', 'Marketing Manager');
  }, 60000);

  afterAll(async () => {
    await closeSocketServer();
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }

    if (mongoose.connection.name === 'marketpulse_test') {
      await Notification.deleteMany({ recipientId: { $in: ownedUserIds } });
      await Task.deleteMany({
        $or: [{ _id: { $in: ownedTaskIds } }, { createdBy: { $in: ownedUserIds } }],
      });
      await CampaignAccount.deleteMany({ campaignId: { $in: ownedCampaignIds } });
      await Campaign.deleteMany({ _id: { $in: ownedCampaignIds } });
      await Activity.deleteMany({
        $or: [
          { _id: { $in: ownedActivityIds } },
          { companyId: { $in: ownedCompanyIds } },
          { visitorId: { $in: ownedVisitorIds } },
        ],
      });
      await Lead.deleteMany({
        $or: [{ _id: { $in: ownedLeadIds } }, { companyId: { $in: ownedCompanyIds } }],
      });
      await Contact.deleteMany({
        $or: [{ _id: { $in: ownedContactIds } }, { companyId: { $in: ownedCompanyIds } }],
      });
      await Company.deleteMany({ _id: { $in: ownedCompanyIds } });
      await User.deleteMany({ _id: { $in: ownedUserIds }, ...USER_RECORD_FILTER });
    }

    await disconnectTestDatabase();
  }, 60000);

  it('verifies full Authentication, Session Lifecycle, Profile/Password, and 4-Role RBAC workflow', async () => {
    const regEmail = `${runId}-reg@marketpulse.test`;
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Registered Rep',
      email: regEmail,
      password: 'Password123!',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.role).toBe('Sales Representative');
    const regUserId = regRes.body.data.user._id || regRes.body.data.user.id;
    ownedUserIds.push(regUserId);

    const token1 = await loginAs(regEmail);
    const token2 = await loginAs(regEmail);

    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token1}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(regEmail);

    // Profile update (name + phone allowed)
    const profRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'Registered Rep Updated', phone: '+91-9876543210' });
    expect(profRes.status).toBe(200);
    expect(profRes.body.data.user.name).toBe('Registered Rep Updated');

    // Single-session logout revokes token1, keeps token2 active
    const logout1 = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token1}`);
    expect(logout1.status).toBe(200);
    const me1After = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token1}`);
    expect(me1After.status).toBe(401);
    const me2After = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token2}`);
    expect(me2After.status).toBe(200);

    // Password change revokes all sessions
    const pwdRes = await request(app)
      .put('/api/auth/password')
      .set('Authorization', `Bearer ${token2}`)
      .send({ currentPassword: 'Password123!', newPassword: 'NewPassword456!' });
    expect(pwdRes.status).toBe(200);
    const me2AfterPwd = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token2}`);
    expect(me2AfterPwd.status).toBe(401);

    const token3 = await loginAs(regEmail, 'NewPassword456!');
    const logoutAllRes = await request(app)
      .post('/api/auth/logout-all')
      .set('Authorization', `Bearer ${token3}`);
    expect(logoutAllRes.status).toBe(200);

    // Inactive user rejection
    const adminToken = await loginAs(adminUser.email);
    const deactRes = await request(app)
      .put(`/api/users/${regUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(deactRes.status).toBe(200);
    const inactiveLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: regEmail, password: 'NewPassword456!' });
    expect(inactiveLogin.status).toBe(401);
  });

  it('verifies complete 17-step Sales Intelligence workflow, anonymous-first linking, idempotency, and negative flows', async () => {
    const adminToken = await loginAs(adminUser.email);
    const mgrAToken = await loginAs(mgrA.email);
    const repA1Token = await loginAs(repA1.email);
    const repB1Token = await loginAs(repB1.email);
    const mktToken = await loginAs(mktUser.email);

    // Step 1: Admin creates eligible demo company & contact assigned to repA1
    const demoKey = `e2e-jewel-${Date.now()}`;
    const compRes = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `${runId} Surat Diamonds Pvt Ltd`,
        website: 'https://suratdiamonds.example.com',
        industry: 'Jewellery Manufacturing',
        location: 'Surat, India',
        employeeCount: 150,
        annualRevenue: '85000000.00',
        size: 'Medium',
        status: 'Prospect',
        assignedTo: repA1._id.toString(),
      });
    expect(compRes.status).toBe(201);
    const companyId = compRes.body.data.company._id || compRes.body.data.company.id;
    ownedCompanyIds.push(companyId);
    await Company.updateOne(
      { _id: companyId },
      { $set: { isDemoCompany: true, demoPublicKey: demoKey } },
    );

    const contactRes = await request(app)
      .post('/api/contacts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        companyId,
        firstName: 'Aarav',
        lastName: 'Mehta',
        email: `${runId}.aarav@suratdiamonds.example.com`,
        phone: '+91-9825011122',
        designation: 'Managing Director',
      });
    expect(contactRes.status).toBe(201);
    const contactId = contactRes.body.data.contact._id || contactRes.body.data.contact.id;
    ownedContactIds.push(contactId);

    // Step 2 & 3: Marketing Manager creates Draft campaign, saves eligible audience, activates
    const startDate = new Date(Date.now() - 86_400_000).toISOString();
    const endDate = new Date(Date.now() + 7 * 86_400_000).toISOString();
    const campRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${mktToken}`)
      .send({
        name: `${runId} Q4 Jewellery ERP Drive`,
        description: 'Targeted outreach for medium/large jewellery accounts',
        targetIndustry: 'Jewellery Manufacturing',
        targetLocation: 'Surat, India',
        targetCompanySizes: ['Medium', 'Large'],
        minIntentScore: 0,
        startDate,
        endDate,
        status: 'Draft',
        targetMetric: 'converted_leads',
        targetGoal: 1,
        companyIds: [companyId],
      });
    expect(campRes.status).toBe(201);
    const campaignId = campRes.body.data.campaign.id;
    ownedCampaignIds.push(campaignId);

    const actCampRes = await request(app)
      .put(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${mktToken}`)
      .send({ status: 'Active' });
    expect(actCampRes.status).toBe(200);
    expect(actCampRes.body.data.campaign.status).toBe('Active');

    // Connect Socket.IO client for repA1 to observe real-time HIGH_INTENT_COMPANY
    const repA1Socket = await connectClient(baseUrl, repA1Token);
    const highIntentPromise = waitForEvent(repA1Socket, 'notification:new', 5000);

    // Step 4 & 5: JewelERP visitor obtains session and links to simulated company
    const sessRes = await request(app).post('/api/activities/demo-session').send({});
    expect(sessRes.status).toBe(201);
    const { visitorId, visitorToken } = sessRes.body.data;
    ownedVisitorIds.push(visitorId);

    const linkRes = await request(app)
      .post('/api/activities/link-visitor')
      .send({ visitorId, visitorToken, publicCompanyKey: demoKey });
    expect(linkRes.status).toBe(200);

    // Step 6, 7, 8, 9: Track all 6 event types (total 5+10+20+15+30+10 = 90) with campaign attribution
    const sessionId1 = `${runId}-sess-1`;
    const sixEvents = [
      { eventType: 'Homepage Visit', visitedPage: '/home', expectedScore: 5 },
      { eventType: 'Product Page Visit', visitedPage: '/product', expectedScore: 15 },
      { eventType: 'Pricing Page Visit', visitedPage: '/pricing', expectedScore: 35 },
      { eventType: 'Brochure Download', visitedPage: '/brochure', expectedScore: 50 },
      {
        eventType: 'Contact Form Submission',
        visitedPage: '/contact',
        expectedScore: 80,
        metadata: {
          enquiryName: 'Aarav Mehta',
          enquiryEmail: `${runId}.aarav@suratdiamonds.example.com`,
          enquiryMessage: 'Requesting JewelERP enterprise demo for Surat facility.',
        },
      },
    ];

    let enquiryActivityId = null;
    let firstEventId = null;

    for (let i = 0; i < sixEvents.length; i += 1) {
      const ev = sixEvents[i];
      const evId = crypto.randomUUID();
      if (i === 0) firstEventId = evId;
      const actRes = await request(app)
        .post('/api/activities')
        .send({
          eventId: evId,
          visitorId,
          visitorToken,
          sessionId: sessionId1,
          eventType: ev.eventType,
          visitedPage: ev.visitedPage,
          publicCompanyKey: demoKey,
          campaignId,
          ...(ev.metadata ? { metadata: ev.metadata } : {}),
        });
      expect(actRes.status).toBe(201);
      const compCheck = await request(app)
        .get(`/api/companies/${companyId}`)
        .set('Authorization', `Bearer ${repA1Token}`);
      expect(compCheck.status).toBe(200);
      expect(compCheck.body.data.company.intentScore).toBe(ev.expectedScore);
      const actId = actRes.body.data.activity.id || actRes.body.data.activity._id;
      ownedActivityIds.push(actId);
      if (ev.eventType === 'Contact Form Submission') {
        enquiryActivityId = actId;
      }
    }

    // 6th event: Repeated Visit (backdate prior activity > 30 mins so server allows Repeated Visit)
    await Activity.updateMany(
      { visitorId, sessionId: sessionId1 },
      { $set: { timestamp: new Date(Date.now() - 45 * 60_000) } },
    );
    const repeatRes = await request(app)
      .post('/api/activities')
      .send({
        eventId: crypto.randomUUID(),
        visitorId,
        visitorToken,
        sessionId: `${runId}-sess-2`,
        eventType: 'Repeated Visit',
        visitedPage: '/home',
        publicCompanyKey: demoKey,
        campaignId,
      });
    expect(repeatRes.status).toBe(201);
    const compAfterRepeat = await request(app)
      .get(`/api/companies/${companyId}`)
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(compAfterRepeat.status).toBe(200);
    expect(compAfterRepeat.body.data.company.intentScore).toBe(90);
    expect(compAfterRepeat.body.data.company.intentLevel).toBe('High Intent');
    ownedActivityIds.push(
      repeatRes.body.data.activity.id || repeatRes.body.data.activity._id,
    );

    const highIntentNotif = await highIntentPromise;
    expect(highIntentNotif.type).toBe('HIGH_INTENT_COMPANY');
    expect(highIntentNotif.entityId).toBe(companyId);

    // Idempotent retry of first event does NOT add duplicate points
    const retryRes = await request(app)
      .post('/api/activities')
      .send({
        eventId: firstEventId,
        visitorId,
        visitorToken,
        sessionId: sessionId1,
        eventType: 'Homepage Visit',
        visitedPage: '/home',
        publicCompanyKey: demoKey,
        campaignId,
      });
    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.duplicate).toBe(true);

    // Step 10: Sales Rep converts enquiry into a Lead
    const convRes = await request(app)
      .post(`/api/leads/from-enquiry/${enquiryActivityId}`)
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({
        title: `${runId} Surat Diamonds ERP Deal`,
        contactId,
        estimatedValue: '450000.00',
      });
    expect(convRes.status).toBe(201);
    const leadId = convRes.body.data.lead.id;
    ownedLeadIds.push(leadId);

    // Duplicate enquiry conversion -> 409 ENQUIRY_ALREADY_CONVERTED
    const dupConvRes = await request(app)
      .post(`/api/leads/from-enquiry/${enquiryActivityId}`)
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({ title: 'Dup', contactId, estimatedValue: '100.00' });
    expect(dupConvRes.status).toBe(409);

    // Step 11: Sales Manager reassigns lead within team (repA1 -> repA2 -> repA1)
    const reassignRes = await request(app)
      .patch(`/api/leads/${leadId}/assign`)
      .set('Authorization', `Bearer ${mgrAToken}`)
      .send({ assignedTo: repA2._id.toString() });
    expect(reassignRes.status).toBe(200);
    await request(app)
      .patch(`/api/leads/${leadId}/assign`)
      .set('Authorization', `Bearer ${mgrAToken}`)
      .send({ assignedTo: repA1._id.toString() });

    // Step 12: Authorized user adds note & follow-up date
    const noteRes = await request(app)
      .post(`/api/leads/${leadId}/notes`)
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({ text: 'Confirmed technical architecture call.' });
    expect(noteRes.status).toBe(201);

    const followUpRes = await request(app)
      .put(`/api/leads/${leadId}`)
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({ nextFollowUpAt: new Date(Date.now() + 2 * 3_600_000).toISOString() });
    expect(followUpRes.status).toBe(200);

    // Step 13 & 14: Create linked task, run reminder sweep (idempotent), complete task
    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({
        title: `${runId} Send Proposal`,
        companyId,
        leadId,
        dueDate: new Date(Date.now() + 3 * 3_600_000).toISOString(),
      });
    expect(taskRes.status).toBe(201);
    const taskId = taskRes.body.data.task.id;
    ownedTaskIds.push(taskId);

    const rem1 = await runReminderSweep({ now: new Date(), batchLimit: 200 });
    expect(rem1.skipped).toBe(false);
    const rem2 = await runReminderSweep({ now: new Date(), batchLimit: 200 });
    expect(rem2.notificationsCreated).toBe(0);

    const completeTaskRes = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({ status: 'Completed' });
    expect(completeTaskRes.status).toBe(200);
    expect(completeTaskRes.body.data.task.status).toBe('Completed');

    // Step 15: Lead advances through stages -> Converted
    for (const stage of ['Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted']) {
      const stageRes = await request(app)
        .put(`/api/leads/${leadId}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({ status: stage });
      expect(stageRes.status).toBe(200);
      expect(stageRes.body.data.lead.status).toBe(stage);
    }

    // Step 16: Campaign metrics & target achievement updated
    const campDetailRes = await request(app)
      .get(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${mktToken}`);
    expect(campDetailRes.status).toBe(200);
    expect(campDetailRes.body.data.metrics.convertedLeads).toBe(1);
    expect(campDetailRes.body.data.metrics.campaignConversionRate).toBe(100);
    expect(campDetailRes.body.data.campaign.targetReachedAt).toBeTruthy();

    // Step 17: Dashboard KPIs reflect actual DB records
    const dashRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.kpis.convertedLeads).toBeGreaterThanOrEqual(1);
    expect(dashRes.body.data.kpis.highIntentAccounts).toBeGreaterThanOrEqual(1);

    // Anonymous-first tracking + later company linking
    const anonSess = await request(app).post('/api/activities/demo-session').send({});
    const { visitorId: anonVid, visitorToken: anonVtok } = anonSess.body.data;
    ownedVisitorIds.push(anonVid);

    const anonDemoKey = `anon-key-${Date.now()}`;
    const anonCompanyRes = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `${runId} Anon Linked Jewellers`,
        industry: 'Jewellery Retail',
        location: 'Mumbai',
        employeeCount: 60,
        annualRevenue: '25000000.00',
        size: 'Medium',
        status: 'Prospect',
        assignedTo: repA1._id.toString(),
      });
    expect(anonCompanyRes.status).toBe(201);
    const anonCompanyId =
      anonCompanyRes.body.data.company._id || anonCompanyRes.body.data.company.id;
    ownedCompanyIds.push(anonCompanyId);
    await Company.updateOne(
      { _id: anonCompanyId },
      { $set: { isDemoCompany: true, demoPublicKey: anonDemoKey } },
    );

    const anonActRes = await request(app)
      .post('/api/activities')
      .send({
        eventId: crypto.randomUUID(),
        visitorId: anonVid,
        visitorToken: anonVtok,
        sessionId: `${runId}-anon-sess`,
        eventType: 'Pricing Page Visit',
        visitedPage: '/pricing',
      });
    expect(anonActRes.status).toBe(201);
    expect(anonActRes.body.data.activity.processingStatus).toBe('unlinked');
    ownedActivityIds.push(
      anonActRes.body.data.activity.id || anonActRes.body.data.activity._id,
    );

    const anonLinkRes = await request(app)
      .post('/api/activities/link-visitor')
      .send({
        visitorId: anonVid,
        visitorToken: anonVtok,
        publicCompanyKey: anonDemoKey,
      });
    expect(anonLinkRes.status).toBe(200);
    expect(anonLinkRes.body.data.linkedCount).toBe(1);
    expect(anonLinkRes.body.data.intentScore).toBe(20);

    // Negative workflows:
    // 1. Cross-team access (repB1 accessing repA1's lead/company)
    const crossLead = await request(app)
      .get(`/api/leads/${leadId}`)
      .set('Authorization', `Bearer ${repB1Token}`);
    expect(crossLead.status).toBe(403);

    // 2. Invalid lead transition (Converted -> Lost)
    const badTrans = await request(app)
      .put(`/api/leads/${leadId}`)
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({ status: 'Lost' });
    expect(badTrans.status).toBe(400);

    // 3. Duplicate eventId with conflicting payload -> 409 EVENT_ID_PAYLOAD_CONFLICT
    const conflictEvent = await request(app)
      .post('/api/activities')
      .send({
        eventId: firstEventId,
        visitorId,
        visitorToken,
        sessionId: sessionId1,
        eventType: 'Pricing Page Visit',
        visitedPage: '/pricing',
        publicCompanyKey: demoKey,
      });
    expect(conflictEvent.status).toBe(409);

    // 4. Duplicate contact email on same company -> 409
    const dupContact = await request(app)
      .post('/api/contacts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        companyId,
        firstName: 'Dup',
        lastName: 'Contact',
        email: `${runId}.aarav@suratdiamonds.example.com`,
        phone: '+91-9825011123',
        designation: 'Director',
      });
    expect(dupContact.status).toBe(409);

    // 5. Archived company operations -> 409/404
    const archRes = await request(app)
      .delete(`/api/companies/${anonCompanyId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(archRes.status).toBe(200);
    const archivedLeadAttempt = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Should Fail',
        companyId: anonCompanyId,
        contactId,
        assignedTo: repA1._id.toString(),
        estimatedValue: '1000.00',
      });
    expect([404, 409]).toContain(archivedLeadAttempt.status);

    // 6. Revoked socket rejected
    await request(app).post('/api/auth/logout').set('Authorization', `Bearer ${repA1Token}`);
    await expect(connectClient(baseUrl, repA1Token)).rejects.toThrow(/UNAUTHORIZED/);
    repA1Socket.disconnect();

    // 7. Missing entity -> 404
    const missingRes = await request(app)
      .get(`/api/companies/${new mongoose.Types.ObjectId()}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missingRes.status).toBe(404);
  });
});
