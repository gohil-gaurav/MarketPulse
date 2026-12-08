import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { JWT_EXPIRES_IN_SECONDS } from '../../config/constants.js';
import { resolveBootstrapInputs } from '../../jobs/seed.js';
import {
  assertCanReassignResource,
  buildAssignedResourceScope,
  buildCompanyReadScope,
} from '../../services/scope.service.js';
import { signAccessToken, verifyAccessToken } from '../../utils/jwt.js';
import { hashPassword, validatePasswordInput, verifyPassword } from '../../utils/password.js';
import { registerBodySchema, updateProfileBodySchema } from '../../validators/auth.validator.js';
import { updateSystemSettingsBodySchema } from '../../validators/user.validator.js';

const TEST_SECRET = 'unit-test-jwt-secret-key-at-least-32-bytes';

describe('MP-017 & MP-018 Unit Tests — Password Policy, JWT, Scope & Seed Validation', () => {
  it('enforces password length and bcrypt 72-byte UTF-8 limit', async () => {
    expect(validatePasswordInput('short').valid).toBe(false);
    expect(validatePasswordInput('        ').valid).toBe(false);
    expect(validatePasswordInput('a'.repeat(73)).valid).toBe(false);
    // 25 3-byte UTF-8 chars = 75 bytes > 72 bytes even though string length is 25
    expect(validatePasswordInput('₹'.repeat(25)).valid).toBe(false);
    expect(validatePasswordInput('ValidPass123!').valid).toBe(true);

    const hash = await hashPassword('ValidPass123!', 10);
    expect(hash).toMatch(/^\$2[aby]\$/);
    await expect(verifyPassword('ValidPass123!', hash)).resolves.toBe(true);
    await expect(verifyPassword('WrongPass123!', hash)).resolves.toBe(false);
    await expect(verifyPassword('ValidPass123!' + 'x'.repeat(70), hash)).resolves.toBe(false);
  });

  it('signs 30-minute HS256 JWTs and rejects tampered, expired, or alg:none tokens', () => {
    const token = signAccessToken(
      { userId: '675500000000000000000001', sessionId: 'sess-uuid', role: 'Admin' },
      TEST_SECRET,
    );
    const decoded = verifyAccessToken(token, TEST_SECRET);
    expect(decoded.sub).toBe('675500000000000000000001');
    expect(decoded.sessionId).toBe('sess-uuid');
    expect(decoded.exp - decoded.iat).toBe(JWT_EXPIRES_IN_SECONDS);

    const expiredToken = jwt.sign(
      { sub: '675500000000000000000001', sessionId: 'sess-uuid' },
      TEST_SECRET,
      { algorithm: 'HS256', expiresIn: -10 },
    );
    expect(() => verifyAccessToken(expiredToken, TEST_SECRET)).toThrow();

    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify({ sub: '675500000000000000000001' })).toString('base64url');
    expect(() => verifyAccessToken(`${header}.${body}.`, TEST_SECRET)).toThrow();
  });

  it('rejects mass assignment and disallowed inputs in Zod schemas', () => {
    const regInjection = registerBodySchema.safeParse({
      name: 'Mallory Rep',
      email: 'mallory@example.com',
      password: 'Password123!',
      role: 'Admin',
    });
    expect(regInjection.success).toBe(false);

    const profileRoleUpdate = updateProfileBodySchema.safeParse({
      name: 'Updated Name',
      email: 'new@example.com',
    });
    expect(profileRoleUpdate.success).toBe(false);

    const settingsBadRange = updateSystemSettingsBodySchema.safeParse({
      reminderWindowHours: 200,
    });
    expect(settingsBadRange.success).toBe(false);

    const settingsTamper = updateSystemSettingsBodySchema.safeParse({
      organizationName: 'Valid Org',
      baselineScoringRules: {},
    });
    expect(settingsTamper.success).toBe(false);
  });

  it('computes role-based scope filters and dual reassignment guards cleanly', () => {
    const mgrId = new mongoose.Types.ObjectId();
    const otherMgrId = new mongoose.Types.ObjectId();
    const rep1Id = new mongoose.Types.ObjectId();

    expect(buildCompanyReadScope({ _id: mgrId, role: 'Admin' })).toEqual({});
    expect(buildCompanyReadScope({ _id: mgrId, role: 'Sales Manager' }, [rep1Id])).toEqual({
      $or: [{ assignedTo: null }, { assignedTo: { $in: [rep1Id] } }],
    });
    expect(buildAssignedResourceScope({ _id: rep1Id, role: 'Sales Representative' })).toEqual({
      assignedTo: rep1Id,
    });

    expect(() =>
      assertCanReassignResource({
        actor: { _id: mgrId, role: 'Sales Manager' },
        sourceOwnerManagerId: otherMgrId,
        destinationRep: { role: 'Sales Representative', isActive: true, managerId: mgrId },
      }),
    ).toThrow(/another Sales Manager team/);

    expect(() =>
      assertCanReassignResource({
        actor: { _id: mgrId, role: 'Sales Manager' },
        sourceOwnerManagerId: mgrId,
        destinationRep: { role: 'Sales Representative', isActive: true, managerId: otherMgrId },
      }),
    ).toThrow(/own team/);
  });

  it('requires explicit env vars for seed bootstrap without hardcoded defaults', async () => {
    await expect(
      resolveBootstrapInputs({ rawEnv: {}, allowInteractive: false }),
    ).rejects.toThrow(/ADMIN_SEED_NAME/);
  });
});
