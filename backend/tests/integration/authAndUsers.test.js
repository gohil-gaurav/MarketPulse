import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { getEnv } from '../../config/env.js';
import { bootstrapAdminAndSettings } from '../../jobs/seed.js';
import {
  ALL_MODELS,
  Company,
  SYSTEM_SETTINGS_FILTER,
  User,
  USER_RECORD_FILTER,
} from '../../models/index.js';
import { syncAllModelIndexes } from '../../config/db.js';
import { hashPassword } from '../../utils/password.js';
import { connectTestDatabase, disconnectTestDatabase } from '../setup.js';

describe('MP-022 Authentication, Session Lifecycle, RBAC, Admin CRUD & Settings Integration', () => {
  let app;
  let testEnv;
  const runPrefix = `mp022_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const ownedUserIds = new Set();
  const ownedCompanyIds = new Set();
  let createdSettingsByTest = false;

  const testEmail = (label) => `${runPrefix}_${label}@marketpulse.test`;

  async function registerOwned(label, overrides = {}) {
    const email = testEmail(label);
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: `Test ${label}`,
        email,
        password: 'Password123!',
        phone: '+91 98000 00001',
        ...overrides,
      });
    if (res.body?.data?.user?._id) {
      ownedUserIds.add(res.body.data.user._id);
    }
    return res;
  }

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

  async function cleanupOwnedRecords() {
    if (ownedCompanyIds.size === 0 && ownedUserIds.size === 0 && !createdSettingsByTest) {
      return;
    }
    if (mongoose.connection.name !== 'marketpulse_test') {
      throw new Error(`Refusing cleanup outside marketpulse_test (got ${mongoose.connection.name})`);
    }
    if (ownedCompanyIds.size > 0) {
      await Company.deleteMany({ _id: { $in: [...ownedCompanyIds] } });
      ownedCompanyIds.clear();
    }
    if (ownedUserIds.size > 0) {
      await User.deleteMany({
        _id: { $in: [...ownedUserIds] },
        ...USER_RECORD_FILTER,
      });
      ownedUserIds.clear();
    }
    if (createdSettingsByTest) {
      await User.deleteOne(SYSTEM_SETTINGS_FILTER);
      createdSettingsByTest = false;
    }
  }

  beforeAll(async () => {
    await connectTestDatabase();
    await syncAllModelIndexes(ALL_MODELS);
    testEnv = getEnv();
    app = createApp({
      env: testEnv,
      apiLimiterOptions: { windowMs: 60_000, max: 500 },
      authLimiterOptions: { windowMs: 60_000, max: 500 },
    });
  });

  beforeEach(async () => {
    await cleanupOwnedRecords();
  });

  afterAll(async () => {
    await cleanupOwnedRecords();
    await disconnectTestDatabase();
  });

  it('MP-017: handles public registration, privilege-injection rejection, duplicate & concurrent registration, and seed idempotency', async () => {
    // Reject role escalation / mass assignment
    const injected = await request(app).post('/api/auth/register').send({
      name: 'Attacker',
      email: testEmail('attacker'),
      password: 'Password123!',
      role: 'Admin',
    });
    expect(injected.status).toBe(400);
    expect(injected.body.error.code).toBe('VALIDATION_ERROR');

    // Valid registration creates Sales Representative only without exposing secrets
    const reg = await registerOwned('rep1');
    expect(reg.status).toBe(201);
    expect(reg.body.success).toBe(true);
    expect(reg.body.data.user.role).toBe('Sales Representative');
    expect(reg.body.data.user.passwordHash).toBeUndefined();
    expect(reg.body.data.user.sessions).toBeUndefined();
    expect(reg.body.data.token).toBeTruthy();
    expect(reg.body.data.expiresIn).toBe(1800);

    // Duplicate registration returns 409 DUPLICATE_EMAIL
    const dup = await registerOwned('rep1');
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_EMAIL');

    // Concurrent duplicate registrations: exactly one 201 and one 409
    const concurrentEmail = testEmail('concurrent_reg');
    const [r1, r2] = await Promise.all([
      request(app).post('/api/auth/register').send({
        name: 'Concurrent One',
        email: concurrentEmail,
        password: 'Password123!',
      }),
      request(app).post('/api/auth/register').send({
        name: 'Concurrent Two',
        email: concurrentEmail,
        password: 'Password123!',
      }),
    ]);
    for (const r of [r1, r2]) {
      if (r.body?.data?.user?._id) ownedUserIds.add(r.body.data.user._id);
    }
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);

    // Idempotent Admin bootstrap & system_settings initialization
    const existingSettingsBefore = await User.findOne(SYSTEM_SETTINGS_FILTER).lean();
    const seedRes1 = await bootstrapAdminAndSettings({
      name: 'Seeded Admin',
      email: testEmail('seeded_admin'),
      password: 'AdminPassword123!',
      organizationName: 'MarketPulse Test Org',
    });
    ownedUserIds.add(seedRes1.adminId);
    if (!existingSettingsBefore) {
      createdSettingsByTest = true;
    }
    expect(seedRes1.adminStatus).toBe('created');

    const seedRes2 = await bootstrapAdminAndSettings({
      name: 'Seeded Admin',
      email: testEmail('seeded_admin'),
      password: 'AdminPassword123!',
      organizationName: 'MarketPulse Test Org',
    });
    expect(seedRes2.adminStatus).toBe('skipped_existing');
    expect(seedRes2.adminId).toBe(seedRes1.adminId);
  });

  it('MP-017 & MP-018: enforces login errors, token/session revocation, session cap (20), expired cleanup, and concurrent credential race protection', async () => {
    const activeRep = await createUserDirect({ label: 'login_rep', role: 'Sales Representative' });
    await createUserDirect({ label: 'inactive_rep', role: 'Sales Representative', isActive: false });

    // Unknown email & wrong password return generic INVALID_CREDENTIALS
    const unknownRes = await request(app).post('/api/auth/login').send({
      email: testEmail('does_not_exist'),
      password: 'Password123!',
    });
    expect(unknownRes.status).toBe(401);
    expect(unknownRes.body.error.code).toBe('INVALID_CREDENTIALS');

    const badPassRes = await request(app).post('/api/auth/login').send({
      email: activeRep.email,
      password: 'WrongPassword123!',
    });
    expect(badPassRes.status).toBe(401);
    expect(badPassRes.body.error.code).toBe('INVALID_CREDENTIALS');

    // Inactive user with valid password -> 401 ACCOUNT_INACTIVE
    const inactiveRes = await request(app).post('/api/auth/login').send({
      email: testEmail('inactive_rep'),
      password: 'Password123!',
    });
    expect(inactiveRes.status).toBe(401);
    expect(inactiveRes.body.error.code).toBe('ACCOUNT_INACTIVE');

    // Two active sessions: single-session logout revokes only session 1
    const login1 = await request(app).post('/api/auth/login').send({
      email: activeRep.email,
      password: 'Password123!',
    });
    const login2 = await request(app).post('/api/auth/login').send({
      email: activeRep.email,
      password: 'Password123!',
    });
    expect(login1.status).toBe(200);
    expect(login2.status).toBe(200);

    const token1 = login1.body.data.token;
    const token2 = login2.body.data.token;

    const logout1 = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token1}`);
    expect(logout1.status).toBe(200);
    expect(logout1.body.data.scope).toBe('current_session');

    const replay1 = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token1}`);
    expect(replay1.status).toBe(401);
    expect(replay1.body.error.code).toBe('SESSION_REVOKED');

    const me2 = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token2}`);
    expect(me2.status).toBe(200);

    // Logout-all revokes remaining sessions
    const logoutAll = await request(app)
      .post('/api/auth/logout-all')
      .set('Authorization', `Bearer ${token2}`);
    expect(logoutAll.status).toBe(200);
    const replay2 = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token2}`);
    expect(replay2.status).toBe(401);
    expect(replay2.body.error.code).toBe('SESSION_REVOKED');

    // Malformed & expired JWT rejections
    const malformed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not.a.jwt');
    expect(malformed.status).toBe(401);

    const expiredJwt = jwt.sign(
      { sub: activeRep._id.toString(), sessionId: crypto.randomUUID(), role: 'Sales Representative' },
      testEnv.jwtSecret,
      { algorithm: 'HS256', expiresIn: -5 },
    );
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredJwt}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error.code).toBe('TOKEN_EXPIRED');

    // Expired session cleanup + 20-session cap
    await User.updateOne(
      { _id: activeRep._id, ...USER_RECORD_FILTER },
      {
        $set: {
          sessions: [
            {
              sessionId: crypto.randomUUID(),
              issuedAt: new Date(Date.now() - 3600_000),
              expiresAt: new Date(Date.now() - 1000),
            },
          ],
        },
      },
    );

    const tokens = [];
    for (let i = 0; i < 21; i += 1) {
      const r = await request(app).post('/api/auth/login').send({
        email: activeRep.email,
        password: 'Password123!',
      });
      expect(r.status).toBe(200);
      tokens.push(r.body.data.token);
    }

    const afterCap = await User.findOne({ _id: activeRep._id, ...USER_RECORD_FILTER })
      .select('+sessions')
      .lean();
    expect(afterCap.sessions).toHaveLength(20);
    expect(afterCap.sessions.every((s) => new Date(s.expiresAt) > new Date())).toBe(true);

    // Earliest of the 21 logins was evicted
    const evictedCheck = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokens[0]}`);
    expect(evictedCheck.status).toBe(401);
    expect(evictedCheck.body.error.code).toBe('SESSION_REVOKED');

    // Concurrent login vs password change: newly issued session during password change must not remain valid with old password
    const raceToken = tokens[20];
    const [passChangeRes, concurrentLoginRes] = await Promise.all([
      request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${raceToken}`)
        .send({ currentPassword: 'Password123!', newPassword: 'NewPassword456!' }),
      request(app).post('/api/auth/login').send({
        email: activeRep.email,
        password: 'Password123!',
      }),
    ]);

    expect(passChangeRes.status).toBe(200);
    if (concurrentLoginRes.status === 200) {
      // If concurrent login completed strictly BEFORE password change, password change cleared its session too!
      const checkRaceJwt = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${concurrentLoginRes.body.data.token}`);
      expect(checkRaceJwt.status).toBe(401);
    } else {
      expect(concurrentLoginRes.status).toBe(401);
    }
  });

  it('MP-018, MP-020 & MP-021: enforces 4-role RBAC matrix, team-reps isolation, profile/password rules, SAFE-05, and concurrent last-Admin protection', async () => {
    const existingSettingsBefore = await User.findOne(SYSTEM_SETTINGS_FILTER).lean();
    if (!existingSettingsBefore) {
      createdSettingsByTest = true;
    }

    const admin1 = await createUserDirect({ label: 'admin1', role: 'Admin' });
    const admin2 = await createUserDirect({ label: 'admin2', role: 'Admin' });
    const mgrA = await createUserDirect({ label: 'mgrA', role: 'Sales Manager' });
    const mgrB = await createUserDirect({ label: 'mgrB', role: 'Sales Manager' });
    const repA = await createUserDirect({
      label: 'repA',
      role: 'Sales Representative',
      managerId: mgrA._id,
    });
    const repB = await createUserDirect({
      label: 'repB',
      role: 'Sales Representative',
      managerId: mgrB._id,
    });
    const mkt = await createUserDirect({ label: 'mkt', role: 'Marketing Manager' });

    const loginAs = async (userDoc) => {
      const res = await request(app).post('/api/auth/login').send({
        email: userDoc.email,
        password: 'Password123!',
      });
      expect(res.status).toBe(200);
      return res.body.data.token;
    };

    const [admin1Token, admin2Token, mgrAToken, repAToken, mktToken] = await Promise.all([
      loginAs(admin1),
      loginAs(admin2),
      loginAs(mgrA),
      loginAs(repA),
      loginAs(mkt),
    ]);

    // 4-role matrix checks on /api/users, /api/users/team-reps, /api/users/settings
    expect((await request(app).get('/api/users').set('Authorization', `Bearer ${admin1Token}`)).status).toBe(200);
    expect((await request(app).get('/api/users').set('Authorization', `Bearer ${mgrAToken}`)).status).toBe(403);
    expect((await request(app).get('/api/users').set('Authorization', `Bearer ${repAToken}`)).status).toBe(403);
    expect((await request(app).get('/api/users').set('Authorization', `Bearer ${mktToken}`)).status).toBe(403);

    // SAFE-05: Admin user directory excludes system_settings document
    const directoryRes = await request(app)
      .get('/api/users?limit=50')
      .set('Authorization', `Bearer ${admin1Token}`);
    expect(directoryRes.status).toBe(200);
    expect(directoryRes.body.data.users.every((u) => u.email && u.role)).toBe(true);

    // Sales Manager team-reps isolation (UNC-RBAC-04)
    const mgrReps = await request(app)
      .get('/api/users/team-reps')
      .set('Authorization', `Bearer ${mgrAToken}`);
    expect(mgrReps.status).toBe(200);
    const mgrRepIds = mgrReps.body.data.reps.map((r) => r._id);
    expect(mgrRepIds).toContain(repA._id.toString());
    expect(mgrRepIds).not.toContain(repB._id.toString());

    expect((await request(app).get('/api/users/team-reps').set('Authorization', `Bearer ${repAToken}`)).status).toBe(403);
    expect((await request(app).get('/api/users/team-reps').set('Authorization', `Bearer ${mktToken}`)).status).toBe(403);

    // Admin settings & immutable scoring rules
    const getSettings = await request(app)
      .get('/api/users/settings')
      .set('Authorization', `Bearer ${admin1Token}`);
    expect(getSettings.status).toBe(200);
    expect(getSettings.body.data.baselineScoringRules.cap).toBe(100);
    expect((await request(app).get('/api/users/settings').set('Authorization', `Bearer ${mgrAToken}`)).status).toBe(403);

    const badSettings = await request(app)
      .put('/api/users/settings')
      .set('Authorization', `Bearer ${admin1Token}`)
      .send({ reminderWindowHours: 0 });
    expect(badSettings.status).toBe(400);

    const goodSettings = await request(app)
      .put('/api/users/settings')
      .set('Authorization', `Bearer ${admin1Token}`)
      .send({ organizationName: 'Aurum Admin Org', reminderWindowHours: 48 });
    expect(goodSettings.status).toBe(200);
    expect(goodSettings.body.data.organizationName).toBe('Aurum Admin Org');
    expect(goodSettings.body.data.reminderWindowHours).toBe(48);

    // Invalid ObjectId -> 400 INVALID_OBJECT_ID
    const badIdRes = await request(app)
      .get('/api/users/not-an-id')
      .set('Authorization', `Bearer ${admin1Token}`);
    expect(badIdRes.status).toBe(400);
    expect(badIdRes.body.error.code).toBe('INVALID_OBJECT_ID');

    // Invalid manager assignment (assigning Marketing Manager as managerId) -> 400
    const badManagerRes = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${admin1Token}`)
      .send({
        name: 'Bad Mgr Rep',
        email: testEmail('bad_mgr_rep'),
        password: 'Password123!',
        role: 'Sales Representative',
        managerId: mkt._id.toString(),
      });
    expect(badManagerRes.status).toBe(400);

    // Profile self-service & mass-assignment protection (MP-021)
    const forbiddenProfile = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${repAToken}`)
      .send({ name: 'Hacker', role: 'Admin' });
    expect(forbiddenProfile.status).toBe(400);

    const forbiddenEmail = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${repAToken}`)
      .send({ email: testEmail('changed_self') });
    expect(forbiddenEmail.status).toBe(400);

    const validProfile = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${repAToken}`)
      .send({ name: 'Updated Rep A', phone: '+91 99999 88888' });
    expect(validProfile.status).toBe(200);
    expect(validProfile.body.data.user.name).toBe('Updated Rep A');
    expect(validProfile.body.data.user.role).toBe('Sales Representative');

    // Wrong current password rejected
    const wrongCurrentPw = await request(app)
      .put('/api/auth/password')
      .set('Authorization', `Bearer ${repAToken}`)
      .send({ currentPassword: 'WrongPassword!', newPassword: 'BetterPassword123!' });
    expect(wrongCurrentPw.status).toBe(401);

    // Valid password change revokes all sessions
    const pwChange = await request(app)
      .put('/api/auth/password')
      .set('Authorization', `Bearer ${repAToken}`)
      .send({ currentPassword: 'Password123!', newPassword: 'BetterPassword123!' });
    expect(pwChange.status).toBe(200);
    expect(pwChange.body.data.allSessionsRevoked).toBe(true);

    const afterPwMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${repAToken}`);
    expect(afterPwMe.status).toBe(401);

    // Sensitive admin user update revokes target sessions (email & role change)
    const mktUpdate = await request(app)
      .put(`/api/users/${mkt._id}`)
      .set('Authorization', `Bearer ${admin1Token}`)
      .send({ role: 'Sales Manager' });
    expect(mktUpdate.status).toBe(200);
    const staleMktMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${mktToken}`);
    expect(staleMktMe.status).toBe(401);
    expect(staleMktMe.body.error.code).toBe('SESSION_REVOKED');

    // Resource-in-use deletion check & clean user deletion
    const referencedCompany = await Company.create({
      name: `${runPrefix} Owned Company`,
      industry: 'Jewellery',
      location: 'Mumbai',
      employeeCount: 25,
      annualRevenue: mongoose.Types.Decimal128.fromString('500000.00'),
      size: 'Small',
      createdBy: mgrA._id,
    });
    ownedCompanyIds.add(referencedCompany._id.toString());

    const deleteInUse = await request(app)
      .delete(`/api/users/${mgrA._id}`)
      .set('Authorization', `Bearer ${admin1Token}`);
    expect(deleteInUse.status).toBe(409);
    expect(deleteInUse.body.error.code).toBe('RESOURCE_IN_USE');

    const unusedUser = await createUserDirect({ label: 'unused_temp', role: 'Marketing Manager' });
    const deleteUnused = await request(app)
      .delete(`/api/users/${unusedUser._id}`)
      .set('Authorization', `Bearer ${admin1Token}`);
    expect(deleteUnused.status).toBe(200);
    expect(deleteUnused.body.data.deleted).toBe(true);

    // Concurrent last-active-Admin lockout protection (assuming only admin1 & admin2 active in test DB;
    // deactivate any extra pre-existing admins? Wait: only check if exactly 2 active admins exist in marketpulse_test)
    const activeAdmins = await User.countDocuments({
      ...USER_RECORD_FILTER,
      role: 'Admin',
      isActive: true,
    });
    expect(activeAdmins).toBe(2);

    const [deact1, deact2] = await Promise.all([
      request(app)
        .put(`/api/users/${admin1._id}`)
        .set('Authorization', `Bearer ${admin2Token}`)
        .send({ isActive: false }),
      request(app)
        .put(`/api/users/${admin2._id}`)
        .set('Authorization', `Bearer ${admin1Token}`)
        .send({ isActive: false }),
    ]);
    const deactStatuses = [deact1.status, deact2.status].sort();
    expect(deactStatuses).toEqual([200, 409]);

    const finalAdmins = await User.countDocuments({
      ...USER_RECORD_FILTER,
      role: 'Admin',
      isActive: true,
    });
    expect(finalAdmins).toBe(1);
  });

  it('MP-017: enforces auth-specific rate limiting (429 RATE_LIMIT_EXCEEDED)', async () => {
    const strictApp = createApp({
      env: testEnv,
      apiLimiterOptions: { windowMs: 60_000, max: 100 },
      authLimiterOptions: { windowMs: 60_000, max: 2 },
    });

    await request(strictApp).post('/api/auth/login').send({
      email: testEmail('rl_none'),
      password: 'Password123!',
    });
    await request(strictApp).post('/api/auth/login').send({
      email: testEmail('rl_none'),
      password: 'Password123!',
    });
    const third = await request(strictApp).post('/api/auth/login').send({
      email: testEmail('rl_none'),
      password: 'Password123!',
    });
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
