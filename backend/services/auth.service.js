import crypto from 'node:crypto';
import {
  JWT_EXPIRES_IN_SECONDS,
  MAX_ACTIVE_SESSIONS,
} from '../config/constants.js';
import { getEnv } from '../config/env.js';
import { User, USER_RECORD_FILTER } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { signAccessToken } from '../utils/jwt.js';
import {
  DUMMY_BCRYPT_HASH,
  hashPassword,
  verifyPassword,
} from '../utils/password.js';

export function sanitizeUserDto(userDoc) {
  if (!userDoc) return null;
  const rawManager = userDoc.managerId;
  let managerId = null;
  let manager = null;

  if (rawManager && typeof rawManager === 'object' && rawManager._id) {
    managerId = rawManager._id.toString();
    manager = {
      _id: managerId,
      name: rawManager.name,
      email: rawManager.email,
    };
  } else if (rawManager) {
    managerId = rawManager.toString();
  }

  const dto = {
    _id: userDoc._id.toString(),
    name: userDoc.name,
    email: userDoc.email,
    phone: userDoc.phone ?? '',
    role: userDoc.role,
    managerId,
    isActive: Boolean(userDoc.isActive),
    lastLoginAt: userDoc.lastLoginAt ?? null,
    createdAt: userDoc.createdAt,
    updatedAt: userDoc.updatedAt,
  };

  if (manager) {
    dto.manager = manager;
  }

  return dto;
}

function getRuntimeAuthConfig(envOverride) {
  if (envOverride?.jwtSecret) {
    return {
      jwtSecret: envOverride.jwtSecret,
      bcryptSaltRounds: envOverride.bcryptSaltRounds ?? 10,
    };
  }
  const env = getEnv();
  return {
    jwtSecret: env.jwtSecret,
    bcryptSaltRounds: env.bcryptSaltRounds,
  };
}

function sanitizeUserAgent(userAgent) {
  if (typeof userAgent !== 'string') return '';
  return userAgent.trim().slice(0, 200);
}

function createSessionRecord(now, userAgent) {
  return {
    sessionId: crypto.randomUUID(),
    issuedAt: now,
    expiresAt: new Date(now.getTime() + JWT_EXPIRES_IN_SECONDS * 1000),
    userAgent: sanitizeUserAgent(userAgent),
    lastSeenAt: now,
  };
}

/**
 * Registers a new Sales Representative account (DEC-014) and initializes an active session.
 */
export async function registerUser(payload, { userAgent = '', env } = {}) {
  const { jwtSecret, bcryptSaltRounds } = getRuntimeAuthConfig(env);
  const email = payload.email.trim().toLowerCase();
  const passwordHash = await hashPassword(payload.password, bcryptSaltRounds);
  const now = new Date();
  const session = createSessionRecord(now, userAgent);

  let createdUser;
  try {
    createdUser = await User.create({
      recordType: 'user',
      name: payload.name.trim(),
      email,
      passwordHash,
      role: 'Sales Representative',
      phone: payload.phone ? payload.phone.trim() : '',
      managerId: null,
      isActive: true,
      sessions: [session],
      lastLoginAt: now,
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw new AppError(
        'An account with this email address already exists.',
        409,
        'DUPLICATE_EMAIL',
        [{ field: 'email', message: 'Email is already registered.' }],
      );
    }
    throw err;
  }

  const token = signAccessToken(
    {
      userId: createdUser._id,
      sessionId: session.sessionId,
      role: createdUser.role,
    },
    jwtSecret,
  );

  return {
    user: sanitizeUserDto(createdUser),
    token,
    expiresIn: JWT_EXPIRES_IN_SECONDS,
  };
}

/**
 * Authenticates a staff user with constant-path invalid-credential responses,
 * atomic expired-session pruning + 20-session capping, and stale-credential race protection.
 */
export async function loginUser(payload, { userAgent = '', env } = {}) {
  const { jwtSecret } = getRuntimeAuthConfig(env);
  const email = payload.email.trim().toLowerCase();

  const candidate = await User.findOne({
    ...USER_RECORD_FILTER,
    email,
  })
    .select('+passwordHash')
    .lean();

  if (!candidate) {
    await verifyPassword(payload.password, DUMMY_BCRYPT_HASH);
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const passwordValid = await verifyPassword(payload.password, candidate.passwordHash);
  if (!passwordValid) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (!candidate.isActive) {
    throw new AppError(
      'Your account is inactive. Please contact an administrator.',
      401,
      'ACCOUNT_INACTIVE',
    );
  }

  const now = new Date();
  const session = createSessionRecord(now, userAgent);

  // Atomic conditional pipeline update prevents creating a session if passwordHash, email,
  // role, or isActive mutated concurrently while bcrypt.compare was running.
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: candidate._id,
      ...USER_RECORD_FILTER,
      isActive: true,
      email: candidate.email,
      passwordHash: candidate.passwordHash,
      role: candidate.role,
    },
    [
      {
        $set: {
          lastLoginAt: now,
          sessions: {
            $slice: [
              {
                $concatArrays: [
                  {
                    $filter: {
                      input: { $ifNull: ['$sessions', []] },
                      as: 's',
                      cond: { $gt: ['$$s.expiresAt', now] },
                    },
                  },
                  [session],
                ],
              },
              -MAX_ACTIVE_SESSIONS,
            ],
          },
        },
      },
    ],
    { returnDocument: 'after', updatePipeline: true },
  ).lean();

  if (!updatedUser) {
    throw new AppError(
      'Invalid email or password.',
      401,
      'INVALID_CREDENTIALS',
    );
  }

  const token = signAccessToken(
    {
      userId: updatedUser._id,
      sessionId: session.sessionId,
      role: updatedUser.role,
    },
    jwtSecret,
  );

  return {
    user: sanitizeUserDto(updatedUser),
    token,
    expiresIn: JWT_EXPIRES_IN_SECONDS,
  };
}

