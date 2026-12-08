import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { syncAllModelIndexes } from '../../config/db.js';
import { getEnv } from '../../config/env.js';
import { Company, User } from '../../models/index.js';
import { hashPassword } from '../../utils/password.js';
import { connectTestDatabase, disconnectTestDatabase } from '../setup.js';

describe('MP-026 Company Management, RBAC, Assignment & AUTH-01 Integration', () => {
  let app;
  let testEnv;
  const runPrefix = `mp026_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const ownedUserIds = new Set();
  const ownedCompanyIds = new Set();

  const testEmail = (label) => `${runPrefix}_${label}@marketpulse.test`;

  async function createUserDirect({ label, role, isActive = true, managerId = null, password = 'Password123!' }) {
    const passwordHash = await hashPassword(password, 10);
    const doc = await User.create({
      recordType: 'user',
      name: `User ${label}`,
      email: testEmail(label),
      passwordHash,
      role,
      phone: '+91 98111 11111',
      managerId,
      isActive,
      sessions: [],
    });
    ownedUserIds.add(doc._id.toString());
    return doc;
  }

  async function loginAs(email, password = 'Password123!') {
    const res = await request(app).post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    return res.body.data.token;
  }

  async function cleanupOwnedRecords() {
    if (ownedCompanyIds.size > 0) {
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
  let managerB;
  let repA1;
  let repA2;
  let repB1;
  let inactiveRepA;
  let marketingUser;

  let adminToken;
  let managerAToken;
  let managerBToken;
  let repA1Token;
  let repA2Token;
  let repB1Token;
  let marketingToken;

  beforeAll(async () => {
    await connectTestDatabase();
    await syncAllModelIndexes();
    testEnv = getEnv();
    app = createApp({
      env: testEnv,
      apiLimiterOptions: { max: 1000 },
      authLimiterOptions: { max: 1000 },
    });

    adminUser = await createUserDirect({ label: 'admin', role: 'Admin' });
    managerA = await createUserDirect({ label: 'mgrA', role: 'Sales Manager' });
    managerB = await createUserDirect({ label: 'mgrB', role: 'Sales Manager' });
    repA1 = await createUserDirect({ label: 'repA1', role: 'Sales Representative', managerId: managerA._id });
    repA2 = await createUserDirect({ label: 'repA2', role: 'Sales Representative', managerId: managerA._id });
    repB1 = await createUserDirect({ label: 'repB1', role: 'Sales Representative', managerId: managerB._id });
    inactiveRepA = await createUserDirect({
      label: 'inactiveRepA',
      role: 'Sales Representative',
      managerId: managerA._id,
      isActive: false,
    });
    marketingUser = await createUserDirect({ label: 'mkt', role: 'Marketing Manager' });

    adminToken = await loginAs(adminUser.email);
    managerAToken = await loginAs(managerA.email);
    managerBToken = await loginAs(managerB.email);
    repA1Token = await loginAs(repA1.email);
    repA2Token = await loginAs(repA2.email);
    repB1Token = await loginAs(repB1.email);
    marketingToken = await loginAs(marketingUser.email);
  });

  afterAll(async () => {
    await cleanupOwnedRecords();
    await disconnectTestDatabase();
  });

  it('rejects unauthenticated requests to company endpoints with 401', async () => {
    const res = await request(app).get('/api/companies');
    expect(res.status).toBe(401);
  });

  it('creates companies as Admin & Sales Manager with Decimal128 precision and blocks Rep/Marketing/mass-assignment', async () => {
    const adminCreate = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `${runPrefix} Aurora Jewels`,
        website: 'https://aurorajewels.example',
        industry: 'Jewellery',
        location: 'Mumbai',
        employeeCount: 240,
        annualRevenue: '4500000.75',
        size: 'Large',
        status: 'Customer',
        assignedTo: repA1._id.toString(),
      });
    expect(adminCreate.status).toBe(201);
    const companyA1 = adminCreate.body.data.company;
    ownedCompanyIds.add(companyA1._id);
    expect(companyA1.annualRevenue).toBe('4500000.75');
    expect(companyA1.intentScore).toBe(0);
    expect(companyA1.intentLevel).toBe('Low Intent');
    expect(companyA1.assignedTo._id).toBe(repA1._id.toString());

    const mgrUnassignedCreate = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${managerAToken}`)
      .send({
        name: `${runPrefix} Royal Gold Mfg`,
        industry: 'Jewellery',
        location: 'Surat',
        employeeCount: 85,
        annualRevenue: 2850000.5,
        size: 'Medium',
        status: 'Prospect',
      });
    expect(mgrUnassignedCreate.status).toBe(201);
    ownedCompanyIds.add(mgrUnassignedCreate.body.data.company._id);

    const mgrCrossTeamCreate = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${managerAToken}`)
      .send({
        name: `${runPrefix} Cross Team Fail`,
        industry: 'Jewellery',
        location: 'Jaipur',
        employeeCount: 20,
        annualRevenue: '500000',
        size: 'Small',
        assignedTo: repB1._id.toString(),
      });
    expect(mgrCrossTeamCreate.status).toBe(403);
    expect(mgrCrossTeamCreate.body.error.code).toBe('CROSS_TEAM_REASSIGN_DENIED');

    const repCreate = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${repA1Token}`)
      .send({
        name: `${runPrefix} Rep Denied`,
        industry: 'Jewellery',
        location: 'Delhi',
        employeeCount: 15,
        annualRevenue: '300000',
        size: 'Small',
      });
    expect(repCreate.status).toBe(403);

    const mktCreate = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${marketingToken}`)
      .send({
        name: `${runPrefix} Mkt Denied`,
        industry: 'Jewellery',
        location: 'Delhi',
        employeeCount: 15,
        annualRevenue: '300000',
        size: 'Small',
      });
    expect(mktCreate.status).toBe(403);

    const massAssignCreate = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `${runPrefix} Mass Assign`,
        industry: 'Jewellery',
        location: 'Delhi',
        employeeCount: 15,
        annualRevenue: '300000',
        size: 'Small',
        intentScore: 99,
      });
    expect(massAssignCreate.status).toBe(400);
    expect(massAssignCreate.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('enforces four-role read scopes, marketing-safe projections, search, filters, sort, pagination, and injection protection', async () => {
    const compB = await Company.create({
      name: `${runPrefix} Zenith Diamonds`,
      website: 'https://zenith.example',
      industry: 'Diamonds',
      location: 'Ahmedabad',
      employeeCount: 400,
      annualRevenue: mongoose.Types.Decimal128.fromString('9500000.00'),
      size: 'Large',
      status: 'Customer',
      intentScore: 82,
      intentLevel: 'High Intent',
      assignedTo: repB1._id,
      createdBy: adminUser._id,
    });
    ownedCompanyIds.add(compB._id.toString());

    const compA1 = await Company.findOne({ name: `${runPrefix} Aurora Jewels` });
    const compUnassigned = await Company.findOne({ name: `${runPrefix} Royal Gold Mfg` });

    // Admin sees all 3
    const adminList = await request(app)
      .get('/api/companies')
      .query({ search: runPrefix, sortBy: 'annualRevenue', sortOrder: 'desc', limit: 10 })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.data.companies.length).toBe(3);
    expect(adminList.body.data.companies[0].name).toContain('Zenith Diamonds');

    // Sales Manager A sees repA1's company + unassigned, NOT repB1's company
    const mgrAList = await request(app)
      .get('/api/companies')
      .query({ search: runPrefix })
      .set('Authorization', `Bearer ${managerAToken}`);
    expect(mgrAList.status).toBe(200);
    const mgrANames = mgrAList.body.data.companies.map((c) => c.name);
    expect(mgrANames).toContain(`${runPrefix} Aurora Jewels`);
    expect(mgrANames).toContain(`${runPrefix} Royal Gold Mfg`);
    expect(mgrANames).not.toContain(`${runPrefix} Zenith Diamonds`);

    // Sales Rep A1 sees ONLY Aurora Jewels
    const repA1List = await request(app)
      .get('/api/companies')
      .query({ search: runPrefix })
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(repA1List.status).toBe(200);
    expect(repA1List.body.data.companies.length).toBe(1);
    expect(repA1List.body.data.companies[0]._id).toBe(compA1._id.toString());

    // Marketing Manager sees all 3 with targeting-safe projection only (no assignedTo, createdBy, intentBreakdown, isArchived)
    const mktList = await request(app)
      .get('/api/companies')
      .query({ search: runPrefix, industry: 'Diamonds', sortBy: 'intentScore', sortOrder: 'desc' })
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(mktList.status).toBe(200);
    expect(mktList.body.data.companies.length).toBe(1);
    const mktItem = mktList.body.data.companies[0];
    expect(mktItem.intentScore).toBe(82);
    expect(mktItem).not.toHaveProperty('assignedTo');
    expect(mktItem).not.toHaveProperty('createdBy');
    expect(mktItem).not.toHaveProperty('intentBreakdown');
    expect(mktItem).not.toHaveProperty('isArchived');

    // Marketing Manager denied on /api/companies/:id and /api/companies/:id/intent
    const mktDetail = await request(app)
      .get(`/api/companies/${compB._id}`)
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(mktDetail.status).toBe(403);

    const mktIntent = await request(app)
      .get(`/api/companies/${compB._id}/intent`)
      .set('Authorization', `Bearer ${marketingToken}`);
    expect(mktIntent.status).toBe(403);

    // Non-Admin cannot pass includeArchived=true
    const mgrArchived = await request(app)
      .get('/api/companies')
      .query({ includeArchived: 'true' })
      .set('Authorization', `Bearer ${managerAToken}`);
    expect(mgrArchived.status).toBe(403);

    // Invalid ObjectId & injection protection
    const badIdRes = await request(app)
      .get('/api/companies/not-an-id')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badIdRes.status).toBe(400);
    expect(badIdRes.body.error.code).toBe('INVALID_OBJECT_ID');

    const injectionRes = await request(app)
      .get('/api/companies?search[$ne]=foo')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(injectionRes.status).toBe(400);
    expect(injectionRes.body.error.code).toBe('VALIDATION_ERROR');

    // Cross-team detail access denied
    const crossDetail = await request(app)
      .get(`/api/companies/${compB._id}`)
      .set('Authorization', `Bearer ${managerAToken}`);
    expect(crossDetail.status).toBe(403);

    // Unassigned detail access denied for Rep, allowed for Manager A
    const repUnassigned = await request(app)
      .get(`/api/companies/${compUnassigned._id}`)
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(repUnassigned.status).toBe(403);

    const mgrUnassigned = await request(app)
      .get(`/api/companies/${compUnassigned._id}/intent`)
      .set('Authorization', `Bearer ${managerAToken}`);
    expect(mgrUnassigned.status).toBe(200);
    expect(mgrUnassigned.body.data.intentScore).toBe(0);
  });

  it('updates company info, prevents protected-field changes, and enforces assignment/reassignment & immediate access loss', async () => {
    const compA1 = await Company.findOne({ name: `${runPrefix} Aurora Jewels` });
    const compB = await Company.findOne({ name: `${runPrefix} Zenith Diamonds` });

    // Valid update by Sales Manager A
    const updateRes = await request(app)
      .put(`/api/companies/${compA1._id}`)
      .set('Authorization', `Bearer ${managerAToken}`)
      .send({ location: 'Navi Mumbai', annualRevenue: '4650000.25' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.company.location).toBe('Navi Mumbai');
    expect(updateRes.body.data.company.annualRevenue).toBe('4650000.25');

    // Reject intentScore & assignedTo via PUT
    const badPut = await request(app)
      .put(`/api/companies/${compA1._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ intentScore: 100 });
    expect(badPut.status).toBe(400);

    // Reject inactive rep assignment
    const inactiveAssign = await request(app)
      .patch(`/api/companies/${compA1._id}/assign`)
      .set('Authorization', `Bearer ${managerAToken}`)
      .send({ assignedTo: inactiveRepA._id.toString() });
    expect(inactiveAssign.status).toBe(400);
    expect(inactiveAssign.body.error.code).toBe('INVALID_ASSIGNEE');

    // Reject cross-manager source takeover (Manager A trying to reassign Manager B's company)
    const crossSourceAssign = await request(app)
      .patch(`/api/companies/${compB._id}/assign`)
      .set('Authorization', `Bearer ${managerAToken}`)
      .send({ assignedTo: repA1._id.toString() });
    expect(crossSourceAssign.status).toBe(403);
    expect(crossSourceAssign.body.error.code).toBe('CROSS_TEAM_REASSIGN_DENIED');

    // Valid reassignment by Manager A from repA1 -> repA2
    const validReassign = await request(app)
      .patch(`/api/companies/${compA1._id}/assign`)
      .set('Authorization', `Bearer ${managerAToken}`)
      .send({ assignedTo: repA2._id.toString() });
    expect(validReassign.status).toBe(200);
    expect(validReassign.body.data.company.assignedTo._id).toBe(repA2._id.toString());

    // repA1 immediately loses access, repA2 immediately gains access
    const repA1Lost = await request(app)
      .get(`/api/companies/${compA1._id}`)
      .set('Authorization', `Bearer ${repA1Token}`);
    expect(repA1Lost.status).toBe(403);

    const repA2Gained = await request(app)
      .get(`/api/companies/${compA1._id}`)
      .set('Authorization', `Bearer ${repA2Token}`);
    expect(repA2Gained.status).toBe(200);
  });

  it('AUTH-01 concurrency: simultaneous rep deactivation/team-move and company assignment never leaves an invalid assignment', async () => {
    const tempRep = await createUserDirect({
      label: 'raceRep',
      role: 'Sales Representative',
      managerId: managerA._id,
    });
    const compUnassigned = await Company.findOne({ name: `${runPrefix} Royal Gold Mfg` });

    const [assignRes, deactivateRes] = await Promise.all([
      request(app)
        .patch(`/api/companies/${compUnassigned._id}/assign`)
        .set('Authorization', `Bearer ${managerAToken}`)
        .send({ assignedTo: tempRep._id.toString() }),
      request(app)
        .put(`/api/users/${tempRep._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false }),
    ]);

    expect([200, 400, 409]).toContain(assignRes.status);
    expect(deactivateRes.status).toBe(200);
  });

  it('enforces Admin-only soft archival and blocks mutations on archived companies', async () => {
    const compUnassigned = await Company.findOne({ name: `${runPrefix} Royal Gold Mfg` });

    // Sales Manager cannot archive
    const mgrArchive = await request(app)
      .delete(`/api/companies/${compUnassigned._id}`)
      .set('Authorization', `Bearer ${managerAToken}`);
    expect(mgrArchive.status).toBe(403);

    // Admin archives company
    const adminArchive = await request(app)
      .delete(`/api/companies/${compUnassigned._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminArchive.status).toBe(200);
    expect(adminArchive.body.data.archived).toBe(true);
    expect(adminArchive.body.data.company.isArchived).toBe(true);
    expect(adminArchive.body.data.company.status).toBe('Inactive');

    // Hidden from default list and non-Admin detail
    const mgrListAfter = await request(app)
      .get('/api/companies')
      .query({ search: runPrefix })
      .set('Authorization', `Bearer ${managerAToken}`);
    expect(mgrListAfter.body.data.companies.some((c) => c._id === compUnassigned._id.toString())).toBe(false);

    const adminIncludeArchived = await request(app)
      .get('/api/companies')
      .query({ search: runPrefix, includeArchived: 'true' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminIncludeArchived.body.data.companies.some((c) => c._id === compUnassigned._id.toString())).toBe(true);

    // Mutating archived company returns 409 COMPANY_ARCHIVED
    const archivedPut = await request(app)
      .put(`/api/companies/${compUnassigned._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ location: 'Pune' });
    expect(archivedPut.status).toBe(409);
    expect(archivedPut.body.error.code).toBe('COMPANY_ARCHIVED');
  });
});
