import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { syncAllModelIndexes } from '../../config/db.js';
import { getEnv } from '../../config/env.js';
import { runIntentRecoverySweep } from '../../jobs/intentRecovery.job.js';
import { Activity, Company, Notification, User } from '../../models/index.js';
import { scoreActivityInTransaction } from '../../services/intent.service.js';
import { hashPassword } from '../../utils/password.js';
import { connectTestDatabase, disconnectTestDatabase } from '../setup.js';

describe('MP-039 Intent Scoring, Deduplication, Transactions, Recovery & Notifications Integration Tests', () => {
  let app;
  let testEnv;
  const runPrefix = `mp039_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  const ownedUserIds = new Set();
  const ownedCompanyIds = new Set();
  const ownedVisitorIds = new Set();

  const testEmail = (label) => `${runPrefix}_${label}@marketpulse.test`;

  async function createUserDirect({ label, role, managerId = null }) {
    const passwordHash = await hashPassword('Password123!', 10);
    const doc = await User.create({
      recordType: 'user',
      name: `User ${label}`,
      email: testEmail(label),
      passwordHash,
      role,
      phone: '+91 98111 33333',
      managerId,
      isActive: true,
      sessions: [],
    });
    ownedUserIds.add(doc._id.toString());
    return doc;
  }

  async function loginAs(email) {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'Password123!' });
    expect(res.status).toBe(200);
    return res.body.data.token;
  }

  async function createDemoCompany({ label, assignedTo = null, isArchived = false }) {
    const key = `${label}-${runPrefix}`.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 60);
    const doc = await Company.create({
      name: `${runPrefix} ${label}`,
      industry: 'Jewellery Retail',
      location: 'Mumbai',
      employeeCount: 100,
      annualRevenue: mongoose.Types.Decimal128.fromString('75000000.00'),
      size: 'Medium',
      isDemoCompany: true,
      demoPublicKey: key,
      assignedTo,
      isArchived,
      ...(isArchived ? { archivedAt: new Date(), archivedBy: adminUser._id } : {}),
      createdBy: adminUser._id,
    });
    ownedCompanyIds.add(doc._id.toString());
    return doc;
  }

  async function createDemoVisitor() {
    const res = await request(app).post('/api/activities/demo-session').send({});
    expect(res.status).toBe(201);
    ownedVisitorIds.add(res.body.data.visitorId);
    return res.body.data;
  }

  async function cleanupOwnedRecords() {
    if (ownedVisitorIds.size > 0) {
      await Activity.deleteMany({ visitorId: { $in: Array.from(ownedVisitorIds) } });
      ownedVisitorIds.clear();
    }
    if (ownedCompanyIds.size > 0) {
      await Notification.deleteMany({
        entityId: { $in: Array.from(ownedCompanyIds).map((id) => new mongoose.Types.ObjectId(id)) },
      });
      await Company.deleteMany({ _id: { $in: Array.from(ownedCompanyIds) } });
      ownedCompanyIds.clear();
    }
    if (ownedUserIds.size > 0) {
      await User.deleteMany({ _id: { $in: Array.from(ownedUserIds) } });
      ownedUserIds.clear();
    }
  }

  let adminUser;
  let managerA;
  let repA1;
  let repB1;
  let marketingUser;

  let adminToken;
  let managerAToken;
  let repA1Token;
  let repB1Token;
  let marketingToken;

  beforeAll(async () => {
    await connectTestDatabase();
    await syncAllModelIndexes();
    testEnv = getEnv();
    app = createApp({
      env: testEnv,
      apiLimiterOptions: { max: 2000 },
      authLimiterOptions: { max: 2000 },
      publicTrackingLimiterOptions: { max: 2000 },
    });

    adminUser = await createUserDirect({ label: 'admin', role: 'Admin' });
    managerA = await createUserDirect({ label: 'mgrA', role: 'Sales Manager' });
    repA1 = await createUserDirect({
      label: 'repA1',
      role: 'Sales Representative',
      managerId: managerA._id,
    });
    repB1 = await createUserDirect({ label: 'repB1', role: 'Sales Representative' });
    marketingUser = await createUserDirect({ label: 'mkt', role: 'Marketing Manager' });

    adminToken = await loginAs(adminUser.email);
    managerAToken = await loginAs(managerA.email);
    repA1Token = await loginAs(repA1.email);
    repB1Token = await loginAs(repB1.email);
    marketingToken = await loginAs(marketingUser.email);
  }, 60000);

  afterAll(async () => {
    await cleanupOwnedRecords();
    await disconnectTestDatabase();
  }, 60000);

  it('scores official 5-event example to 80, keeps anonymous unscored until linked, deduplicates retries, and notifies once on >= 70', async () => {
    const company = await createDemoCompany({ label: 'official80', assignedTo: repA1._id });
    const visitor = await createDemoVisitor();

    // 1. Anonymous activities remain unscored
    const anonHomeId = crypto.randomUUID();
    const anonHomeRes = await request(app).post('/api/activities').send({
      eventId: anonHomeId,
      visitorId: visitor.visitorId,
      visitorToken: visitor.visitorToken,
      sessionId: visitor.sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
    });
    expect(anonHomeRes.status).toBe(201);
    expect(anonHomeRes.body.data.activity.processingStatus).toBe('unlinked');
    expect(anonHomeRes.body.data.activity.scoredPoints).toBe(0);

    const anonProdRes = await request(app).post('/api/activities').send({
      eventId: crypto.randomUUID(),
      visitorId: visitor.visitorId,
      visitorToken: visitor.visitorToken,
      sessionId: visitor.sessionId,
      eventType: 'Product Page Visit',
      visitedPage: '/product',
    });
    expect(anonProdRes.status).toBe(201);

    let freshComp = await Company.findById(company._id).lean();
    expect(freshComp.intentScore).toBe(0);
    expect(await Notification.countDocuments({ entityId: company._id })).toBe(0);

    // 2. Linking triggers transactional scoring (5 + 10 = 15, Low Intent, no high-intent alert)
    const linkRes = await request(app).post('/api/activities/link-visitor').send({
      visitorId: visitor.visitorId,
      visitorToken: visitor.visitorToken,
      publicCompanyKey: company.demoPublicKey,
    });
    expect(linkRes.status).toBe(200);
    expect(linkRes.body.data.linkedCount).toBe(2);
    expect(linkRes.body.data.processingStatus).toBe('completed');
    expect(linkRes.body.data.intentScore).toBe(15);
    expect(linkRes.body.data.intentLevel).toBe('Low Intent');
    expect(await Notification.countDocuments({ entityId: company._id })).toBe(0);

    // SAFE-02: Retry of original anonymous eventId after linking remains idempotent and does not double-score
    const retryAnonRes = await request(app).post('/api/activities').send({
      eventId: anonHomeId,
      visitorId: visitor.visitorId,
      visitorToken: visitor.visitorToken,
      sessionId: visitor.sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
    });
    expect(retryAnonRes.status).toBe(200);
    expect(retryAnonRes.body.data.duplicate).toBe(true);

    // 3. Pricing (+20 -> 35, Low Intent) and Brochure (+15 -> 50, Medium Intent) -> still no high-intent alert
    await request(app)
      .post('/api/activities')
      .send({
        eventId: crypto.randomUUID(),
        visitorId: visitor.visitorId,
        visitorToken: visitor.visitorToken,
        sessionId: visitor.sessionId,
        eventType: 'Pricing Page Visit',
        visitedPage: '/pricing',
        publicCompanyKey: company.demoPublicKey,
      })
      .expect(201);

    await request(app)
      .post('/api/activities')
      .send({
        eventId: crypto.randomUUID(),
        visitorId: visitor.visitorId,
        visitorToken: visitor.visitorToken,
        sessionId: visitor.sessionId,
        eventType: 'Brochure Download',
        visitedPage: '/product',
        publicCompanyKey: company.demoPublicKey,
        metadata: { brochureName: 'jewellery-erp-brochure.pdf' },
      })
      .expect(201);

    freshComp = await Company.findById(company._id).lean();
    expect(freshComp.intentScore).toBe(50);
    expect(freshComp.intentLevel).toBe('Medium Intent');
    expect(await Notification.countDocuments({ entityId: company._id })).toBe(0);

    // 4. Contact Form Submission (+30 -> 80, High Intent) -> crosses >= 70 & notifies repA1 + managerA only
    const contactEventId = crypto.randomUUID();
    const contactRes = await request(app).post('/api/activities').send({
      eventId: contactEventId,
      visitorId: visitor.visitorId,
      visitorToken: visitor.visitorToken,
      sessionId: visitor.sessionId,
      eventType: 'Contact Form Submission',
      visitedPage: '/contact',
      publicCompanyKey: company.demoPublicKey,
      metadata: {
        enquiryName: 'Aarav Mehta',
        enquiryEmail: 'aarav@official80.test',
        enquiryPhone: '+91 98200 44556',
        enquiryMessage: 'Requesting full demo of Karigar and HUID modules.',
      },
    });
    expect(contactRes.status).toBe(201);
    expect(contactRes.body.data.activity.processingStatus).toBe('completed');
    expect(contactRes.body.data.activity.scoredPoints).toBe(30);

    freshComp = await Company.findById(company._id).lean();
    expect(freshComp.intentScore).toBe(80);
    expect(freshComp.intentLevel).toBe('High Intent');
    expect(freshComp.intentBreakdown).toMatchObject({
      homepageVisits: 1,
      productVisits: 1,
      pricingVisits: 1,
      brochureDownloads: 1,
      contactSubmissions: 1,
      repeatedVisits: 0,
      rawPoints: 80,
      cappedPoints: 80,
    });

    const notifications = await Notification.find({ entityId: company._id }).lean();
    expect(notifications).toHaveLength(2);
    const recipients = notifications.map((n) => n.recipientId.toString()).sort();
    expect(recipients).toEqual([repA1._id.toString(), managerA._id.toString()].sort());

    // 5. Duplicate UUID retry and additional events beyond 100 do not duplicate notifications and cap at 100
    await request(app)
      .post('/api/activities')
      .send({
        eventId: contactEventId,
        visitorId: visitor.visitorId,
        visitorToken: visitor.visitorToken,
        sessionId: visitor.sessionId,
        eventType: 'Contact Form Submission',
        visitedPage: '/contact',
        publicCompanyKey: company.demoPublicKey,
        metadata: {
          enquiryName: 'Aarav Mehta',
          enquiryEmail: 'aarav@official80.test',
          enquiryPhone: '+91 98200 44556',
          enquiryMessage: 'Requesting full demo of Karigar and HUID modules.',
        },
      })
      .expect(200);

    await request(app)
      .post('/api/activities')
      .send({
        eventId: crypto.randomUUID(),
        visitorId: visitor.visitorId,
        visitorToken: visitor.visitorToken,
        sessionId: visitor.sessionId,
        eventType: 'Contact Form Submission',
        visitedPage: '/contact',
        publicCompanyKey: company.demoPublicKey,
        metadata: {
          enquiryName: 'Aarav Mehta',
          enquiryEmail: 'aarav@official80.test',
          enquiryMessage: 'Second enquiry pushing raw points above 100.',
        },
      })
      .expect(201);

    freshComp = await Company.findById(company._id).lean();
    expect(freshComp.intentBreakdown.rawPoints).toBe(110);
    expect(freshComp.intentScore).toBe(100);
    expect(freshComp.intentLevel).toBe('High Intent');
    expect(await Notification.countDocuments({ entityId: company._id })).toBe(2);

    // 6. RBAC checks across all 4 roles
    await request(app)
      .get(`/api/companies/${company._id}/intent`)
      .set('Authorization', `Bearer ${repA1Token}`)
      .expect(200);
    await request(app)
      .get(`/api/companies/${company._id}/intent`)
      .set('Authorization', `Bearer ${managerAToken}`)
      .expect(200);
    await request(app)
      .get(`/api/companies/${company._id}/intent`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    await request(app)
      .get(`/api/companies/${company._id}/intent`)
      .set('Authorization', `Bearer ${repB1Token}`)
      .expect(403);
    await request(app)
      .get(`/api/companies/${company._id}/intent`)
      .set('Authorization', `Bearer ${marketingToken}`)
      .expect(403);

    // Marketing Manager receives targeting-safe company list with intentScore & sortBy=intentScore
    const mktList = await request(app)
      .get('/api/companies')
      .query({ sortBy: 'intentScore', sortOrder: 'desc', limit: 20 })
      .set('Authorization', `Bearer ${marketingToken}`)
      .expect(200);
    const mktFound = mktList.body.data.companies.find((c) => c._id === company._id.toString());
    expect(mktFound).toBeTruthy();
    expect(mktFound.intentScore).toBe(100);
    expect(mktFound.intentBreakdown).toBeUndefined();
    expect(mktFound.assignedTo).toBeUndefined();
  }, 60000);

  it('preserves scores under concurrent distinct events and concurrent duplicate requests', async () => {
    const company = await createDemoCompany({ label: 'concurrent', assignedTo: repA1._id });
    const visitor = await createDemoVisitor();

    const dupEventId = crypto.randomUUID();
    const dupPayload = {
      eventId: dupEventId,
      visitorId: visitor.visitorId,
      visitorToken: visitor.visitorToken,
      sessionId: visitor.sessionId,
      eventType: 'Pricing Page Visit',
      visitedPage: '/pricing',
      publicCompanyKey: company.demoPublicKey,
    };

    // Concurrent duplicate requests for the same eventId
    const [d1, d2, d3] = await Promise.all([
      request(app).post('/api/activities').send(dupPayload),
      request(app).post('/api/activities').send(dupPayload),
      request(app).post('/api/activities').send(dupPayload),
    ]);
    const dupStatuses = [d1.status, d2.status, d3.status];
    expect(dupStatuses.every((s) => s === 200 || s === 201)).toBe(true);

    let comp = await Company.findById(company._id).lean();
    expect(comp.intentScore).toBe(20);

    // Concurrent distinct events (+5, +10, +15 = +30 -> total 50)
    await Promise.all([
      request(app).post('/api/activities').send({
        eventId: crypto.randomUUID(),
        visitorId: visitor.visitorId,
        visitorToken: visitor.visitorToken,
        sessionId: visitor.sessionId,
        eventType: 'Homepage Visit',
        visitedPage: '/',
        publicCompanyKey: company.demoPublicKey,
      }),
      request(app).post('/api/activities').send({
        eventId: crypto.randomUUID(),
        visitorId: visitor.visitorId,
        visitorToken: visitor.visitorToken,
        sessionId: visitor.sessionId,
        eventType: 'Product Page Visit',
        visitedPage: '/product',
        publicCompanyKey: company.demoPublicKey,
      }),
      request(app).post('/api/activities').send({
        eventId: crypto.randomUUID(),
        visitorId: visitor.visitorId,
        visitorToken: visitor.visitorToken,
        sessionId: visitor.sessionId,
        eventType: 'Brochure Download',
        visitedPage: '/product',
        publicCompanyKey: company.demoPublicKey,
        metadata: { brochureName: 'jewellery-erp-brochure.pdf' },
      }),
    ]);

    comp = await Company.findById(company._id).lean();
    expect(comp.intentScore).toBe(50);
    expect(comp.intentLevel).toBe('Medium Intent');
  }, 60000);

  it('rolls back failed TX, recovers via startup/interval sweep, enforces SAFE-03, and respects archived companies', async () => {
    const company = await createDemoCompany({ label: 'recovery', assignedTo: null });
    const visitor = await createDemoVisitor();
    ownedVisitorIds.add(visitor.visitorId);

    const pendingAct = await Activity.create({
      recordType: 'activity',
      eventId: crypto.randomUUID(),
      companyId: company._id,
      visitorId: visitor.visitorId,
      sessionId: visitor.sessionId,
      eventType: 'Contact Form Submission',
      visitedPage: '/contact',
      identitySource: 'simulated_demo_selector',
      isSimulatedIdentity: true,
      metadata: {
        enquiryName: 'Riya Shah',
        enquiryEmail: 'riya@recovery.test',
        enquiryMessage: 'Testing TX rollback and recovery sweep.',
      },
      processingStatus: 'pending_processing',
      scoredPoints: 0,
    });

    // 1. Simulate TX failure before commit -> must roll back Company score & mark failed_retryable
    const failRes = await scoreActivityInTransaction(pendingAct._id, {
      beforeCommitHook: async () => {
        throw new Error('Simulated TX failure before commit');
      },
    });
    expect(failRes.pendingRecovery).toBe(true);
    expect(failRes.activity.processingStatus).toBe('failed_retryable');
    expect(failRes.activity.processingAttempts).toBe(1);

    let comp = await Company.findById(company._id).lean();
    expect(comp.intentScore).toBe(0);

    // 2. Recovery sweep processes failed_retryable activity cleanly
    const sweep1 = await runIntentRecoverySweep();
    expect(sweep1.recovered).toBeGreaterThanOrEqual(1);

    const recoveredAct = await Activity.findById(pendingAct._id).lean();
    expect(recoveredAct.processingStatus).toBe('completed');
    expect(recoveredAct.scoredPoints).toBe(30);
    expect(recoveredAct.processedAt).toBeTruthy();

    comp = await Company.findById(company._id).lean();
    expect(comp.intentScore).toBe(30);

    // 3. Re-running recovery sweep and reprocessing completed activity are idempotent
    const sweep2 = await runIntentRecoverySweep();
    expect(sweep2.recovered).toBe(0);
    const reprocess = await scoreActivityInTransaction(pendingAct._id);
    expect(reprocess.alreadyCompleted).toBe(true);
    comp = await Company.findById(company._id).lean();
    expect(comp.intentScore).toBe(30);

    // 4. SAFE-03: A failed TX handler must never overwrite an already-completed activity
    const safe03Res = await scoreActivityInTransaction(pendingAct._id, {
      beforeCommitHook: async () => {
        throw new Error('Stale worker failure should not overwrite completed');
      },
    });
    // Because act.processingStatus is 'completed', scoreActivityInTransaction exits early idempotently
    expect(safe03Res.alreadyCompleted).toBe(true);

    // Even if a worker starts while pending and another worker completes it before this worker's TX fails:
    const raceAct = await Activity.create({
      recordType: 'activity',
      eventId: crypto.randomUUID(),
      companyId: company._id,
      visitorId: visitor.visitorId,
      sessionId: visitor.sessionId,
      eventType: 'Pricing Page Visit',
      visitedPage: '/pricing',
      identitySource: 'simulated_demo_selector',
      isSimulatedIdentity: true,
      processingStatus: 'pending_processing',
      scoredPoints: 0,
    });

    const raceFailRes = await scoreActivityInTransaction(raceAct._id, {
      beforeCommitHook: async () => {
        throw new Error('Losing worker TX abort after peer completed');
      },
      beforeFailureMarkHook: async () => {
        // Simulate another worker completing the activity after this TX aborted (no lock deadlock)
        await Activity.updateOne(
          { _id: raceAct._id },
          {
            $set: {
              processingStatus: 'completed',
              scoredPoints: 20,
              processedAt: new Date(),
              lastProcessingError: '',
            },
          },
        );
      },
    });
    expect(raceFailRes.alreadyCompleted).toBe(true);
    const raceFinal = await Activity.findById(raceAct._id).lean();
    expect(raceFinal.processingStatus).toBe('completed');
    expect(raceFinal.scoredPoints).toBe(20);

    // 5. Archived company behavior & SCORE-05 recovery fairness:
    // Archived-company activities must not modify archived company score or block eligible activities in recovery.
    const archivedComp = await createDemoCompany({ label: 'archived', isArchived: true });
    const archivedAct = await Activity.create({
      recordType: 'activity',
      eventId: crypto.randomUUID(),
      companyId: archivedComp._id,
      visitorId: visitor.visitorId,
      sessionId: visitor.sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
      identitySource: 'simulated_demo_selector',
      isSimulatedIdentity: true,
      processingStatus: 'pending_processing',
      scoredPoints: 0,
      createdAt: new Date(Date.now() - 60_000),
    });
    const archRes = await scoreActivityInTransaction(archivedAct._id);
    expect(archRes.archivedCompany).toBe(true);
    expect(archRes.activity.processingStatus).toBe('failed_retryable');
    const archCompAfter = await Company.findById(archivedComp._id).lean();
    expect(archCompAfter.intentScore).toBe(0);

    // Even with limit: 1, an older archived-company activity must not block a newer eligible activity,
    // and unassigned company crossing >= 70 must notify active Admins + Sales Managers (SCORE-04).
    const eligibleFollowup = await Activity.create({
      recordType: 'activity',
      eventId: crypto.randomUUID(),
      companyId: company._id,
      visitorId: visitor.visitorId,
      sessionId: visitor.sessionId,
      eventType: 'Contact Form Submission',
      visitedPage: '/contact',
      identitySource: 'simulated_demo_selector',
      isSimulatedIdentity: true,
      metadata: {
        enquiryName: 'Riya Shah',
        enquiryEmail: 'riya@recovery.test',
        enquiryMessage: 'Second enquiry pushing unassigned company above 70.',
      },
      processingStatus: 'pending_processing',
      scoredPoints: 0,
    });
    // Add +20 Pricing Page Visit so total = 30 + 20 + 30 = 80 (>= 70)
    const eligiblePricing = await Activity.create({
      recordType: 'activity',
      eventId: crypto.randomUUID(),
      companyId: company._id,
      visitorId: visitor.visitorId,
      sessionId: visitor.sessionId,
      eventType: 'Pricing Page Visit',
      visitedPage: '/pricing',
      identitySource: 'simulated_demo_selector',
      isSimulatedIdentity: true,
      processingStatus: 'pending_processing',
      scoredPoints: 0,
    });

    const boundedSweep1 = await runIntentRecoverySweep({ limit: 1 });
    expect(boundedSweep1.recovered).toBe(1);
    const boundedSweep2 = await runIntentRecoverySweep({ limit: 1 });
    expect(boundedSweep2.recovered).toBe(1);

    const unassignedAfter = await Company.findById(company._id).lean();
    expect(unassignedAfter.intentScore).toBe(100);
    expect(unassignedAfter.intentLevel).toBe('High Intent');
    const [efAfter, epAfter] = await Promise.all([
      Activity.findById(eligibleFollowup._id).lean(),
      Activity.findById(eligiblePricing._id).lean(),
    ]);
    expect(efAfter.processingStatus).toBe('completed');
    expect(epAfter.processingStatus).toBe('completed');

    const unassignedAlerts = await Notification.find({ entityId: company._id }).lean();
    const unassignedRecipients = new Set(unassignedAlerts.map((n) => n.recipientId.toString()));
    expect(unassignedRecipients.has(adminUser._id.toString())).toBe(true);
    expect(unassignedRecipients.has(managerA._id.toString())).toBe(true);
    expect(unassignedRecipients.has(repA1._id.toString())).toBe(false);
    expect(unassignedRecipients.has(repB1._id.toString())).toBe(false);
    expect(unassignedRecipients.has(marketingUser._id.toString())).toBe(false);
  }, 60000);
});
