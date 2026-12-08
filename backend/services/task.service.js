import mongoose from 'mongoose';
import {
  Company,
  Lead,
  Task,
  User,
  USER_RECORD_FILTER,
} from '../models/index.js';
import AppError from '../utils/AppError.js';
import {
  buildAssignedResourceScope,
  getManagerTeamRepIds,
  isAdmin,
  isSalesManager,
  isSalesRep,
} from './scope.service.js';

const ELIGIBLE_TASK_ASSIGNEE_ROLES = Object.freeze([
  'Admin',
  'Sales Manager',
  'Sales Representative',
]);

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeUserRef(userRef) {
  if (!userRef) return null;
  if (typeof userRef === 'object' && userRef._id) {
    return {
      id: userRef._id.toString(),
      name: userRef.name,
      email: userRef.email,
      role: userRef.role,
    };
  }
  return userRef.toString();
}

function serializeCompanyRef(companyRef) {
  if (!companyRef) return null;
  if (typeof companyRef === 'object' && companyRef._id) {
    return {
      id: companyRef._id.toString(),
      name: companyRef.name,
      industry: companyRef.industry,
      status: companyRef.status,
      isArchived: Boolean(companyRef.isArchived),
    };
  }
  return companyRef.toString();
}

function serializeLeadRef(leadRef) {
  if (!leadRef) return null;
  if (typeof leadRef === 'object' && leadRef._id) {
    return {
      id: leadRef._id.toString(),
      title: leadRef.title,
      status: leadRef.status,
      companyId: leadRef.companyId ? leadRef.companyId.toString() : null,
    };
  }
  return leadRef.toString();
}

