import mongoose from 'mongoose';
import {
  BASELINE_INTENT_SCORING_RULES,
  DEFAULT_ORGANIZATION_NAME,
  DEFAULT_REMINDER_WINDOW_HOURS,
} from '../config/constants.js';
import { getEnv } from '../config/env.js';
import {
  Campaign,
  CampaignAccount,
  Company,
  Contact,
  Lead,
  SYSTEM_SETTINGS_FILTER,
  Task,
  User,
  USER_RECORD_FILTER,
} from '../models/index.js';
import AppError from '../utils/AppError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { hashPassword } from '../utils/password.js';
import { escapeRegex } from '../utils/sanitize.js';
import { sanitizeUserDto } from './auth.service.js';
import { validateManagerAssignment } from './scope.service.js';

function getBcryptSaltRounds(envOverride) {
  if (envOverride?.bcryptSaltRounds) return envOverride.bcryptSaltRounds;
  try {
    return getEnv().bcryptSaltRounds;
  } catch {
    return 10;
  }
}

async function lockAdminGuardAndEnsureSettings(session, updatedBy = undefined) {
  const setOnInsert = {
    recordType: 'system_settings',
    settingsKey: 'global',
    'systemSettings.organizationName': DEFAULT_ORGANIZATION_NAME,
    'systemSettings.reminderWindowHours': DEFAULT_REMINDER_WINDOW_HOURS,
  };
  const updateDoc = {
    $setOnInsert: setOnInsert,
    $inc: { 'systemSettings.adminGuardVersion': 1 },
  };
  if (updatedBy) {
    updateDoc.$set = { 'systemSettings.updatedBy': updatedBy };
  }

  return User.findOneAndUpdate(SYSTEM_SETTINGS_FILTER, updateDoc, {
    upsert: true,
    setDefaultsOnInsert: false,
    returnDocument: 'after',
    session,
  }).lean();
}

function formatSettingsResponse(doc) {
  return {
    organizationName: doc?.systemSettings?.organizationName ?? DEFAULT_ORGANIZATION_NAME,
    reminderWindowHours: doc?.systemSettings?.reminderWindowHours ?? DEFAULT_REMINDER_WINDOW_HOURS,
    baselineScoringRules: BASELINE_INTENT_SCORING_RULES,
    updatedAt: doc?.updatedAt ?? null,
  };
}

/**
 * Lists users with server-side pagination, search, role, and status filters (Admin only).
 * Explicitly enforces recordType: 'user' (SAFE-05).
 */
export async function listUsers(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { ...USER_RECORD_FILTER };

  if (query.role) {
    filter.role = query.role;
  }
  if (typeof query.isActive === 'boolean') {
    filter.isActive = query.isActive;
  }
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'managerId',
        select: 'name email role',
        match: USER_RECORD_FILTER,
      })
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users: users.map(sanitizeUserDto),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

/**
 * Fetches one staff user by ObjectId (Admin only, SAFE-05).
 */
export async function getUserById(userId) {
  const user = await User.findOne({ _id: userId, ...USER_RECORD_FILTER })
    .populate({
      path: 'managerId',
      select: 'name email role',
      match: USER_RECORD_FILTER,
    })
    .lean();

  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  return sanitizeUserDto(user);
}

/**
 * Lists active Sales Representatives scoped for Admin (all active reps) or Sales Manager (own team).
 * Implements UNC-RBAC-04 with explicit recordType: 'user' filtering (SAFE-05).
 */