/**
 * Revokes only the caller's current sessionId (MP006-R01).
 */
export async function logoutCurrentSession({ userId, sessionId, onSessionsRevoked }) {
  await User.updateOne(
    { _id: userId, ...USER_RECORD_FILTER },
    { $pull: { sessions: { sessionId } } },
  );

  if (typeof onSessionsRevoked === 'function') {
    onSessionsRevoked({ scope: 'session', userId: String(userId), sessionId });
  }

  return { loggedOut: true, scope: 'current_session' };
}

/**
 * Revokes all active sessions for the caller (MP006-R01).
 */
export async function logoutAllSessions({ userId, onSessionsRevoked }) {
  await User.updateOne(
    { _id: userId, ...USER_RECORD_FILTER },
    { $set: { sessions: [] } },
  );

  if (typeof onSessionsRevoked === 'function') {
    onSessionsRevoked({ scope: 'user', userId: String(userId) });
  }

  return { loggedOut: true, scope: 'all_sessions' };
}

/**
 * Returns the current authenticated user profile from DB (explicit recordType: 'user').
 */
export async function getCurrentUser(userId) {
  const user = await User.findOne({ _id: userId, ...USER_RECORD_FILTER })
    .populate({
      path: 'managerId',
      select: 'name email role',
      match: USER_RECORD_FILTER,
    })
    .lean();

  if (!user) {
    throw new AppError('User account not found.', 401, 'UNAUTHENTICATED');
  }

  return sanitizeUserDto(user);
}

/**
 * Updates only self-editable profile fields (name and phone per DEC-018 / UNC-RBAC-05).
 */
export async function updateOwnProfile(userId, payload) {
  const updates = {};
  if (payload.name !== undefined) {
    updates.name = payload.name.trim();
  }
  if (payload.phone !== undefined) {
    updates.phone = payload.phone.trim();
  }

  const updated = await User.findOneAndUpdate(
    { _id: userId, ...USER_RECORD_FILTER, isActive: true },
    { $set: updates },
    { returnDocument: 'after', runValidators: true },
  )
    .populate({
      path: 'managerId',
      select: 'name email role',
      match: USER_RECORD_FILTER,
    })
    .lean();

  if (!updated) {
    throw new AppError('User account not found or inactive.', 401, 'ACCOUNT_INACTIVE');
  }

  return sanitizeUserDto(updated);
}

/**
 * Changes the authenticated user's password and atomically revokes ALL active sessions.
 */
export async function changeOwnPassword(
  userId,
  { currentPassword, newPassword },
  { env, onSessionsRevoked } = {},
) {
  const { bcryptSaltRounds } = getRuntimeAuthConfig(env);

  const user = await User.findOne({
    _id: userId,
    ...USER_RECORD_FILTER,
    isActive: true,
  })
    .select('+passwordHash')
    .lean();

  if (!user) {
    throw new AppError('User account not found or inactive.', 401, 'ACCOUNT_INACTIVE');
  }

  const validCurrent = await verifyPassword(currentPassword, user.passwordHash);
  if (!validCurrent) {
    throw new AppError('Current password is incorrect.', 401, 'INVALID_CREDENTIALS');
  }

  const newHash = await hashPassword(newPassword, bcryptSaltRounds);

  // Atomic check prevents stale passwordHash overwrite under concurrent password changes
  const updated = await User.findOneAndUpdate(
    {
      _id: userId,
      ...USER_RECORD_FILTER,
      isActive: true,
      passwordHash: user.passwordHash,
    },
    {
      $set: {
        passwordHash: newHash,
        sessions: [],
      },
    },
    { returnDocument: 'after' },
  ).lean();

  if (!updated) {
    throw new AppError(
      'Unable to update password due to a concurrent account change. Please sign in again.',
      409,
      'CONCURRENT_ACCOUNT_CHANGE',
    );
  }

  if (typeof onSessionsRevoked === 'function') {
    onSessionsRevoked({ scope: 'user', userId: String(userId) });
  }

  return {
    message: 'Password updated. Please sign in again.',
    allSessionsRevoked: true,
  };
}