export function serializeTask(doc, now = new Date()) {
  if (!doc) return null;
  const dueDate = doc.dueDate ? new Date(doc.dueDate) : null;
  const isOverdue = Boolean(dueDate && doc.status !== 'Completed' && dueDate.getTime() < now.getTime());

  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description || '',
    assignedTo: serializeUserRef(doc.assignedTo),
    companyId: serializeCompanyRef(doc.companyId),
    leadId: serializeLeadRef(doc.leadId),
    dueDate: doc.dueDate,
    status: doc.status,
    effectiveStatus: isOverdue ? 'Overdue' : doc.status,
    isOverdue,
    completedAt: doc.completedAt || null,
    createdBy: serializeUserRef(doc.createdBy),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function resolveActorTaskScope(actor, session = null) {
  if (isAdmin(actor)) {
    return {
      teamRepIds: [],
      scopeFilter: {},
      allowedAssigneeIds: null, // any eligible active user
    };
  }
  if (isSalesManager(actor)) {
    const teamRepIds = await getManagerTeamRepIds(User, actor._id, { session });
    const allowedIds = [actor._id, ...teamRepIds];
    return {
      teamRepIds,
      scopeFilter: buildAssignedResourceScope(actor, teamRepIds, { includeSelfForManager: true }),
      allowedAssigneeIds: allowedIds.map((id) => id.toString()),
    };
  }
  if (isSalesRep(actor)) {
    return {
      teamRepIds: [],
      scopeFilter: buildAssignedResourceScope(actor),
      allowedAssigneeIds: [actor._id.toString()],
    };
  }
  throw new AppError('Access denied for your current role.', 403, 'FORBIDDEN_ROLE');
}

function assertCanAccessTask(actor, task, teamRepIds = []) {
  if (isAdmin(actor)) return;

  const taskAssigneeId =
    task.assignedTo && typeof task.assignedTo === 'object' && task.assignedTo._id
      ? task.assignedTo._id.toString()
      : task.assignedTo?.toString();

  if (isSalesRep(actor)) {
    if (taskAssigneeId !== actor._id.toString()) {
      throw new AppError('You are not authorized to access this task.', 403, 'FORBIDDEN_TASK_ACCESS');
    }
    return;
  }

  if (isSalesManager(actor)) {
    const allowed = new Set([actor._id.toString(), ...teamRepIds.map((id) => id.toString())]);
    if (!allowed.has(taskAssigneeId)) {
      throw new AppError(
        'Sales Managers may only access tasks assigned to themselves or their team.',
        403,
        'FORBIDDEN_TASK_ACCESS',
      );
    }
    return;
  }

  throw new AppError('Access denied for your current role.', 403, 'FORBIDDEN_ROLE');
}

async function validateAssigneeInTransaction({ actor, assigneeId, teamRepIds, session }) {
  // TASK-01: Write-lock assignee inside TX so concurrent user deletion serializes cleanly.
  const assignee = await User.findOneAndUpdate(
    {
      _id: assigneeId,
      ...USER_RECORD_FILTER,
    },
    { $inc: { __v: 1 } },
    { returnDocument: 'after', session },
  )
    .select('_id name email role managerId isActive')
    .lean();

  if (!assignee || !assignee.isActive) {
    throw new AppError(
      'Task assignee must be an active user.',
      400,
      'INVALID_TASK_ASSIGNEE',
      [{ field: 'assignedTo', message: 'Selected assignee does not exist or is inactive.' }],
    );
  }

  if (!ELIGIBLE_TASK_ASSIGNEE_ROLES.includes(assignee.role)) {
    throw new AppError(
      'Selected user role is not eligible for task assignment.',
      400,
      'INELIGIBLE_TASK_ASSIGNEE',
      [{ field: 'assignedTo', message: 'Marketing Managers cannot be assigned sales tasks.' }],
    );
  }

  if (isSalesRep(actor)) {
    if (assignee._id.toString() !== actor._id.toString()) {
      throw new AppError(
        'Sales Representatives may only assign tasks to themselves.',
        403,
        'FORBIDDEN_TASK_ASSIGNMENT',
      );
    }
  } else if (isSalesManager(actor)) {
    const allowedIds = new Set([actor._id.toString(), ...teamRepIds.map((id) => id.toString())]);
    const isOwnTeamRep =
      assignee.role === 'Sales Representative' &&
      assignee.managerId?.toString() === actor._id.toString();

    if (assignee._id.toString() !== actor._id.toString() && !isOwnTeamRep && !allowedIds.has(assignee._id.toString())) {
      throw new AppError(
        'Sales Managers may only assign tasks to themselves or their own Sales Representatives.',
        403,
        'FORBIDDEN_TASK_ASSIGNMENT',
      );
    }
  }

  return assignee;
}

async function validateAssociationsInTransaction({
  actor,
  companyId,
  leadId,
  teamRepIds,
  session,
}) {
  if (!companyId && !leadId) {
    throw new AppError(
      'Task must be associated with at least a companyId or leadId.',
      400,
      'VALIDATION_ERROR',
      [{ field: 'companyId', message: 'At least one of companyId or leadId is required.' }],
    );
  }

  let leadDoc = null;
  if (leadId) {
    // TASK-01: Write-lock Lead inside TX so concurrent lead deletion serializes cleanly.
    leadDoc = await Lead.findOneAndUpdate(
      { _id: leadId },
      { $inc: { __v: 1 } },
      { returnDocument: 'after', session },
    )
      .select('_id title companyId assignedTo status')
      .lean();
    if (!leadDoc) {
      throw new AppError('Associated lead not found.', 404, 'LEAD_NOT_FOUND');
    }

    if (isSalesRep(actor) && leadDoc.assignedTo?.toString() !== actor._id.toString()) {
      throw new AppError(
        'Sales Representatives may only link tasks to their own assigned leads.',
        403,
        'FORBIDDEN_LEAD_SCOPE',
      );
    }
    if (isSalesManager(actor)) {
      const allowed = new Set([actor._id.toString(), ...teamRepIds.map((id) => id.toString())]);
      if (!allowed.has(leadDoc.assignedTo?.toString())) {
        throw new AppError(
          'Sales Managers may only link tasks to leads within their team scope.',
          403,
          'FORBIDDEN_LEAD_SCOPE',
        );
      }
    }
  }

  const effectiveCompanyId = companyId || leadDoc?.companyId || null;

  if (companyId && leadDoc && leadDoc.companyId?.toString() !== companyId.toString()) {
    throw new AppError(
      'Selected lead does not belong to the selected company.',
      400,
      'LEAD_COMPANY_MISMATCH',
      [{ field: 'leadId', message: 'Lead belongs to a different company.' }],
    );
  }

  if (effectiveCompanyId) {
    // TASK-01: Write-lock active Company inside TX so concurrent archival serializes cleanly.
    const companyDoc = await Company.findOneAndUpdate(
      { _id: effectiveCompanyId, isArchived: false },
      { $inc: { __v: 1 } },
      { returnDocument: 'after', session },
    )
      .select('_id name assignedTo isArchived')
      .lean();
    if (!companyDoc || companyDoc.isArchived) {
      throw new AppError(
        'Associated company not found or is archived.',
        404,
        'COMPANY_NOT_FOUND',
      );
    }

    // Only enforce company ownership when no leadId was given (or when companyId was explicitly specified)
    if (companyId && !leadId) {
      if (isSalesRep(actor) && companyDoc.assignedTo?.toString() !== actor._id.toString()) {
        throw new AppError(
          'Sales Representatives may only link tasks to their assigned companies.',
          403,
          'FORBIDDEN_COMPANY_SCOPE',
        );
      }
      if (isSalesManager(actor)) {
        const teamSet = new Set(teamRepIds.map((id) => id.toString()));
        const compOwner = companyDoc.assignedTo ? companyDoc.assignedTo.toString() : null;
        if (compOwner !== null && !teamSet.has(compOwner)) {
          throw new AppError(
            'Sales Managers may only link tasks to unassigned or team-assigned companies.',
            403,
            'FORBIDDEN_COMPANY_SCOPE',
          );
        }
      }
    }
  }

  return {
    resolvedCompanyId: effectiveCompanyId,
    resolvedLeadId: leadDoc ? leadDoc._id : null,
  };
}

function buildSortSpec(sortParam) {
  switch (sortParam) {
    case '-dueDate':
      return { dueDate: -1, _id: 1 };
    case 'createdAt':
      return { createdAt: 1, _id: 1 };
    case '-createdAt':
      return { createdAt: -1, _id: 1 };
    case 'title':
      return { title: 1, _id: 1 };
    case '-title':
      return { title: -1, _id: 1 };
    case 'status':
      return { status: 1, dueDate: 1, _id: 1 };
    case '-status':
      return { status: -1, dueDate: 1, _id: 1 };
    case 'dueDate':
    default:
      return { dueDate: 1, _id: 1 };
  }
}

export async function listTasks({ actor, query = {} }) {
  const { scopeFilter, allowedAssigneeIds } = await resolveActorTaskScope(actor);
  const now = new Date();

  const baseFilter = { ...scopeFilter };
  if (query.assignedTo) {
    if (allowedAssigneeIds && !allowedAssigneeIds.includes(query.assignedTo)) {
      throw new AppError(
        'You are not authorized to filter tasks for that user.',
        403,
        'FORBIDDEN_TASK_FILTER',
      );
    }
    baseFilter.assignedTo = query.assignedTo;
  }
  if (query.companyId) {
    baseFilter.companyId = query.companyId;
  }
  if (query.leadId) {
    baseFilter.leadId = query.leadId;
  }
  if (query.dueFrom || query.dueTo) {
    baseFilter.dueDate = {};
    if (query.dueFrom) baseFilter.dueDate.$gte = new Date(query.dueFrom);
    if (query.dueTo) baseFilter.dueDate.$lte = new Date(query.dueTo);
  }
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    baseFilter.$or = [{ title: rx }, { description: rx }];
  }

  const listFilter = { ...baseFilter };
  if (query.status === 'Overdue') {
    listFilter.status = { $ne: 'Completed' };
    listFilter.dueDate = {
      ...(listFilter.dueDate || {}),
      $lt: now,
    };
  } else if (query.status) {
    listFilter.status = query.status;
  }

  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 50);
  const skip = (page - 1) * limit;
  const sortSpec = buildSortSpec(query.sort);

  // Summary counts reflect the full authorized dataset (independent of pagination/status filter)
  const [docs, total, totalAll, pendingCount, inProgressCount, completedCount, overdueCount] =
    await Promise.all([
      Task.find(listFilter)
        .populate('assignedTo', 'name email role')
        .populate('companyId', 'name industry status isArchived')
        .populate('leadId', 'title status companyId')
        .populate('createdBy', 'name email role')
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .lean(),
      Task.countDocuments(listFilter),
      Task.countDocuments(scopeFilter),
      Task.countDocuments({ ...scopeFilter, status: 'Pending' }),
      Task.countDocuments({ ...scopeFilter, status: 'In Progress' }),
      Task.countDocuments({ ...scopeFilter, status: 'Completed' }),
      Task.countDocuments({ ...scopeFilter, status: { $ne: 'Completed' }, dueDate: { $lt: now } }),
    ]);

  return {
    tasks: docs.map((doc) => serializeTask(doc, now)),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
      summary: {
        total: totalAll,
        pending: pendingCount,
        inProgress: inProgressCount,
        completed: completedCount,
        overdue: overdueCount,
      },
    },
  };
}