export async function listTeamReps(actor, query = {}) {
  const filter = {
    ...USER_RECORD_FILTER,
    role: 'Sales Representative',
    isActive: true,
  };

  if (actor.role === 'Sales Manager') {
    filter.managerId = actor._id;
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const reps = await User.find(filter)
    .select('_id name email phone role managerId isActive')
    .sort({ name: 1 })
    .lean();

  return reps.map((rep) => ({
    _id: rep._id.toString(),
    name: rep.name,
    email: rep.email,
    phone: rep.phone ?? '',
    role: rep.role,
    managerId: rep.managerId ? rep.managerId.toString() : null,
    isActive: Boolean(rep.isActive),
  }));
}

/**
 * Creates a new staff user account (Admin only, SAFE-05).
 */
export async function createUserByAdmin(payload, { env } = {}) {
  const saltRounds = getBcryptSaltRounds(env);
  const normalizedEmail = payload.email.trim().toLowerCase();
  const validManagerId = await validateManagerAssignment(User, {
    role: payload.role,
    managerId: payload.managerId ?? null,
  });
  const passwordHash = await hashPassword(payload.password, saltRounds);

  let created;
  try {
    created = await User.create({
      recordType: 'user',
      name: payload.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: payload.role,
      phone: payload.phone ? payload.phone.trim() : '',
      managerId: validManagerId,
      isActive: payload.isActive ?? true,
      sessions: [],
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

  return getUserById(created._id);
}

/**
 * Updates a staff user (Admin only) with MongoDB TX + systemSettings.adminGuardVersion
 * concurrency-safe last-Admin lockout protection and all-session revocation on sensitive edits.
 */
export async function updateUserByAdmin(
  targetUserId,
  payload,
  { actorId, onSessionsRevoked } = {},
) {
  const session = await mongoose.startSession();
  let sessionsRevoked = false;

  try {
    await session.withTransaction(async () => {
      await lockAdminGuardAndEnsureSettings(session, actorId);

      const target = await User.findOne({
        _id: targetUserId,
        ...USER_RECORD_FILTER,
      })
        .select('+passwordHash +sessions')
        .session(session);

      if (!target) {
        throw new AppError('User not found.', 404, 'NOT_FOUND');
      }

      const nextRole = payload.role ?? target.role;
      const nextIsActive = payload.isActive !== undefined ? payload.isActive : target.isActive;
      const nextEmail = payload.email !== undefined ? payload.email.trim().toLowerCase() : target.email;

      let nextManagerId =
        payload.managerId !== undefined ? payload.managerId : target.managerId;
      if (nextRole !== 'Sales Representative') {
        if (payload.managerId !== undefined && payload.managerId !== null) {
          throw new AppError(
            'managerId is valid only for Sales Representative accounts.',
            400,
            'VALIDATION_ERROR',
            [{ field: 'managerId', message: 'Only Sales Representatives can be assigned a manager.' }],
          );
        }
        nextManagerId = null;
      }

      await validateManagerAssignment(User, {
        role: nextRole,
        managerId: nextManagerId,
        session,
      });

      // Concurrency-safe last-active-Admin check serialized via adminGuardVersion write lock
      const wasActiveAdmin = target.role === 'Admin' && target.isActive === true;
      const remainsActiveAdmin = nextRole === 'Admin' && nextIsActive === true;
      if (wasActiveAdmin && !remainsActiveAdmin) {
        const remainingAdmins = await User.countDocuments({
          ...USER_RECORD_FILTER,
          role: 'Admin',
          isActive: true,
          _id: { $ne: target._id },
        }).session(session);

        if (remainingAdmins < 1) {
          throw new AppError(
            'Cannot deactivate or demote the last active Admin.',
            409,
            'LAST_ADMIN_LOCKOUT',
          );
        }
      }

      const roleChanged = nextRole !== target.role;
      const statusChanged = nextIsActive !== target.isActive;
      const emailChanged = nextEmail !== target.email;
      const managerChanged =
        (nextManagerId ? nextManagerId.toString() : null) !==
        (target.managerId ? target.managerId.toString() : null);

      if (payload.name !== undefined) {
        target.name = payload.name.trim();
      }
      if (payload.phone !== undefined) {
        target.phone = payload.phone.trim();
      }
      target.email = nextEmail;
      target.role = nextRole;
      target.managerId = nextManagerId;
      target.isActive = nextIsActive;

      if (roleChanged || statusChanged || emailChanged || managerChanged) {
        target.sessions = [];
        sessionsRevoked = true;
      }

      try {
        await target.save({ session });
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
    });
  } finally {
    await session.endSession();
  }

  if (sessionsRevoked && typeof onSessionsRevoked === 'function') {
    onSessionsRevoked({ scope: 'user', userId: String(targetUserId) });
  }

  return getUserById(targetUserId);
}

/**
 * Deletes a user if unreferenced and not the caller or last active Admin (TX + adminGuardVersion).
 */
export async function deleteUserByAdmin(targetUserId, { actorId, onSessionsRevoked } = {}) {
  if (String(targetUserId) === String(actorId)) {
    throw new AppError(
      'You cannot delete your own active Admin account.',
      409,
      'SELF_DELETE_FORBIDDEN',
    );
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await lockAdminGuardAndEnsureSettings(session, actorId);

      const target = await User.findOne({
        _id: targetUserId,
        ...USER_RECORD_FILTER,
      })
        .select('_id role isActive')
        .session(session)
        .lean();

      if (!target) {
        throw new AppError('User not found.', 404, 'NOT_FOUND');
      }

      if (target.role === 'Admin' && target.isActive) {
        const remainingAdmins = await User.countDocuments({
          ...USER_RECORD_FILTER,
          role: 'Admin',
          isActive: true,
          _id: { $ne: target._id },
        }).session(session);

        if (remainingAdmins < 1) {
          throw new AppError(
            'Cannot delete the last active Admin.',
            409,
            'LAST_ADMIN_LOCKOUT',
          );
        }
      }

      const [
        companyRef,
        contactRef,
        leadRef,
        taskRef,
        campaignRef,
        campaignAccountRef,
        managedRepRef,
      ] = await Promise.all([
        Company.exists({
          $or: [{ assignedTo: target._id }, { createdBy: target._id }, { archivedBy: target._id }],
        }).session(session),
        Contact.exists({ createdBy: target._id }).session(session),
        Lead.exists({
          $or: [
            { assignedTo: target._id },
            { createdBy: target._id },
            { 'notes.createdBy': target._id },
          ],
        }).session(session),
        Task.exists({ $or: [{ assignedTo: target._id }, { createdBy: target._id }] }).session(session),
        Campaign.exists({ createdBy: target._id }).session(session),
        CampaignAccount.exists({ addedBy: target._id }).session(session),
        User.exists({ ...USER_RECORD_FILTER, managerId: target._id }).session(session),
      ]);

      if (
        companyRef ||
        contactRef ||
        leadRef ||
        taskRef ||
        campaignRef ||
        campaignAccountRef ||
        managedRepRef
      ) {
        throw new AppError(
          'User owns or is referenced by existing records. Deactivate the account instead of deleting it.',
          409,
          'RESOURCE_IN_USE',
        );
      }

      await User.deleteOne({ _id: target._id, ...USER_RECORD_FILTER }).session(session);
    });
  } finally {
    await session.endSession();
  }

  if (typeof onSessionsRevoked === 'function') {
    onSessionsRevoked({ scope: 'user', userId: String(targetUserId) });
  }

  return { deleted: true };
}

/**
 * Retrieves the singleton system_settings record safely (initializing if absent) alongside
 * immutable baseline intent scoring rules (CL-01).
 */
export async function getSystemSettings() {
  const settingsDoc = await User.findOneAndUpdate(
    SYSTEM_SETTINGS_FILTER,
    {
      $setOnInsert: {
        recordType: 'system_settings',
        settingsKey: 'global',
        'systemSettings.organizationName': DEFAULT_ORGANIZATION_NAME,
        'systemSettings.reminderWindowHours': DEFAULT_REMINDER_WINDOW_HOURS,
        'systemSettings.adminGuardVersion': 0,
      },
    },
    { upsert: true, setDefaultsOnInsert: false, returnDocument: 'after' },
  ).lean();

  return formatSettingsResponse(settingsDoc);
}

/**
 * Updates mutable Admin system settings (organizationName, reminderWindowHours) cleanly.
 */
export async function updateSystemSettings(payload, { actorId }) {
  const setFields = {
    'systemSettings.updatedBy': actorId,
  };
  const setOnInsert = {
    recordType: 'system_settings',
    settingsKey: 'global',
    'systemSettings.adminGuardVersion': 0,
  };

  if (payload.organizationName !== undefined) {
    setFields['systemSettings.organizationName'] = payload.organizationName.trim();
  } else {
    setOnInsert['systemSettings.organizationName'] = DEFAULT_ORGANIZATION_NAME;
  }

  if (payload.reminderWindowHours !== undefined) {
    setFields['systemSettings.reminderWindowHours'] = payload.reminderWindowHours;
  } else {
    setOnInsert['systemSettings.reminderWindowHours'] = DEFAULT_REMINDER_WINDOW_HOURS;
  }

  const updated = await User.findOneAndUpdate(
    SYSTEM_SETTINGS_FILTER,
    {
      $setOnInsert: setOnInsert,
      $set: setFields,
    },
    { upsert: true, setDefaultsOnInsert: false, returnDocument: 'after' },
  ).lean();

  return formatSettingsResponse(updated);
}
