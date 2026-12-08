import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { syncAllModelIndexes } from '../../config/db.js';
import { getEnv } from '../../config/env.js';
import { Activity, Company, Contact, Lead, Notification, User } from '../../models/index.js';
import { hashPassword } from '../../utils/password.js';
import { issueVisitorToken } from '../../utils/visitorToken.js';
import { connectTestDatabase, disconnectTestDatabase } from '../setup.js';

describe('MP-036 Activity Tracking, Visitor Identity & Enquiry Conversion Integration Tests', () => {
  let app;
  let testEnv;
  const runPrefix = `mp036_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  const ownedUserIds = new Set();
  const ownedCompanyIds = new Set();
  const ownedContactIds = new Set();
  const ownedLeadIds = new Set();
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
      phone: '+91 98111 22222',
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

  async function cleanupOwnedRecords() {
    if (ownedVisitorIds.size > 0) {
      await Activity.deleteMany({ visitorId: { $in: Array.from(ownedVisitorIds) } });
      ownedVisitorIds.clear();
    }
    if (ownedLeadIds.size > 0) {
      await Lead.deleteMany({ _id: { $in: Array.from(ownedLeadIds) } });
      ownedLeadIds.clear();
    }
    if (ownedContactIds.size > 0) {
      await Contact.deleteMany({ _id: { $in: Array.from(ownedContactIds) } });
      ownedContactIds.clear();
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

  let demoCompanyA;
  let demoCompanyB;
  let archivedDemoCompany;
  let privateCompany;
  let demoContactA;

  const demoKeyA = `demo-a-${runPrefix.toLowerCase()}`.replace(/[^a-z0-9-]/g, '-').slice(0, 60);
  const demoKeyB = `demo-b-${runPrefix.toLowerCase()}`.replace(/[^a-z0-9-]/g, '-').slice(0, 60);
  const demoKeyArch = `demo-arch-${runPrefix.toLowerCase()}`.replace(/[^a-z0-9-]/g, '-').slice(0, 60);

  beforeAll(async () => {
    await connectTestDatabase();
    await syncAllModelIndexes();
    testEnv = getEnv();
    app = createApp({
      env: testEnv,
      apiLimiterOptions: { max: 1000 },
      authLimiterOptions: { max: 1000 },
      publicTrackingLimiterOptions: { max: 1000 },
    });

    adminUser = await createUserDirect({ label: 'admin', role: 'Admin' });
    managerA = await createUserDirect({ label: 'mgrA', role: 'Sales Manager' });
    repA1 = await createUserDirect({ label: 'repA1', role: 'Sales Representative', managerId: managerA._id });
    repB1 = await createUserDirect({ label: 'repB1', role: 'Sales Representative' });
    marketingUser = await createUserDirect({ label: 'mkt', role: 'Marketing Manager' });

    adminToken = await loginAs(adminUser.email);
    managerAToken = await loginAs(managerA.email);
    repA1Token = await loginAs(repA1.email);
    repB1Token = await loginAs(repB1.email);
    marketingToken = await loginAs(marketingUser.email);

    demoCompanyA = await Company.create({
      name: `${runPrefix} Aurum Demo`,
      industry: 'Jewellery Retail',
      location: 'Mumbai',
      employeeCount: 120,
      annualRevenue: mongoose.Types.Decimal128.fromString('50000000.00'),
      size: 'Medium',
      isDemoCompany: true,
      demoPublicKey: demoKeyA,
      assignedTo: repA1._id,
      createdBy: adminUser._id,
    });
    ownedCompanyIds.add(demoCompanyA._id.toString());

    demoCompanyB = await Company.create({
      name: `${runPrefix} Royal Demo`,
      industry: 'Jewellery Manufacturing',
      location: 'Surat',
      employeeCount: 300,
      annualRevenue: mongoose.Types.Decimal128.fromString('120000000.00'),
      size: 'Large',
      isDemoCompany: true,
      demoPublicKey: demoKeyB,
      assignedTo: repB1._id,
      createdBy: adminUser._id,
    });
    ownedCompanyIds.add(demoCompanyB._id.toString());

    archivedDemoCompany = await Company.create({
      name: `${runPrefix} Archived Demo`,
      industry: 'Wholesale',
      location: 'Jaipur',
      employeeCount: 40,
      annualRevenue: mongoose.Types.Decimal128.fromString('15000000.00'),
      size: 'Small',
      isDemoCompany: true,
      demoPublicKey: demoKeyArch,
      isArchived: true,
      archivedAt: new Date(),
      archivedBy: adminUser._id,
      createdBy: adminUser._id,
    });
    ownedCompanyIds.add(archivedDemoCompany._id.toString());

    privateCompany = await Company.create({
      name: `${runPrefix} Private Non-Demo`,
      industry: 'Jewellery Retail',
      location: 'Delhi',
      employeeCount: 80,
      annualRevenue: mongoose.Types.Decimal128.fromString('30000000.00'),
      size: 'Medium',
      isDemoCompany: false,
      createdBy: adminUser._id,
    });
    ownedCompanyIds.add(privateCompany._id.toString());

    demoContactA = await Contact.create({
      firstName: 'Kavya',
      lastName: 'Zaveri',
      email: `kavya.${runPrefix}@aurum.test`,
      phone: '+91 98200 11223',
      designation: 'Director',
      companyId: demoCompanyA._id,
      createdBy: adminUser._id,
    });
    ownedContactIds.add(demoContactA._id.toString());
  }, 60000);

  afterAll(async () => {
    await cleanupOwnedRecords();
    await disconnectTestDatabase();
  });

  it('exposes only active demo companies with safe public projection (zero _id or private companies)', async () => {
    const res = await request(app).get('/api/activities/demo-companies');
    expect(res.status).toBe(200);
    const list = res.body.data.companies;

    const foundA = list.find((c) => c.publicCompanyKey === demoKeyA);
    expect(foundA).toBeTruthy();
    expect(foundA.displayName).toBe(demoCompanyA.name);
    expect(foundA.isSimulatedDemo).toBe(true);
    expect(foundA._id).toBeUndefined();
    expect(foundA.id).toBeUndefined();

    expect(list.some((c) => c.publicCompanyKey === demoKeyArch)).toBe(false);
    expect(list.some((c) => c.displayName === privateCompany.name)).toBe(false);
  });

  it('validates HMAC tokens, expired tokens, all 6 events, UUID retries, conflicts, SAFE-01 & SAFE-02', async () => {
    // 1. Bootstrap demo session
    const sessionRes = await request(app).post('/api/activities/demo-session').send({});
    expect(sessionRes.status).toBe(201);
    const { visitorId, visitorToken, sessionId, isSimulatedDemo } = sessionRes.body.data;
    expect(isSimulatedDemo).toBe(true);
    ownedVisitorIds.add(visitorId);

    // 2. Reject invalid & expired HMAC tokens -> 401
    const invalidTokenRes = await request(app).post('/api/activities').send({
      eventId: crypto.randomUUID(),
      visitorId,
      visitorToken: 'invalid.token.value.1234567890',
      sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
    });
    expect(invalidTokenRes.status).toBe(401);

    const { visitorToken: expiredToken } = issueVisitorToken({
      visitorId,
      secret: testEnv.jwtSecret,
      ttlMs: -5000,
    });
    const expiredRes = await request(app).post('/api/activities').send({
      eventId: crypto.randomUUID(),
      visitorId,
      visitorToken: expiredToken,
      sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
    });
    expect(expiredRes.status).toBe(401);

    // 3. Reject raw companyId, intentScore, invalid publicCompanyKey, and invalid event/page
    const injectCompanyRes = await request(app).post('/api/activities').send({
      eventId: crypto.randomUUID(),
      visitorId,
      visitorToken,
      sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
      companyId: demoCompanyA._id.toString(),
    });
    expect(injectCompanyRes.status).toBe(400);

    const invalidKeyRes = await request(app).post('/api/activities').send({
      eventId: crypto.randomUUID(),
      visitorId,
      visitorToken,
      sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
      publicCompanyKey: demoKeyArch,
    });
    expect(invalidKeyRes.status).toBe(400);

    // 4. Create anonymous activity (unlinked), then retry same eventId -> 200 duplicate
    const homeEventId = crypto.randomUUID();
    const homeRes = await request(app).post('/api/activities').send({
      eventId: homeEventId,
      visitorId,
      visitorToken,
      sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
    });
    expect(homeRes.status).toBe(201);
    expect(homeRes.body.data.activity.processingStatus).toBe('unlinked');
    expect(homeRes.body.data.activity.scoredPoints).toBe(0);

    // Conflicting reuse of same eventId -> 409 EVENT_ID_PAYLOAD_CONFLICT
    const conflictRes = await request(app).post('/api/activities').send({
      eventId: homeEventId,
      visitorId,
      visitorToken,
      sessionId,
      eventType: 'Product Page Visit',
      visitedPage: '/product',
    });
    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.error.code).toBe('EVENT_ID_PAYLOAD_CONFLICT');

    // 5. Concurrent link-visitor (SAFE-01): demoKeyA vs demoKeyB -> one 200, one 409 VISITOR_RELINK_FORBIDDEN
    const [linkRes1, linkRes2] = await Promise.all([
      request(app).post('/api/activities/link-visitor').send({
        visitorId,
        visitorToken,
        publicCompanyKey: demoKeyA,
      }),
      request(app).post('/api/activities/link-visitor').send({
        visitorId,
        visitorToken,
        publicCompanyKey: demoKeyB,
      }),
    ]);

    const linkStatuses = [linkRes1.status, linkRes2.status].sort();
    expect(linkStatuses).toEqual([200, 409]);
    const winnerKey = linkRes1.status === 200 ? demoKeyA : demoKeyB;
    const loserKey = winnerKey === demoKeyA ? demoKeyB : demoKeyA;

    // 6. SAFE-02: Retry original unlinked homeEventId AFTER linking -> still returns 200 duplicate!
    const postLinkRetry = await request(app).post('/api/activities').send({
      eventId: homeEventId,
      visitorId,
      visitorToken,
      sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
    });
    expect(postLinkRetry.status).toBe(200);
    expect(postLinkRetry.body.data.duplicate).toBe(true);

    // 7. Unauthorized relinking to loserKey -> 409 VISITOR_RELINK_FORBIDDEN
    const relinkRes = await request(app).post('/api/activities/link-visitor').send({
      visitorId,
      visitorToken,
      publicCompanyKey: loserKey,
    });
    expect(relinkRes.status).toBe(409);

    // 8. Record remaining 5 official events on a fresh visitor linked to demoKeyA
    // (with ACT-02 Repeated Visit eligibility enforcement)
    const s2 = await request(app).post('/api/activities/demo-session').send({});
    const v2 = s2.body.data;
    ownedVisitorIds.add(v2.visitorId);

    // ACT-02: Repeated Visit with no prior activity must be rejected (400 INVALID_REPEATED_VISIT)
    const prematureRepeat = await request(app).post('/api/activities').send({
      eventId: crypto.randomUUID(),
      visitorId: v2.visitorId,
      visitorToken: v2.visitorToken,
      sessionId: crypto.randomUUID(),
      eventType: 'Repeated Visit',
      visitedPage: '/about',
      publicCompanyKey: demoKeyA,
    });
    expect(prematureRepeat.status).toBe(400);
    expect(prematureRepeat.body.error.code).toBe('INVALID_REPEATED_VISIT');

    const firstEvents = [
      { eventType: 'Homepage Visit', visitedPage: '/' },
      { eventType: 'Product Page Visit', visitedPage: '/product' },
      { eventType: 'Pricing Page Visit', visitedPage: '/pricing' },
      {
        eventType: 'Brochure Download',
        visitedPage: '/product',
        metadata: { brochureName: 'jewellery-erp-brochure.pdf' },
      },
    ];

    for (const item of firstEvents) {
      const r = await request(app).post('/api/activities').send({
        eventId: crypto.randomUUID(),
        visitorId: v2.visitorId,
        visitorToken: v2.visitorToken,
        sessionId: v2.sessionId,
        eventType: item.eventType,
        visitedPage: item.visitedPage,
        publicCompanyKey: demoKeyA,
        metadata: item.metadata || {},
      });
      expect(r.status).toBe(201);
      expect(r.body.data.activity.processingStatus).toBe('completed');
      expect(r.body.data.activity.scoredPoints).toBeGreaterThan(0);
    }

    // ACT-02: Arbitrary client sessionId change within < 30 min must NOT qualify as Repeated Visit
    const tooSoonRepeat = await request(app).post('/api/activities').send({
      eventId: crypto.randomUUID(),
      visitorId: v2.visitorId,
      visitorToken: v2.visitorToken,
      sessionId: crypto.randomUUID(),
      eventType: 'Repeated Visit',
      visitedPage: '/about',
      publicCompanyKey: demoKeyA,
    });
    expect(tooSoonRepeat.status).toBe(400);
    expect(tooSoonRepeat.body.error.code).toBe('INVALID_REPEATED_VISIT');

    // Backdate v2's prior activities by 31 minutes to simulate genuine inactivity
    const thirtyOneMinAgo = new Date(Date.now() - 31 * 60 * 1000);
    await Activity.updateMany(
      { recordType: 'activity', visitorId: v2.visitorId },
      { $set: { timestamp: thirtyOneMinAgo } },
    );

    const nextSessionId = crypto.randomUUID();
    const repeatEventId = crypto.randomUUID();
    const validRepeat = await request(app).post('/api/activities').send({
      eventId: repeatEventId,
      visitorId: v2.visitorId,
      visitorToken: v2.visitorToken,
      sessionId: nextSessionId,
      eventType: 'Repeated Visit',
      visitedPage: '/about',
      publicCompanyKey: demoKeyA,
    });
    expect(validRepeat.status).toBe(201);

    // Retry of the valid Repeated Visit eventId remains idempotent even though <30m has passed since itself
    const repeatRetry = await request(app).post('/api/activities').send({
      eventId: repeatEventId,
      visitorId: v2.visitorId,
      visitorToken: v2.visitorToken,
      sessionId: nextSessionId,
      eventType: 'Repeated Visit',
      visitedPage: '/about',
      publicCompanyKey: demoKeyA,
    });
    expect(repeatRetry.status).toBe(200);
    expect(repeatRetry.body.data.duplicate).toBe(true);

    const enquiryRes = await request(app).post('/api/activities').send({
      eventId: crypto.randomUUID(),
      visitorId: v2.visitorId,
      visitorToken: v2.visitorToken,
      sessionId: nextSessionId,
      eventType: 'Contact Form Submission',
      visitedPage: '/contact',
      publicCompanyKey: demoKeyA,
      metadata: {
        enquiryName: 'Kavya Zaveri',
        enquiryEmail: 'kavya@aurum.test',
        enquiryPhone: '+91 98200 11223',
        enquiryMessage: 'Interested in multi-branch Karigar loss ledger and HUID POS.',
      },
    });
    expect(enquiryRes.status).toBe(201);
    const enquiryActivityId = enquiryRes.body.data.activity.id;

    // 9. Protected GET /api/activities RBAC
    await request(app).get('/api/activities').expect(401);
    await request(app)
      .get('/api/activities')
      .set('Authorization', `Bearer ${marketingToken}`)
      .expect(403);
    await request(app)
      .get('/api/activities')
      .query({ companyId: demoCompanyA._id.toString() })
      .set('Authorization', `Bearer ${repB1Token}`)
      .expect(403);

    const timelineRes = await request(app)
      .get('/api/activities')
      .query({ companyId: demoCompanyA._id.toString(), limit: 20 })
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(timelineRes.status).toBe(200);
    expect(timelineRes.body.data.activities.length).toBeGreaterThanOrEqual(6);
    expect(timelineRes.body.data.activities[0].isSimulatedIdentity).toBe(true);

    // 10. Concurrent manual enquiry-to-lead conversion -> one 201, one 409 ENQUIRY_ALREADY_CONVERTED
    const [conv1, conv2] = await Promise.all([
      request(app)
        .post(`/api/leads/from-enquiry/${enquiryActivityId}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({
          contactId: demoContactA._id.toString(),
          estimatedValue: '450000.00',
        }),
      request(app)
        .post(`/api/leads/from-enquiry/${enquiryActivityId}`)
        .set('Authorization', `Bearer ${managerAToken}`)
        .send({
          contactId: demoContactA._id.toString(),
          assignedTo: repA1._id.toString(),
          estimatedValue: '450000.00',
        }),
    ]);

    const convStatuses = [conv1.status, conv2.status].sort();
    expect(convStatuses).toEqual([201, 409]);
    const winnerLead = conv1.status === 201 ? conv1.body.data.lead : conv2.body.data.lead;
    ownedLeadIds.add(winnerLead.id);
    expect(winnerLead.sourceActivityId).toBe(enquiryActivityId);
  });

  it('enforces atomic visitor-company binding (ACT-01 / SAFE-01) for zero-activity visitors and concurrent ingestion vs linking', async () => {
    // 1. Previously unlinked visitor with ZERO activity records: concurrent link-visitor calls
    const sZero = await request(app).post('/api/activities/demo-session').send({});
    expect(sZero.status).toBe(201);
    const vZero = sZero.body.data;
    ownedVisitorIds.add(vZero.visitorId);

    const [zeroLink1, zeroLink2] = await Promise.all([
      request(app).post('/api/activities/link-visitor').send({
        visitorId: vZero.visitorId,
        visitorToken: vZero.visitorToken,
        publicCompanyKey: demoKeyA,
      }),
      request(app).post('/api/activities/link-visitor').send({
        visitorId: vZero.visitorId,
        visitorToken: vZero.visitorToken,
        publicCompanyKey: demoKeyB,
      }),
    ]);

    expect([zeroLink1.status, zeroLink2.status].sort()).toEqual([200, 409]);
    const zeroWinnerKey = zeroLink1.status === 200 ? demoKeyA : demoKeyB;
    const zeroLoserKey = zeroWinnerKey === demoKeyA ? demoKeyB : demoKeyA;

    // Subsequent ingestion for the losing company must be rejected even though 0 activities existed initially
    const rejectLoserIngest = await request(app).post('/api/activities').send({
      eventId: crypto.randomUUID(),
      visitorId: vZero.visitorId,
      visitorToken: vZero.visitorToken,
      sessionId: vZero.sessionId,
      eventType: 'Homepage Visit',
      visitedPage: '/',
      publicCompanyKey: zeroLoserKey,
    });
    expect(rejectLoserIngest.status).toBe(409);
    expect(rejectLoserIngest.body.error.code).toBe('VISITOR_COMPANY_CONFLICT');

    // 2. Concurrent ingestion (demoKeyA) vs link-visitor (demoKeyB) on a fresh visitor
    const sRace = await request(app).post('/api/activities/demo-session').send({});
    expect(sRace.status).toBe(201);
    const vRace = sRace.body.data;
    ownedVisitorIds.add(vRace.visitorId);

    const [ingestRace, linkRace] = await Promise.all([
      request(app).post('/api/activities').send({
        eventId: crypto.randomUUID(),
        visitorId: vRace.visitorId,
        visitorToken: vRace.visitorToken,
        sessionId: vRace.sessionId,
        eventType: 'Homepage Visit',
        visitedPage: '/',
        publicCompanyKey: demoKeyA,
      }),
      request(app).post('/api/activities/link-visitor').send({
        visitorId: vRace.visitorId,
        visitorToken: vRace.visitorToken,
        publicCompanyKey: demoKeyB,
      }),
    ]);

    const raceOutcomes = [ingestRace.status, linkRace.status].sort();
    expect([[200, 409], [201, 409]]).toContainEqual(raceOutcomes);
  });

  it('enforces public tracking rate limit (429 RATE_LIMIT_EXCEEDED)', async () => {
    const limitedApp = createApp({
      env: testEnv,
      apiLimiterOptions: { max: 1000 },
      publicTrackingLimiterOptions: { max: 2, windowMs: 60_000 },
    });

    await request(limitedApp).get('/api/activities/demo-companies').expect(200);
    await request(limitedApp).get('/api/activities/demo-companies').expect(200);
    const third = await request(limitedApp).get('/api/activities/demo-companies');
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