export async function createTask({ actor, payload }) {
  if (!isAdmin(actor) && !isSalesManager(actor) && !isSalesRep(actor)) {
    throw new AppError('Access denied for your current role.', 403, 'FORBIDDEN_ROLE');
  }
  const targetAssigneeId = payload.assignedTo || actor._id.toString();

  const session = await mongoose.startSession();
  let createdId = null;

  try {
    await session.withTransaction(async () => {
      const { teamRepIds } = await resolveActorTaskScope(actor, session);
      const assignee = await validateAssigneeInTransaction({
        actor,
        assigneeId: targetAssigneeId,
        teamRepIds,
        session,
      });

      const { resolvedCompanyId, resolvedLeadId } = await validateAssociationsInTransaction({
        actor,
        companyId: payload.companyId || null,
        leadId: payload.leadId || null,
        teamRepIds,
        session,
      });

      const status = payload.status || 'Pending';
      const [created] = await Task.create(
        [
          {
            title: payload.title,
            description: payload.description || '',
            assignedTo: assignee._id,
            companyId: resolvedCompanyId,
            leadId: resolvedLeadId,
            dueDate: new Date(payload.dueDate),
            status,
            completedAt: status === 'Completed' ? new Date() : null,
            createdBy: actor._id,
          },
        ],
        { session },
      );

      createdId = created._id;
    });
  } finally {
    await session.endSession();
  }

  const populated = await Task.findById(createdId)
    .populate('assignedTo', 'name email role')
    .populate('companyId', 'name industry status isArchived')
    .populate('leadId', 'title status companyId')
    .populate('createdBy', 'name email role')
    .lean();

  return serializeTask(populated);
}

