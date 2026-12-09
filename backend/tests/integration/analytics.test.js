import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { syncAllModelIndexes } from '../../config/db.js';
import { getEnv } from '../../config/env.js';
import { LEAD_STAGES } from '../../config/constants.js';
import {
  Activity,
  Campaign,
  CampaignAccount,
  Company,
  Contact,
  Lead,
  User,
} from '../../models/index.js';
import { hashPassword } from '../../utils/password.js';
import { connectTestDatabase, disconnectTestDatabase } from '../setup.js';

describe('MP-048 Dashboard Analytics & Role-Based Scope Integration Tests', () => {
  let app;
  const runPrefix = `mp048_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  const ownedUserIds = [];
  const ownedCompanyIds = [];
  const ownedContactIds = [];
  const ownedLeadIds = [];
  const ownedActivityIds = [];
  const ownedCampaignIds = [];

  let adminUser;
  let mgrA;
  let mgrB;
  let repA1;
  let repA2;
  let repB1;
  let marketingUser;

  let adminToken;
  let mgrAToken;
  let repA1Token;
  let marketingToken;

  async function createUserDirect(label, role, managerId = null) {
    const passwordHash = await hashPassword('Password123!', 10);
    const doc = await User.create({
      recordType: 'user',
      name: `User ${label}`,
      email: `${runPrefix}_${label}@marketpulse.test`,
      passwordHash,
      role,
      managerId,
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
    mgrA = await createUserDirect('mgra', 'Sales Manager');
    mgrB = await createUserDirect('mgrb', 'Sales Manager');
    repA1 = await createUserDirect('repa1', 'Sales Representative', mgrA._id);
    repA2 = await createUserDirect('repa2', 'Sales Representative', mgrA._id);
    repB1 = await createUserDirect('repb1', 'Sales Representative', mgrB._id);
    marketingUser = await createUserDirect('mkt', 'Marketing Manager');

    adminToken = await login(adminUser.email);
    mgrAToken = await login(mgrA.email);
    repA1Token = await login(repA1.email);
    marketingToken = await login(marketingUser.email);
  }, 60000);

  afterAll(async () => {
    if (ownedCampaignIds.length > 0) {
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

  it('rejects unauthenticated requests, malformed ranges, and unsupported filters, and handles empty-scope zero denominators', async () => {
    const unauth = await request(app).get('/api/analytics/dashboard');
    expect(unauth.status).toBe(401);

    const badFilter = await request(app)
      .get('/api/analytics/dashboard')
      .query({ unsupported: '1' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badFilter.status).toBe(400);

    const badRange = await request(app)
      .get('/api/analytics/dashboard')
      .query({ startDate: '2026-12-10T00:00:00.000Z', endDate: '2026-12-01T00:00:00.000Z' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badRange.status).toBe(400);

    // Rep A1 before any records assigned: 0 denominators & all 7 lead stages zero-filled
    const emptyRep = await request(app)
      .get('/api/analytics/dashboard')
      .query({ months: 3 })
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(emptyRep.status).toBe(200);
    expect(emptyRep.body.data.kpis).toEqual({
      totalCompanies: 0,
      totalContacts: 0,
      totalLeads: 0,
      highIntentAccounts: 0,
      activeCampaigns: null,
      convertedLeads: 0,
      conversionRate: 0,
      revenuePipeline: '0.00',
    });
    expect(emptyRep.body.data.charts.leadsByStatus).toHaveLength(LEAD_STAGES.length);
    expect(emptyRep.body.data.charts.leadsByStatus.every((s) => s.count === 0)).toBe(true);
    expect(emptyRep.body.data.charts.monthlyLeadGeneration).toHaveLength(3);
  });

  it('enforces 4-role isolation, SAFE-07 Decimal128 precision, IST month boundaries, intent >= 70 boundary, and DEC-033 campaign metrics', async () => {

    const compA1 = await Company.create({
      name: `${runPrefix} Alpha Jewels`,
      industry: 'Jewellery Retail',
      location: 'Mumbai, India',
      employeeCount: 100,
      annualRevenue: mongoose.Types.Decimal128.fromString('50000000.00'),
      size: 'Medium',
      intentScore: 70, // exact high-intent boundary (>= 70)
      intentLevel: 'High Intent',
      assignedTo: repA1._id,
      createdBy: adminUser._id,
    });
    const compA2 = await Company.create({
      name: `${runPrefix} Beta Exports`,
      industry: 'Diamond Wholesale',
      location: 'Surat, India',
      employeeCount: 250,
      annualRevenue: mongoose.Types.Decimal128.fromString('90000000.00'),
      size: 'Large',
      intentScore: 69, // just below high-intent threshold
      intentLevel: 'Medium Intent',
      assignedTo: repA2._id,
      createdBy: adminUser._id,
    });
    const compUnassigned = await Company.create({
      name: `${runPrefix} Unassigned Gems`,
      industry: 'Jewellery Retail',
      location: 'Jaipur, India',
      employeeCount: 40,
      annualRevenue: mongoose.Types.Decimal128.fromString('15000000.00'),
      size: 'Small',
      intentScore: 85,
      intentLevel: 'High Intent',
      assignedTo: null,
      createdBy: adminUser._id,
    });
    const compB1 = await Company.create({
      name: `${runPrefix} Team B Diamonds`,
      industry: 'Diamond Wholesale',
      location: 'Delhi, India',
      employeeCount: 300,
      annualRevenue: mongoose.Types.Decimal128.fromString('120000000.00'),
      size: 'Large',
      intentScore: 95,
      intentLevel: 'High Intent',
      assignedTo: repB1._id,
      createdBy: adminUser._id,
    });
    const compArchived = await Company.create({
      name: `${runPrefix} Archived Co`,
      industry: 'Archived Industry',
      location: 'Pune, India',
      employeeCount: 20,
      annualRevenue: mongoose.Types.Decimal128.fromString('1000000.00'),
      size: 'Small',
      intentScore: 99,
      intentLevel: 'High Intent',
      assignedTo: repA1._id,
      isArchived: true,
      archivedAt: new Date(),
      archivedBy: adminUser._id,
      createdBy: adminUser._id,
    });
    ownedCompanyIds.push(compA1._id, compA2._id, compUnassigned._id, compB1._id, compArchived._id);

    const contactA1 = await Contact.create({
      firstName: 'Asha',
      lastName: 'Rao',
      email: `${runPrefix}_asha@example.com`,
      phone: '+91 98200 10001',
      designation: 'Director',
      companyId: compA1._id,
      createdBy: adminUser._id,
    });
    const contactB1 = await Contact.create({
      firstName: 'Vikram',
      lastName: 'Sen',
      email: `${runPrefix}_vikram@example.com`,
      phone: '+91 98200 10002',
      designation: 'CEO',
      companyId: compB1._id,
      createdBy: adminUser._id,
    });
    const contactArchived = await Contact.create({
      firstName: 'Ghost',
      lastName: 'User',
      email: `${runPrefix}_ghost@example.com`,
      phone: '+91 98200 10003',
      designation: 'Owner',
      companyId: compArchived._id,
      createdBy: adminUser._id,
    });
    ownedContactIds.push(contactA1._id, contactB1._id, contactArchived._id);

    const campStart = new Date('2026-11-01T00:00:00.000Z');
    const campEnd = new Date('2026-12-31T23:59:59.999Z');
    const campaign = await Campaign.create({
      name: `${runPrefix} Active Q4`,
      description: 'Active campaign for analytics verification.',
      targetIndustry: 'Jewellery Retail',
      targetLocation: 'India',
      targetCompanySizes: ['Medium', 'Large'],
      minIntentScore: 60,
      startDate: campStart,
      endDate: campEnd,
      status: 'Active',
      targetMetric: 'converted_leads',
      targetGoal: 2,
      createdBy: marketingUser._id,
    });
    ownedCampaignIds.push(campaign._id);

    await CampaignAccount.create({
      campaignId: campaign._id,
      companyId: compA1._id,
      addedBy: marketingUser._id,
      intentScoreAtSelection: 70,
    });

    // visitor_binding doc (must never leak into analytics)
    const vb = await Activity.create({
      recordType: 'visitor_binding',
      visitorId: crypto.randomUUID(),
      companyId: compA1._id,
    });
    const enq = await Activity.create({
      recordType: 'activity',
      eventId: crypto.randomUUID(),
      companyId: compA1._id,
      visitorId: crypto.randomUUID(),
      sessionId: 'sess-mp048-1',
      eventType: 'Contact Form Submission',
      visitedPage: '/contact',
      timestamp: new Date('2026-12-02T10:00:00.000Z'),
      campaignId: campaign._id,
      processingStatus: 'completed',
      scoredPoints: 30,
    });
    ownedActivityIds.push(vb._id, enq._id);

    // Leads for Rep A1:
    // - Open Proposal: 123456.78
    // - Open Negotiation: 876543.22
    // - Open Qualified: 0.01  => sum = 1000000.01 (SAFE-07 exact fractional INR!)
    // - Converted: 500000.00 (excluded from open pipeline)
    // - Lost: 250000.00 (excluded from open pipeline)
    // Also place one lead at 2026-11-30T18:30:00.000Z == 2026-12-01T00:00:00+05:30 IST -> '2026-12'
    const istBoundaryDate = new Date('2026-11-30T18:30:00.000Z');
    const lead1 = await Lead.create({
      title: `${runPrefix} Proposal Lead`,
      companyId: compA1._id,
      contactId: contactA1._id,
      assignedTo: repA1._id,
      status: 'Proposal',
      estimatedValue: mongoose.Types.Decimal128.fromString('123456.78'),
      campaignId: campaign._id,
      createdBy: adminUser._id,
      createdAt: istBoundaryDate,
    });
    const lead2 = await Lead.create({
      title: `${runPrefix} Negotiation Lead`,
      companyId: compA1._id,
      contactId: contactA1._id,
      assignedTo: repA1._id,
      status: 'Negotiation',
      estimatedValue: mongoose.Types.Decimal128.fromString('876543.22'),
      createdBy: adminUser._id,
      createdAt: istBoundaryDate,
    });
    const lead3 = await Lead.create({
      title: `${runPrefix} Qualified Lead`,
      companyId: compA1._id,
      contactId: contactA1._id,
      assignedTo: repA1._id,
      status: 'Qualified',
      estimatedValue: mongoose.Types.Decimal128.fromString('0.01'),
      createdBy: adminUser._id,
      createdAt: istBoundaryDate,
    });
    const lead4 = await Lead.create({
      title: `${runPrefix} Converted Lead`,
      companyId: compA1._id,
      contactId: contactA1._id,
      assignedTo: repA1._id,
      status: 'Converted',
      estimatedValue: mongoose.Types.Decimal128.fromString('500000.00'),
      campaignId: campaign._id,
      convertedAt: new Date('2026-12-03T10:00:00.000Z'),
      closedAt: new Date('2026-12-03T10:00:00.000Z'),
      createdBy: adminUser._id,
      createdAt: istBoundaryDate,
    });
    const lead5 = await Lead.create({
      title: `${runPrefix} Lost Lead`,
      companyId: compA1._id,
      contactId: contactA1._id,
      assignedTo: repA1._id,
      status: 'Lost',
      estimatedValue: mongoose.Types.Decimal128.fromString('250000.00'),
      closedAt: new Date('2026-12-04T10:00:00.000Z'),
      createdBy: adminUser._id,
      createdAt: istBoundaryDate,
    });
    // Team B lead (must NEVER leak to Manager A or Rep A1)
    const leadB1 = await Lead.create({
      title: `${runPrefix} Team B Lead`,
      companyId: compB1._id,
      contactId: contactB1._id,
      assignedTo: repB1._id,
      status: 'New',
      estimatedValue: mongoose.Types.Decimal128.fromString('999999.99'),
      createdBy: adminUser._id,
      createdAt: istBoundaryDate,
    });
    ownedLeadIds.push(lead1._id, lead2._id, lead3._id, lead4._id, lead5._id, leadB1._id);

    // 1. Sales Rep A1 scope
    const repRes = await request(app)
      .get('/api/analytics/dashboard')
      .query({ startDate: '2026-11-01T00:00:00.000Z', endDate: '2026-12-31T23:59:59.999Z' })
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(repRes.status).toBe(200);
    expect(repRes.body.meta.scope).toBe('assigned');
    expect(repRes.body.data.kpis).toEqual({
      totalCompanies: 1, // compArchived excluded!
      totalContacts: 1, // contactArchived excluded!
      totalLeads: 5,
      highIntentAccounts: 1, // compA1 (70)
      activeCampaigns: null,
      convertedLeads: 1,
      conversionRate: 20,
      revenuePipeline: '1000000.01', // SAFE-07 exact fractional INR!
    });
    const decBucket = repRes.body.data.charts.monthlyLeadGeneration.find((m) => m.month === '2026-12');
    expect(decBucket.count).toBe(5); // IST boundary placed 2026-11-30T18:30Z into 2026-12
    expect(repRes.body.data.charts.salesRepPerformance).toHaveLength(1);
    expect(repRes.body.data.charts.salesRepPerformance[0].repId).toBe(repA1._id.toString());
    expect(repRes.body.data.charts.campaignPerformance).toEqual([]);

    // 2. Sales Manager A scope (team + unassigned companies; team leads only; no Team B leakage)
    const mgrRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${mgrAToken}`);
    expect(mgrRes.status).toBe(200);
    expect(mgrRes.body.meta.scope).toBe('team');
    expect(mgrRes.body.data.kpis.totalCompanies).toBe(3); // compA1, compA2, compUnassigned
    expect(mgrRes.body.data.kpis.totalContacts).toBe(1); // contactA1 only (excludes Team B & archived)
    expect(mgrRes.body.data.kpis.highIntentAccounts).toBe(2); // compA1 (70), compUnassigned (85); compA2 (69) excluded
    expect(mgrRes.body.data.kpis.totalLeads).toBe(5);
    expect(mgrRes.body.data.kpis.revenuePipeline).toBe('1000000.01');
    expect(mgrRes.body.data.kpis.activeCampaigns).toBeNull();
    const mgrRepIds = mgrRes.body.data.charts.salesRepPerformance.map((r) => r.repId);
    expect(mgrRepIds).not.toContain(repB1._id.toString());

    // 3. Marketing Manager scope (safe aggregates only; no private contacts/leads/pipeline/notes)
    const mktRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(mktRes.status).toBe(200);
    expect(mktRes.body.meta.scope).toBe('marketing');
    expect(mktRes.body.data.kpis.totalContacts).toBeNull();
    expect(mktRes.body.data.kpis.totalLeads).toBeNull();
    expect(mktRes.body.data.kpis.convertedLeads).toBeNull();
    expect(mktRes.body.data.kpis.conversionRate).toBeNull();
    expect(mktRes.body.data.kpis.revenuePipeline).toBeNull();
    expect(mktRes.body.data.kpis.activeCampaigns).toBeGreaterThanOrEqual(1);
    expect(mktRes.body.data.charts.leadsByStatus).toEqual([]);
    expect(mktRes.body.data.charts.monthlyLeadGeneration).toEqual([]);
    expect(mktRes.body.data.charts.salesRepPerformance).toEqual([]);
    const campPerf = mktRes.body.data.charts.campaignPerformance.find(
      (c) => c.campaignId === campaign._id.toString(),
    );
    expect(campPerf).toBeDefined();
    expect(campPerf.targetedCompanies).toBe(1);
    expect(campPerf.enquiries).toBe(1);
    expect(campPerf.totalAttributedLeads).toBe(2);
    expect(campPerf.convertedLeads).toBe(1);
    expect(campPerf.campaignConversionRate).toBe(50);
    expect(campPerf.accountConversionRate).toBe(100);
    // Marketing highIntentCompanies must not expose status or assignedTo
    for (const item of mktRes.body.data.charts.highIntentCompanies) {
      expect(item.status).toBeUndefined();
      expect(item.assignedTo).toBeUndefined();
    }

    // 4. Admin org-wide scope
    const adminRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.meta.scope).toBe('organization');
    expect(adminRes.body.data.kpis.totalCompanies).toBeGreaterThanOrEqual(4);
    expect(adminRes.body.data.kpis.totalLeads).toBeGreaterThanOrEqual(6);
    expect(adminRes.body.data.charts.highIntentCompanies.some((c) => c.id === compArchived._id.toString())).toBe(false);
  });
});
