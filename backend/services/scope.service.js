import AppError from '../utils/AppError.js';
import { USER_RECORD_FILTER } from '../models/index.js';

export function isAdmin(user) {
  return user?.role === 'Admin';
}

export function isSalesManager(user) {
  return user?.role === 'Sales Manager';
}

export function isSalesRep(user) {
  return user?.role === 'Sales Representative';
}

export function isMarketingManager(user) {
  return user?.role === 'Marketing Manager';
}

/**
 * Returns active and inactive Sales Representative IDs assigned to a Sales Manager.
 * Always filters explicitly by recordType: 'user' (SAFE-05).
 */
export async function getManagerTeamRepIds(
  UserModel,
  managerId,
  { activeOnly = false, session = null } = {},
) {
  const filter = {
    ...USER_RECORD_FILTER,
    role: 'Sales Representative',
    managerId,
  };
  if (activeOnly) {
    filter.isActive = true;
  }
  const query = UserModel.find(filter).select('_id');
  if (session) {
    query.session(session);
  }
  const reps = await query.lean();
  return reps.map((rep) => rep._id);
}

/**
 * Validates managerId assignment against role and active Sales Manager rules.
 */
export async function validateManagerAssignment(UserModel, { role, managerId, session = null }) {
  if (role !== 'Sales Representative') {
    if (managerId !== null && managerId !== undefined) {
      throw new AppError(
        'managerId is valid only for Sales Representative accounts.',
        400,
        'VALIDATION_ERROR',
        [{ field: 'managerId', message: 'Only Sales Representatives can be assigned a manager.' }],
      );
    }
    return null;
  }

  if (!managerId) {
    return null;
  }

  const query = UserModel.findOne({
    _id: managerId,
    ...USER_RECORD_FILTER,
    role: 'Sales Manager',
    isActive: true,
  }).select('_id role isActive');

  if (session) {
    query.session(session);
  }

  const manager = await query.lean();
  if (!manager) {
    throw new AppError(
      'Assigned manager must be an active Sales Manager.',
      400,
      'INVALID_MANAGER_ASSIGNMENT',
      [{ field: 'managerId', message: 'Selected manager is not an active Sales Manager.' }],
    );
  }

  return manager._id;
}

/**
 * Reusable company read/scope filter foundation for Phase 06+ modules (UNC-RBAC-01, UNC-RBAC-02).
 */
export function buildCompanyReadScope(user, teamRepIds = []) {
  if (isAdmin(user) || isMarketingManager(user)) {
    return {};
  }
  if (isSalesManager(user)) {
    return {
      $or: [{ assignedTo: null }, { assignedTo: { $in: teamRepIds } }],
    };
  }
  if (isSalesRep(user)) {
    return { assignedTo: user._id };
  }
  throw new AppError('Access denied for your current role.', 403, 'FORBIDDEN_ROLE');
}

/**
 * Reusable lead/task scope predicate foundation for Phase 07/12 modules.
 */
export function buildAssignedResourceScope(user, teamRepIds = [], { includeSelfForManager = false } = {}) {
  if (isAdmin(user)) {
    return {};
  }
  if (isSalesManager(user)) {
    const allowedIds = includeSelfForManager ? [user._id, ...teamRepIds] : teamRepIds;
    return { assignedTo: { $in: allowedIds } };
  }
  if (isSalesRep(user)) {
    return { assignedTo: user._id };
  }
  throw new AppError('Access denied for your current role.', 403, 'FORBIDDEN_ROLE');
}

/**
 * Dual-scope reassignment guard foundation (MP006-R02) for Phase 06/07/12 modules.
 */
export function assertCanReassignResource({ actor, sourceOwnerManagerId, destinationRep }) {
  if (!destinationRep || destinationRep.role !== 'Sales Representative' || !destinationRep.isActive) {
    throw new AppError(
      'Destination assignee must be an active Sales Representative.',
      400,
      'INVALID_ASSIGNEE',
    );
  }

  if (isAdmin(actor)) {
    return true;
  }

  if (!isSalesManager(actor)) {
    throw new AppError('You do not have permission to reassign this resource.', 403, 'FORBIDDEN_ROLE');
  }

  const actorId = actor._id.toString();
  if (sourceOwnerManagerId && sourceOwnerManagerId.toString() !== actorId) {
    throw new AppError(
      'You cannot reassign a resource owned by another Sales Manager team.',
      403,
      'CROSS_TEAM_REASSIGN_DENIED',
    );
  }

  if (!destinationRep.managerId || destinationRep.managerId.toString() !== actorId) {
    throw new AppError(
      'Sales Managers may assign resources only to active Sales Representatives in their own team.',
      403,
      'CROSS_TEAM_REASSIGN_DENIED',
    );
  }

  return true;
}