export async function getTaskById({ actor, taskId }) {
  const { teamRepIds } = await resolveActorTaskScope(actor);
  const doc = await Task.findById(taskId)
    .populate('assignedTo', 'name email role')
    .populate('companyId', 'name industry status isArchived')
    .populate('leadId', 'title status companyId')
    .populate('createdBy', 'name email role')
    .lean();

  if (!doc) {
    throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
  }

  assertCanAccessTask(actor, doc, teamRepIds);
  return serializeTask(doc);
}

export async function updateTask({ actor, taskId, payload }) {
  if (!isAdmin(actor) && !isSalesManager(actor) && !isSalesRep(actor)) {
    throw new AppError('Access denied for your current role.', 403, 'FORBIDDEN_ROLE');
  }
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const { teamRepIds } = await resolveActorTaskScope(actor, session);
      const existing = await Task.findById(taskId).session(session).lean();
      if (!existing) {
        throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
      }

      assertCanAccessTask(actor, existing, teamRepIds);

      const updates = {};

      if (payload.title !== undefined) updates.title = payload.title;
      if (payload.description !== undefined) updates.description = payload.description;
      if (payload.dueDate !== undefined) updates.dueDate = new Date(payload.dueDate);

      if (payload.assignedTo !== undefined && payload.assignedTo !== existing.assignedTo.toString()) {
        const assignee = await validateAssigneeInTransaction({
          actor,
          assigneeId: payload.assignedTo,
          teamRepIds,
          session,
        });
        updates.assignedTo = assignee._id;
      }

      if (payload.companyId !== undefined || payload.leadId !== undefined) {
        const nextCompanyId =
          payload.companyId !== undefined ? payload.companyId : existing.companyId?.toString() || null;
        const nextLeadId =
          payload.leadId !== undefined ? payload.leadId : existing.leadId?.toString() || null;

        const { resolvedCompanyId, resolvedLeadId } = await validateAssociationsInTransaction({
          actor,
          companyId: nextCompanyId,
          leadId: nextLeadId,
          teamRepIds,
          session,
        });
        updates.companyId = resolvedCompanyId;
        updates.leadId = resolvedLeadId;
      }

      if (payload.status !== undefined) {
        updates.status = payload.status;
        if (payload.status === 'Completed' && existing.status !== 'Completed') {
          updates.completedAt = new Date();
        } else if (payload.status !== 'Completed' && existing.status === 'Completed') {
          updates.completedAt = null;
        }
      }

      const updated = await Task.findOneAndUpdate(
        { _id: existing._id, assignedTo: existing.assignedTo },
        { $set: updates },
        { returnDocument: 'after', session },
      ).lean();

      if (!updated) {
        throw new AppError(
          'Task was modified concurrently by another request. Please refresh and try again.',
          409,
          'CONCURRENT_TASK_CONFLICT',
        );
      }
    });
  } finally {
    await session.endSession();
  }

  const populated = await Task.findById(taskId)
    .populate('assignedTo', 'name email role')
    .populate('companyId', 'name industry status isArchived')
    .populate('leadId', 'title status companyId')
    .populate('createdBy', 'name email role')
    .lean();

  return serializeTask(populated);
}

export async function deleteTask({ actor, taskId }) {
  if (isSalesRep(actor)) {
    throw new AppError(
      'Sales Representatives are not permitted to delete tasks.',
      403,
      'FORBIDDEN_ROLE',
    );
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const { teamRepIds } = await resolveActorTaskScope(actor, session);
      const existingDel = await Task.findById(taskId).session(session).lean();
      if (!existingDel) {
        throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
      }

      assertCanAccessTask(actor, existingDel, teamRepIds);

      await Task.deleteOne({ _id: existingDel._id }, { session });
    });
  } finally {
    await session.endSession();
  }

  return { deleted: true, id: taskId };
}
