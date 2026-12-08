import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { syncAllModelIndexes } from '../../config/db.js';
import { getEnv } from '../../config/env.js';
import {
  Activity,
  Campaign,
  CampaignAccount,
  Company,
  Contact,
  Lead,
  Notification,
  User,
} from '../../models/index.js';
import { evaluateCampaignTarget } from '../../services/campaign.service.js';
import { hashPassword } from '../../utils/password.js';
import { connectTestDatabase, disconnectTestDatabase } from '../setup.js';

describe('MP-043 Campaign Management & Attribution Analytics Integration Tests', () => {
  let app;
  const runPrefix = `mp043_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  const ownedUserIds = [];
  const ownedCompanyIds = [];
  const ownedContactIds = [];
  const ownedLeadIds = [];
  const ownedActivityIds = [];
  const ownedCampaignIds = [];

  let adminUser;
  let marketingUser;
  let salesManager;
  let salesRep;

  let adminToken;
  let marketingToken;
  let salesManagerToken;
  let salesRepToken;

  async function createUserDirect(label, role) {
    const passwordHash = await hashPassword('Password123!', 10);
    const doc = await User.create({
      recordType: 'user',
      name: `User ${label}`,
      email: `${runPrefix}_${label}@marketpulse.test`,
      passwordHash,
      role,
      isActive: true,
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
    app = createApp({
      env: getEnv(),
      apiLimiterOptions: { max: 2000 },
      authLimiterOptions: { max: 2000 },
      publicTrackingLimiterOptions: { max: 2000 },
    });

    adminUser = await createUserDirect('admin', 'Admin');
    marketingUser = await createUserDirect('mkt', 'Marketing Manager');
    salesManager = await createUserDirect('mgr', 'Sales Manager');
    salesRep = await createUserDirect('rep', 'Sales Representative');

    adminToken = await login(adminUser.email);
    marketingToken = await login(marketingUser.email);
    salesManagerToken = await login(salesManager.email);
    salesRepToken = await login(salesRep.email);
  }, 60000);

  afterAll(async () => {
    if (ownedCampaignIds.length > 0) {
      await Notification.deleteMany({ entityId: { $in: ownedCampaignIds } });
      await CampaignAccount.deleteMany({ campaignId: { $in: ownedCampaignIds } });
      await Campaign.deleteMany({ _id: { $in: ownedCampaignIds } });
    }
    if (ownedActivityIds.length > 0) {
      await Activity.deleteMany({ _id: { $in: ownedActivityIds } });
    }
    if (ownedLeadIds.length > 0) {
      await Lead.deleteMany({ _id: { $in: ownedLeadIds } });
    }
    if (ownedContactIds.length > 0) {
      await Contact.deleteMany({ _id: { $in: ownedContactIds } });
    }
    if (ownedCompanyIds.length > 0) {
      await Company.deleteMany({ _id: { $in: ownedCompanyIds } });
    }
    if (ownedUserIds.length > 0) {
      await User.deleteMany({ _id: { $in: ownedUserIds } });
    }
    await disconnectTestDatabase();
  }, 60000);

  it('enforces 4-role RBAC, target company filtering, Draft/Active/Completed lifecycle, and snapshot locking', async () => {
    const comp1 = await Company.create({
      name: `${runPrefix} Jewellery Co 1`,
      industry: 'Jewellery Retail',
      location: 'Mumbai, India',
      employeeCount: 120,
      annualRevenue: mongoose.Types.Decimal128.fromString('50000000.00'),
      size: 'Medium',
      intentScore: 75,
      intentLevel: 'High Intent',
      createdBy: adminUser._id,
    });
    const comp2 = await Company.create({
      name: `${runPrefix} Jewellery Co 2`,
      industry: 'Jewellery Retail',
      location: 'Surat, India',
      employeeCount: 300,
      annualRevenue: mongoose.Types.Decimal128.fromString('120000000.00'),
      size: 'Large',
      intentScore: 65,
      intentLevel: 'Medium Intent',
      createdBy: adminUser._id,
    });
    ownedCompanyIds.push(comp1._id, comp2._id);

    // Sales Manager & Sales Rep denied
    const repDeny = await request(app)
      .get('/api/campaigns')
      .set('Authorization', `Bearer ${salesRepToken}`);
    expect(repDeny.status).toBe(403);

    const mgrDeny = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${salesManagerToken}`)
      .send({ name: 'Blocked' });
    expect(mgrDeny.status).toBe(403);

    // Target companies query
    const targetRes = await request(app)
      .get('/api/campaigns/target-companies')
      .query({ industry: 'Jewellery Retail', location: 'India', minIntentScore: 60, sizes: 'Medium,Large' })
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(targetRes.status).toBe(200);
    const ids = targetRes.body.data.companies.map((c) => c.id);
    expect(ids).toContain(comp1._id.toString());
    expect(ids).toContain(comp2._id.toString());

    // Create Draft campaign with comp1
    const startDate = new Date(Date.now() - 86400000).toISOString();
    const endDate = new Date(Date.now() + 7 * 86400000).toISOString();
    const createRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${marketingToken}`)
      .send({
        name: `${runPrefix} Campaign`,
        description: 'High-intent jewellery outreach campaign.',
        targetIndustry: 'Jewellery Retail',
        targetLocation: 'India',
        targetCompanySizes: ['Medium', 'Large'],
        minIntentScore: 60,
        startDate,
        endDate,
        status: 'Draft',
        targetMetric: 'converted_leads',
        targetGoal: 1,
        companyIds: [comp1._id.toString()],
      });
    expect(createRes.status).toBe(201);
    const campaignId = createRes.body.data.campaign.id;
    ownedCampaignIds.push(new mongoose.Types.ObjectId(campaignId));

    // Add comp1 (duplicate idempotent) + comp2
    const addRes = await request(app)
      .post(`/api/campaigns/${campaignId}/accounts`)
      .set('Authorization', `Bearer ${marketingToken}`)
      .send({ companyIds: [comp1._id.toString(), comp2._id.toString()] });
    expect(addRes.status).toBe(200);
    expect(addRes.body.data.addedCount).toBe(1);
    expect(addRes.body.data.totalTargetedCompanies).toBe(2);

    // Remove comp2 allowed in Draft
    const removeDraftRes = await request(app)
      .delete(`/api/campaigns/${campaignId}/accounts/${comp2._id}`)
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(removeDraftRes.status).toBe(200);

    // Transition Draft -> Active
    const activateRes = await request(app)
      .put(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${marketingToken}`)
      .send({ status: 'Active' });
    expect(activateRes.status).toBe(200);
    expect(activateRes.body.data.campaign.status).toBe('Active');

    // Snapshot removal locked in Active (409 CAMPAIGN_SNAPSHOT_LOCKED)
    const removeActiveRes = await request(app)
      .delete(`/api/campaigns/${campaignId}/accounts/${comp1._id}`)
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(removeActiveRes.status).toBe(409);
    expect(removeActiveRes.body.error.code).toBe('CAMPAIGN_SNAPSHOT_LOCKED');

    // startDate edit locked in Active (409 CAMPAIGN_START_DATE_LOCKED)
    const startEditRes = await request(app)
      .put(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${marketingToken}`)
      .send({ startDate: new Date().toISOString() });
    expect(startEditRes.status).toBe(409);

    // Complete campaign -> read-only (409 CAMPAIGN_COMPLETED)
    const completeRes = await request(app)
      .put(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Completed' });
    expect(completeRes.status).toBe(200);

    const mutateCompletedRes = await request(app)
      .put(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Should Fail' });
    expect(mutateCompletedRes.status).toBe(409);
    expect(mutateCompletedRes.body.error.code).toBe('CAMPAIGN_COMPLETED');
  });

  it('computes DEC-033 attribution analytics, zero-denominator safety, and triggers CAMPAIGN_TARGET_REACHED once', async () => {
    const compA = await Company.create({
      name: `${runPrefix} Analytics Co A`,
      industry: 'Jewellery Manufacturing',
      location: 'Jaipur, India',
      employeeCount: 150,
      annualRevenue: mongoose.Types.Decimal128.fromString('80000000.00'),
      size: 'Medium',
      intentScore: 80,
      intentLevel: 'High Intent',
      createdBy: adminUser._id,
    });
    const compB = await Company.create({
      name: `${runPrefix} Analytics Co B`,
      industry: 'Jewellery Manufacturing',
      location: 'Jaipur, India',
      employeeCount: 400,
      annualRevenue: mongoose.Types.Decimal128.fromString('200000000.00'),
      size: 'Large',
      intentScore: 70,
      intentLevel: 'High Intent',
      createdBy: adminUser._id,
    });
    const nonMemberComp = await Company.create({
      name: `${runPrefix} NonMember Co`,
      industry: 'Jewellery Manufacturing',
      location: 'Jaipur, India',
      employeeCount: 40,
      annualRevenue: mongoose.Types.Decimal128.fromString('20000000.00'),
      size: 'Small',
      intentScore: 50,
      intentLevel: 'Medium Intent',
      createdBy: adminUser._id,
    });
    ownedCompanyIds.push(compA._id, compB._id, nonMemberComp._id);

    const contactA = await Contact.create({
      firstName: 'Asha',
      lastName: 'Mehta',
      email: `${runPrefix}_asha@example.com`,
      phone: '+91 98200 11111',
      designation: 'Procurement Head',
      companyId: compA._id,
      createdBy: adminUser._id,
    });
    ownedContactIds.push(contactA._id);

    const start = new Date(Date.now() - 86400000);
    const end = new Date(Date.now() + 7 * 86400000);
    const createRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${marketingToken}`)
      .send({
        name: `${runPrefix} Attribution Campaign`,
        description: 'Testing DEC-033 formulas and target notifications.',
        targetIndustry: 'Jewellery Manufacturing',
        targetLocation: 'Jaipur',
        minIntentScore: 50,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        status: 'Active',
        targetMetric: 'converted_leads',
        targetGoal: 1,
        companyIds: [compA._id.toString(), compB._id.toString()],
      });
    expect(createRes.status).toBe(201);
    const campaignId = createRes.body.data.campaign.id;
    ownedCampaignIds.push(new mongoose.Types.ObjectId(campaignId));

    // Zero-denominator baseline
    const zeroRes = await request(app)
      .get(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(zeroRes.status).toBe(200);
    expect(zeroRes.body.data.metrics.campaignConversionRate).toBe(0);
    expect(zeroRes.body.data.metrics.accountConversionRate).toBe(0);

    // 1 attributed enquiry on compA + 1 non-member enquiry (excluded)
    const act1 = await Activity.create({
      recordType: 'activity',
      eventId: crypto.randomUUID(),
      companyId: compA._id,
      visitorId: crypto.randomUUID(),
      sessionId: 'sess-mp043-1',
      eventType: 'Contact Form Submission',
      visitedPage: '/contact',
      timestamp: new Date(),
      campaignId,
      processingStatus: 'completed',
      scoredPoints: 30,
    });
    const actExcluded = await Activity.create({
      recordType: 'activity',
      eventId: crypto.randomUUID(),
      companyId: nonMemberComp._id,
      visitorId: crypto.randomUUID(),
      sessionId: 'sess-mp043-2',
      eventType: 'Contact Form Submission',
      visitedPage: '/contact',
      timestamp: new Date(),
      campaignId,
      processingStatus: 'completed',
      scoredPoints: 30,
    });
    ownedActivityIds.push(act1._id, actExcluded._id);

    // Create 2 attributed leads on compA (1 Open, 1 Converted)
    const leadOpen = await Lead.create({
      title: `${runPrefix} Open Lead`,
      companyId: compA._id,
      contactId: contactA._id,
      assignedTo: salesRep._id,
      status: 'Qualified',
      estimatedValue: mongoose.Types.Decimal128.fromString('500000.00'),
      campaignId,
      createdBy: adminUser._id,
    });
    const leadToConvert = await Lead.create({
      title: `${runPrefix} Convert Lead`,
      companyId: compA._id,
      contactId: contactA._id,
      assignedTo: salesRep._id,
      status: 'Negotiation',
      estimatedValue: mongoose.Types.Decimal128.fromString('1200000.00'),
      campaignId,
      createdBy: adminUser._id,
    });
    ownedLeadIds.push(leadOpen._id, leadToConvert._id);

    // Convert leadToConvert via API -> triggers evaluateCampaignTarget
    const convertRes = await request(app)
      .put(`/api/leads/${leadToConvert._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Converted' });
    expect(convertRes.status).toBe(200);

    const detailsRes = await request(app)
      .get(`/api/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(detailsRes.status).toBe(200);
    const { metrics, campaign } = detailsRes.body.data;
    expect(metrics.totalTargetedCompanies).toBe(2);
    expect(metrics.totalContactsTargeted).toBe(1);
    expect(metrics.enquiries).toBe(1);
    expect(metrics.totalAttributedLeads).toBe(2);
    expect(metrics.convertedLeads).toBe(1);
    expect(metrics.campaignConversionRate).toBe(50);
    expect(metrics.accountConversionRate).toBe(50);
    expect(campaign.targetReachedAt).not.toBeNull();

    const targetNotifs = await Notification.find({
      entityId: campaignId,
      type: 'CAMPAIGN_TARGET_REACHED',
    }).lean();
    expect(targetNotifs.length).toBeGreaterThanOrEqual(2);
  });

  it('CAMP-01/02/03/05: enforces direct & retroactive attribution, concurrent target notifications, concurrent lifecycle locks, and target-company pagination', async () => {
    const safeKeyPrefix = runPrefix.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const demoKeyMember = `${safeKeyPrefix}-member`;
    const demoKeyNonMember = `${safeKeyPrefix}-nonmember`;

    const demoMember = await Company.create({
      name: `${runPrefix} Demo Member Co`,
      industry: 'Jewellery Retail',
      location: 'Mumbai, India',
      employeeCount: 90,
      annualRevenue: mongoose.Types.Decimal128.fromString('40000000.00'),
      size: 'Medium',
      intentScore: 65,
      intentLevel: 'Medium Intent',
      isDemoCompany: true,
      demoPublicKey: demoKeyMember,
      createdBy: adminUser._id,
    });
    const demoNonMember = await Company.create({
      name: `${runPrefix} Demo NonMember Co`,
      industry: 'Jewellery Retail',
      location: 'Mumbai, India',
      employeeCount: 60,
      annualRevenue: mongoose.Types.Decimal128.fromString('25000000.00'),
      size: 'Medium',
      intentScore: 60,
      intentLevel: 'Medium Intent',
      isDemoCompany: true,
      demoPublicKey: demoKeyNonMember,
      createdBy: adminUser._id,
    });
    ownedCompanyIds.push(demoMember._id, demoNonMember._id);

    // CAMP-05: target-companies pagination returns exact non-overlapping slices & meta
    const page1 = await request(app)
      .get('/api/campaigns/target-companies')
      .query({ industry: 'Jewellery Retail', location: 'Mumbai', minIntentScore: 60, page: 1, limit: 1 })
      .set('Authorization', `Bearer ${marketingToken}`);
    const page2 = await request(app)
      .get('/api/campaigns/target-companies')
      .query({ industry: 'Jewellery Retail', location: 'Mumbai', minIntentScore: 60, page: 2, limit: 1 })
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(page1.status).toBe(200);
    expect(page2.status).toBe(200);
    expect(page1.body.meta.total).toBeGreaterThanOrEqual(2);
    expect(page1.body.meta.totalPages).toBeGreaterThanOrEqual(2);
    expect(page1.body.data.companies).toHaveLength(1);
    expect(page2.body.data.companies).toHaveLength(1);
    expect(page1.body.data.companies[0].id).not.toBe(page2.body.data.companies[0].id);

    const startDate = new Date(Date.now() - 86400000).toISOString();
    const endDate = new Date(Date.now() + 7 * 86400000).toISOString();
    const campRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${marketingToken}`)
      .send({
        name: `${runPrefix} Concurrency & Attribution`,
        description: 'Regression test for CAMP-01, CAMP-02, CAMP-03.',
        targetIndustry: 'Jewellery Retail',
        targetLocation: 'Mumbai',
        minIntentScore: 50,
        startDate,
        endDate,
        status: 'Active',
        targetMetric: 'enquiries',
        targetGoal: 1,
        companyIds: [demoMember._id.toString()],
      });
    expect(campRes.status).toBe(201);
    const campId = campRes.body.data.campaign.id;
    ownedCampaignIds.push(new mongoose.Types.ObjectId(campId));

    // CAMP-01: Direct activity ingestion enforces CampaignAccounts membership
    const sess1 = await request(app).post('/api/activities/demo-session').send({});
    expect(sess1.status).toBe(201);

    const badDirect = await request(app)
      .post('/api/activities')
      .send({
        eventId: crypto.randomUUID(),
        visitorId: sess1.body.data.visitorId,
        visitorToken: sess1.body.data.visitorToken,
        sessionId: sess1.body.data.sessionId,
        eventType: 'Pricing Page Visit',
        visitedPage: '/pricing',
        publicCompanyKey: demoKeyNonMember,
        campaignId: campId,
      });
    expect(badDirect.status).toBe(400);
    expect(badDirect.body.error.code).toBe('INVALID_CAMPAIGN_ATTRIBUTION');

    // CAMP-01: Retroactive anonymous linking clears campaignId if linked company is non-member
    const sessAnon = await request(app).post('/api/activities/demo-session').send({});
    expect(sessAnon.status).toBe(201);
    const anonEventId = crypto.randomUUID();
    const anonAct = await request(app)
      .post('/api/activities')
      .send({
        eventId: anonEventId,
        visitorId: sessAnon.body.data.visitorId,
        visitorToken: sessAnon.body.data.visitorToken,
        sessionId: sessAnon.body.data.sessionId,
        eventType: 'Contact Form Submission',
        visitedPage: '/contact',
        campaignId: campId,
        metadata: {
          enquiryName: 'Anon User',
          enquiryEmail: 'anon@example.com',
          enquiryMessage: 'Interested in JewelERP pricing and demo.',
        },
      });
    expect(anonAct.status).toBe(201);

    const linkNonMember = await request(app)
      .post('/api/activities/link-visitor')
      .send({
        visitorId: sessAnon.body.data.visitorId,
        visitorToken: sessAnon.body.data.visitorToken,
        publicCompanyKey: demoKeyNonMember,
      });
    expect(linkNonMember.status).toBe(200);
    const linkedDoc = await Activity.findOne({ eventId: anonEventId }).lean();
    expect(linkedDoc).not.toBeNull();
    ownedActivityIds.push(linkedDoc._id);
    expect(linkedDoc.campaignId).toBeNull();
    expect(linkedDoc.metadata?.campaignAttributionVerified).toBe(false);

    // CAMP-01 + CAMP-02: Direct member enquiry + concurrent evaluateCampaignTarget -> single targetReachedAt & 1 notif per recipient
    const sessMember = await request(app).post('/api/activities/demo-session').send({});
    const memberEventId = crypto.randomUUID();
    const memberAct = await request(app)
      .post('/api/activities')
      .send({
        eventId: memberEventId,
        visitorId: sessMember.body.data.visitorId,
        visitorToken: sessMember.body.data.visitorToken,
        sessionId: sessMember.body.data.sessionId,
        eventType: 'Contact Form Submission',
        visitedPage: '/contact',
        publicCompanyKey: demoKeyMember,
        campaignId: campId,
        metadata: {
          enquiryName: 'Member User',
          enquiryEmail: 'member@example.com',
          enquiryMessage: 'Requesting JewelERP enterprise consultation.',
        },
      });
    expect(memberAct.status).toBe(201);
    const memberActDoc = await Activity.findOne({ eventId: memberEventId }).lean();
    ownedActivityIds.push(memberActDoc._id);

    await Promise.all([
      evaluateCampaignTarget({ campaignId: new mongoose.Types.ObjectId(campId) }),
      evaluateCampaignTarget({ campaignId: new mongoose.Types.ObjectId(campId) }),
    ]);

    const notifs = await Notification.find({
      entityId: new mongoose.Types.ObjectId(campId),
      type: 'CAMPAIGN_TARGET_REACHED',
    }).lean();
    const recipientIds = notifs.map((n) => n.recipientId.toString());
    expect(new Set(recipientIds).size).toBe(recipientIds.length);
    expect(notifs.length).toBeGreaterThanOrEqual(2);

    // CAMP-03: Concurrent Draft -> Active vs DELETE /accounts/:companyId
    const draftRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${marketingToken}`)
      .send({
        name: `${runPrefix} Concurrent Lifecycle`,
        description: 'Testing concurrent Draft->Active vs account removal.',
        targetIndustry: 'All',
        targetLocation: 'All',
        minIntentScore: 0,
        startDate,
        endDate,
        status: 'Draft',
        companyIds: [demoMember._id.toString()],
      });
    expect(draftRes.status).toBe(201);
    const draftId = draftRes.body.data.campaign.id;
    ownedCampaignIds.push(new mongoose.Types.ObjectId(draftId));

    const [activateOutcome, removeOutcome] = await Promise.all([
      request(app)
        .put(`/api/campaigns/${draftId}`)
        .set('Authorization', `Bearer ${marketingToken}`)
        .send({ status: 'Active' }),
      request(app)
        .delete(`/api/campaigns/${draftId}/accounts/${demoMember._id}`)
        .set('Authorization', `Bearer ${marketingToken}`),
    ]);

    const finalCampaign = await Campaign.findById(draftId).lean();
    const remainingAccounts = await CampaignAccount.countDocuments({ campaignId: draftId });
    expect(finalCampaign.status).toBe('Active');
    // Either removal happened before activation (0 accounts, 200) or activation locked it (1 account, 409)
    if (removeOutcome.status === 200) {
      expect(remainingAccounts).toBe(0);
      expect(activateOutcome.status).toBe(200);
    } else {
      expect(removeOutcome.status).toBe(409);
      expect(remainingAccounts).toBe(1);
    }
  });
});
