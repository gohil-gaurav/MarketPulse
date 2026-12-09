import mongoose from 'mongoose';
import { LEAD_STAGES } from '../config/constants.js';
import {
  Activity,
  ACTIVITY_RECORD_FILTER,
  Campaign,
  Company,
  Contact,
  Lead,
  Task,
  User,
  USER_RECORD_FILTER,
} from '../models/index.js';
import AppError from '../utils/AppError.js';
import { emitPersistedNotifications } from '../sockets/notification.emitter.js';
import { evaluateCampaignTarget } from './campaign.service.js';
import {
  persistAndEmitNotification,
  persistNotificationInTx,
  resolveLeadStatusRecipients,
} from './notification.service.js';
import { decimal128ToFixedString, toDecimal128 } from '../utils/decimal.js';
import {
  assertCanReassignResource,
  buildAssignedResourceScope,
  getManagerTeamRepIds,
  isAdmin,
  isMarketingManager,
  isSalesManager,
  isSalesRep,
} from './scope.service.js';

/**
 * Approved 7-stage transition graph (UD-07, DEC-035):
 * - Converted is strictly terminal.
 * - Lost -> Qualified is allowed only for Admin or authorized team Sales Manager.
 */
export const LEAD_STAGE_TRANSITIONS = Object.freeze({
  New: Object.freeze(['Contacted', 'Qualified', 'Lost']),
  Contacted: Object.freeze(['Qualified', 'Proposal', 'Lost']),
  Qualified: Object.freeze(['Proposal', 'Negotiation', 'Lost']),
  Proposal: Object.freeze(['Negotiation', 'Converted', 'Lost']),
  Negotiation: Object.freeze(['Converted', 'Lost']),
  Converted: Object.freeze([]),
  Lost: Object.freeze(['Qualified']),
});

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeUserRef(user) {
  if (!user) return null;
  if (typeof user === 'object' && user._id) {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: typeof user.isActive === 'boolean' ? user.isActive : undefined,
    };
  }
  return { id: user.toString() };
}

function sanitizeCompanyRef(company) {
  if (!company) return null;
  if (typeof company === 'object' && company._id) {
    return {
      id: company._id.toString(),
      name: company.name,
      industry: company.industry,
      status: company.status,
      isArchived: Boolean(company.isArchived),
    };
  }
  return { id: company.toString() };
}

function sanitizeContactRef(contact) {
  if (!contact) return null;
  if (typeof contact === 'object' && contact._id) {
    return {
      id: contact._id.toString(),
      firstName: contact.firstName,
      lastName: contact.lastName,
      fullName: `${contact.firstName || ''} ${contact.lastName || ''}`.trim(),
      email: contact.email,
      phone: contact.phone,
      designation: contact.designation,
      companyId: contact.companyId ? contact.companyId.toString() : null,
    };
  }
  return { id: contact.toString() };
}

export function sanitizeLead(lead) {
  if (!lead) return null;

  const companyId =
    lead.companyId && typeof lead.companyId === 'object' && lead.companyId._id
      ? lead.companyId._id.toString()
      : lead.companyId?.toString() ?? null;

  const contactId =
    lead.contactId && typeof lead.contactId === 'object' && lead.contactId._id
      ? lead.contactId._id.toString()
      : lead.contactId?.toString() ?? null;

  const assignedToId =
    lead.assignedTo && typeof lead.assignedTo === 'object' && lead.assignedTo._id
      ? lead.assignedTo._id.toString()
      : lead.assignedTo?.toString() ?? null;

  const notes = Array.isArray(lead.notes)
    ? lead.notes.map((n) => ({
        id: n._id ? n._id.toString() : null,
        text: n.text,
        createdBy: sanitizeUserRef(n.createdBy),
        createdAt: n.createdAt,
      }))
    : [];

  return {
    id: lead._id.toString(),
    title: lead.title,
    companyId,
    company:
      lead.companyId && typeof lead.companyId === 'object' && lead.companyId._id
        ? sanitizeCompanyRef(lead.companyId)
        : null,
    contactId,
    contact:
      lead.contactId && typeof lead.contactId === 'object' && lead.contactId._id
        ? sanitizeContactRef(lead.contactId)
        : null,
    assignedTo: assignedToId,
    assignedRep:
      lead.assignedTo && typeof lead.assignedTo === 'object' && lead.assignedTo._id
        ? sanitizeUserRef(lead.assignedTo)
        : null,
    status: lead.status,
    estimatedValue: decimal128ToFixedString(lead.estimatedValue),
    campaignId: lead.campaignId ? lead.campaignId.toString() : null,
    sourceActivityId: lead.sourceActivityId ? lead.sourceActivityId.toString() : null,
    notes,
    nextFollowUpAt: lead.nextFollowUpAt || null,
    convertedAt: lead.convertedAt || null,
    closedAt: lead.closedAt || null,
    createdBy: sanitizeUserRef(lead.createdBy),
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
  };
}

async function resolveLeadActorScope(actor) {
  if (isMarketingManager(actor)) {
    throw new AppError(
      'Marketing Managers do not have access to sales leads.',
      403,
      'FORBIDDEN_ROLE',
    );
  }
  const teamRepIds = isSalesManager(actor)
    ? await getManagerTeamRepIds(User, actor._id)
    : [];
  return {
    teamRepIds,
    leadScopeFilter: buildAssignedResourceScope(actor, teamRepIds, { includeSelfForManager: false }),
  };
}

function isCompanyInScope(actor, company, teamRepIds = []) {
  if (isAdmin(actor)) return true;
  const assigneeId = company.assignedTo ? company.assignedTo.toString() : null;
  if (isSalesManager(actor)) {
    if (!assigneeId) return true;
    return teamRepIds.some((id) => id.toString() === assigneeId);
  }
  if (isSalesRep(actor)) {
    return assigneeId === actor._id.toString();
  }
  return false;
}

function isLeadInScope(actor, lead, teamRepIds = []) {
  if (isAdmin(actor)) return true;
  const assigneeId =
    lead.assignedTo && typeof lead.assignedTo === 'object' && lead.assignedTo._id
      ? lead.assignedTo._id.toString()
      : lead.assignedTo?.toString();

  if (isSalesRep(actor)) {
    return assigneeId === actor._id.toString();
  }
  if (isSalesManager(actor)) {
    return teamRepIds.some((id) => id.toString() === assigneeId);
  }
  return false;
}

function populateLeadQuery(query) {
  return query
    .populate('companyId', 'name industry status isArchived')
    .populate('contactId', 'firstName lastName email phone designation companyId')
    .populate('assignedTo', 'name email role isActive managerId')
    .populate('createdBy', 'name email')
    .populate('notes.createdBy', 'name email role');
}

export function validateLeadTransition({ actor, fromStatus, toStatus }) {
  if (fromStatus === toStatus) {
    return { changed: false };
  }

  const allowed = LEAD_STAGE_TRANSITIONS[fromStatus] || [];
  if (!allowed.includes(toStatus)) {
    throw new AppError(
      fromStatus === 'Converted'
        ? 'Converted leads are terminal and cannot be transitioned.'
        : `Transition from "${fromStatus}" to "${toStatus}" is not allowed.`,
      400,
      'INVALID_TRANSITION',
    );
  }

  if (fromStatus === 'Lost' && toStatus === 'Qualified') {
    if (!isAdmin(actor) && !isSalesManager(actor)) {
      throw new AppError(
        'Only Admins or authorized Sales Managers can reopen a Lost lead.',
        403,
        'FORBIDDEN_ROLE',
      );
    }
  }

  return { changed: true };
}

async function resolveValidAssignee({ actor, requestedAssignedTo, teamRepIds }) {
  if (isSalesRep(actor)) {
    if (requestedAssignedTo && requestedAssignedTo !== actor._id.toString()) {
      throw new AppError(
        'Sales Representatives can only assign leads to themselves.',
        403,
        'FORBIDDEN_ROLE',
      );
    }
    if (!actor.isActive) {
      throw new AppError('Inactive Sales Representatives cannot be assigned leads.', 400, 'INVALID_ASSIGNEE');
    }
    return actor._id;
  }

  const targetId = requestedAssignedTo;
  if (!targetId) {
    throw new AppError(
      'An active Sales Representative must be assigned to the lead.',
      400,
      'INVALID_ASSIGNEE',
      [{ field: 'assignedTo', message: 'assignedTo is required for Admins and Sales Managers.' }],
    );
  }

  const rep = await User.findOne({
    _id: targetId,
    ...USER_RECORD_FILTER,
    role: 'Sales Representative',
    isActive: true,
  })
    .select('_id role managerId isActive')
    .lean();

  if (!rep) {
    throw new AppError(
      'Assigned user must be an active Sales Representative.',
      400,
      'INVALID_ASSIGNEE',
    );
  }

  if (isSalesManager(actor)) {
    const inTeam = teamRepIds.some((id) => id.toString() === rep._id.toString());
    if (!inTeam) {
      throw new AppError(
        'Sales Managers may assign leads only to Sales Representatives in their own team.',
        403,
        'CROSS_TEAM_REASSIGN_DENIED',
      );
    }
  }

  return rep._id;
}

async function validateCampaignReference(campaignId) {
  if (!campaignId) return null;
  const campaign = await Campaign.findOne({ _id: campaignId, isArchived: false })
    .select('_id')
    .lean();
  if (!campaign) {
    throw new AppError('Referenced campaign was not found or is archived.', 404, 'CAMPAIGN_NOT_FOUND');
  }
  return campaign._id;
}

function parseFollowUpDate(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError('nextFollowUpAt must be a valid date.', 400, 'VALIDATION_ERROR');
  }
  return parsed;
}

async function buildLeadListFilter({ actor, query }) {
  const { leadScopeFilter } = await resolveLeadActorScope(actor);
  const filter = { ...leadScopeFilter };
  if (query.status) filter.status = query.status;
  if (query.companyId) filter.companyId = query.companyId;
  if (query.campaignId) filter.campaignId = query.campaignId;

  if (query.assignedTo) {
    if (isSalesRep(actor) && query.assignedTo !== actor._id.toString()) {
      return { empty: true, filter };
    }
    filter.$and = [...(filter.$and || []), { assignedTo: query.assignedTo }];
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.title = regex;
  }

  return { empty: false, filter };
}

export async function listLeads({ actor, query }) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const { empty, filter } = await buildLeadListFilter({ actor, query });
  if (empty) {
    return {
      leads: [],
      meta: { page, limit, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    };
  }

  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;
  const sortField = query.sortBy || 'createdAt';
  const sort = { [sortField]: sortDirection, _id: 1 };

  const [leads, total] = await Promise.all([
    populateLeadQuery(Lead.find(filter).sort(sort).skip(skip).limit(limit)).lean(),
    Lead.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    leads: leads.map(sanitizeLead),
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export async function listLeadsKanban({ actor, query }) {
  const perStageLimit = query.perStageLimit || 5;
  const { empty, filter } = await buildLeadListFilter({ actor, query });

  const emptyStages = {};
  for (const stage of LEAD_STAGES) {
    emptyStages[stage] = {
      items: [],
      total: 0,
      totalValue: '0.00',
      page: 1,
      limit: perStageLimit,
      hasMore: false,
    };
  }

  if (empty) {
    return { stages: emptyStages, meta: { total: 0, perStageLimit } };
  }

  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;
  const sortField = query.sortBy || 'createdAt';
  const sort = { [sortField]: sortDirection, _id: 1 };

  const [summaryRows, ...stageDocs] = await Promise.all([
    Lead.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValue: { $sum: '$estimatedValue' },
        },
      },
    ]),
    ...LEAD_STAGES.map((stage) => {
      if (query.status && query.status !== stage) {
        return Promise.resolve([]);
      }
      return populateLeadQuery(
        Lead.find({ ...filter, status: stage }).sort(sort).limit(perStageLimit),
      ).lean();
    }),
  ]);

  const summaryByStage = new Map(summaryRows.map((row) => [row._id, row]));
  const stages = {};
  let grandTotal = 0;

  LEAD_STAGES.forEach((stage, idx) => {
    const summary = summaryByStage.get(stage);
    const total = summary ? Number(summary.count || 0) : 0;
    const totalValue = summary ? decimal128ToFixedString(summary.totalValue) : '0.00';
    const docs = stageDocs[idx] || [];
    grandTotal += total;
    stages[stage] = {
      items: docs.map(sanitizeLead),
      total,
      totalValue,
      page: 1,
      limit: perStageLimit,
      hasMore: docs.length < total,
    };
  });

  return {
    stages,
    meta: { total: grandTotal, perStageLimit },
  };
}

export async function getLeadById({ actor, leadId }) {
  const { teamRepIds } = await resolveLeadActorScope(actor);

  const lead = await populateLeadQuery(Lead.findById(leadId)).lean();
  if (!lead) {
    throw new AppError('Lead not found.', 404, 'LEAD_NOT_FOUND');
  }
  if (!isLeadInScope(actor, lead, teamRepIds)) {
    throw new AppError('You do not have permission to access this lead.', 403, 'FORBIDDEN_SCOPE');
  }

  return {
    lead: sanitizeLead(lead),
  };
}

export async function createLead({ actor, payload }) {
  const { teamRepIds } = await resolveLeadActorScope(actor);

  if (payload.status && payload.status !== 'New') {
    throw new AppError(
      'New leads must start in the "New" stage.',
      400,
      'INVALID_TRANSITION',
    );
  }

  const validCampaignId = await validateCampaignReference(payload.campaignId);
  const nextFollowUpAt = parseFollowUpDate(payload.nextFollowUpAt) ?? null;
  const estimatedValue = toDecimal128(payload.estimatedValue, 'estimatedValue');

  const session = await mongoose.startSession();
  let createdLeadId = null;
  let postCommitNotifs = [];

  try {
    await session.withTransaction(async () => {
      postCommitNotifs = [];
      const company = await Company.findById(payload.companyId)
        .select('_id isArchived assignedTo')
        .session(session)
        .lean();
      if (!company || (company.isArchived && !isAdmin(actor))) {
        throw new AppError('Company not found.', 404, 'COMPANY_NOT_FOUND');
      }
      if (company.isArchived) {
        throw new AppError('Cannot create leads for an archived company.', 409, 'COMPANY_ARCHIVED');
      }
      if (!isCompanyInScope(actor, company, teamRepIds)) {
        throw new AppError(
          'You do not have permission to create leads for this company.',
          403,
          'FORBIDDEN_SCOPE',
        );
      }

      // REL-01: Acquire a write lock on the referenced contact inside the transaction
      // so concurrent contact deletion or company-move transactions serialize properly.
      const contact = await Contact.findOneAndUpdate(
        { _id: payload.contactId },
        { $inc: { __v: 1 } },
        { session, new: true },
      )
        .select('_id companyId')
        .lean();
      if (!contact) {
        throw new AppError('Contact not found.', 404, 'CONTACT_NOT_FOUND');
      }
      if (contact.companyId.toString() !== company._id.toString()) {
        throw new AppError(
          'Selected contact does not belong to the selected company.',
          400,
          'CONTACT_COMPANY_MISMATCH',
        );
      }

      const assignedToId = await resolveValidAssignee({
        actor,
        requestedAssignedTo: payload.assignedTo,
        teamRepIds,
      });

      const initialNotes = payload.note
        ? [{ text: payload.note, createdBy: actor._id, createdAt: new Date() }]
        : [];

      const [created] = await Lead.create(
        [
          {
            title: payload.title,
            companyId: company._id,
            contactId: contact._id,
            assignedTo: assignedToId,
            status: 'New',
            estimatedValue,
            campaignId: validCampaignId,
            notes: initialNotes,
            nextFollowUpAt,
            createdBy: actor._id,
          },
        ],
        { session },
      );

      createdLeadId = created._id;

      if (assignedToId.toString() !== actor._id.toString()) {
        const ts = (created.updatedAt || new Date()).getTime();
        const { doc, created: notifCreated } = await persistNotificationInTx({
          recipientId: assignedToId,
          type: 'LEAD_ASSIGNED',
          title: 'New Lead Assigned',
          message: `Lead "${created.title}" has been assigned to you.`,
          entityType: 'Lead',
          entityId: created._id,
          dedupeKey: `lead_assigned:${created._id}:${assignedToId}:${ts}`,
          session,
        });
        if (notifCreated && doc) {
          postCommitNotifs.push(doc);
        }
      }
    });

    if (postCommitNotifs.length > 0) {
      await emitPersistedNotifications(postCommitNotifs);
    }
  } finally {
    await session.endSession();
  }

  const populated = await populateLeadQuery(Lead.findById(createdLeadId)).lean();

  return {
    lead: sanitizeLead(populated),
  };
}

export async function updateLead({ actor, leadId, payload }) {
  const { teamRepIds } = await resolveLeadActorScope(actor);

  const existing = await Lead.findById(leadId).lean();
  if (!existing) {
    throw new AppError('Lead not found.', 404, 'LEAD_NOT_FOUND');
  }
  if (!isLeadInScope(actor, existing, teamRepIds)) {
    throw new AppError('You do not have permission to update this lead.', 403, 'FORBIDDEN_SCOPE');
  }

  const company = await Company.findById(existing.companyId).select('_id isArchived').lean();
  if (!company) {
    throw new AppError('Associated company not found.', 404, 'COMPANY_NOT_FOUND');
  }
  if (company.isArchived && payload.status && payload.status !== existing.status) {
    throw new AppError(
      'Cannot change lead status for an archived company.',
      409,
      'COMPANY_ARCHIVED',
    );
  }

  const setFields = {};

  if (payload.title !== undefined) {
    setFields.title = payload.title;
  }

  if (payload.estimatedValue !== undefined) {
    setFields.estimatedValue = toDecimal128(payload.estimatedValue, 'estimatedValue');
  }

  if (payload.campaignId !== undefined) {
    setFields.campaignId = await validateCampaignReference(payload.campaignId);
  }

  if (payload.nextFollowUpAt !== undefined) {
    setFields.nextFollowUpAt = parseFollowUpDate(payload.nextFollowUpAt);
  }

  if (payload.status !== undefined) {
    const { changed } = validateLeadTransition({
      actor,
      fromStatus: existing.status,
      toStatus: payload.status,
    });
    if (changed) {
      const now = new Date();
      setFields.status = payload.status;
      if (payload.status === 'Converted') {
        setFields.convertedAt = now;
        setFields.closedAt = now;
      } else if (payload.status === 'Lost') {
        setFields.closedAt = now;
      } else if (existing.status === 'Lost' && payload.status === 'Qualified') {
        setFields.closedAt = null;
      }
    }
  }

  const isContactChanging =
    payload.contactId !== undefined && payload.contactId !== existing.contactId.toString();

  if (!isContactChanging && Object.keys(setFields).length === 0) {
    const populated = await populateLeadQuery(Lead.findById(existing._id)).lean();
    return { lead: sanitizeLead(populated) };
  }

  let updatedLeadDoc = null;

  if (isContactChanging) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const contact = await Contact.findOneAndUpdate(
          { _id: payload.contactId },
          { $inc: { __v: 1 } },
          { session, new: true },
        )
          .select('_id companyId')
          .lean();
        if (!contact) {
          throw new AppError('Contact not found.', 404, 'CONTACT_NOT_FOUND');
        }
        if (contact.companyId.toString() !== existing.companyId.toString()) {
          throw new AppError(
            'Selected contact does not belong to the lead company.',
            400,
            'CONTACT_COMPANY_MISMATCH',
          );
        }

        updatedLeadDoc = await Lead.findOneAndUpdate(
          { _id: existing._id, status: existing.status, assignedTo: existing.assignedTo },
          { $set: { ...setFields, contactId: contact._id } },
          { new: true, runValidators: true, session },
        ).lean();

        if (!updatedLeadDoc) {
          throw new AppError(
            'Lead was modified concurrently by another request. Please refresh and try again.',
            409,
            'CONCURRENT_STATUS_CONFLICT',
          );
        }
      });
    } finally {
      await session.endSession();
    }
  } else {
    // REL-02: Atomic precondition on both status and assignedTo prevents stale writes
    // during concurrent stage transitions or lead reassignment.
    updatedLeadDoc = await Lead.findOneAndUpdate(
      { _id: existing._id, status: existing.status, assignedTo: existing.assignedTo },
      { $set: setFields },
      { new: true, runValidators: true },
    ).lean();

    if (!updatedLeadDoc) {
      throw new AppError(
        'Lead was modified concurrently by another request. Please refresh and try again.',
        409,
        'CONCURRENT_STATUS_CONFLICT',
      );
    }
  }

  if (setFields.status) {
    const statusRecipients = await resolveLeadStatusRecipients({
      assignedTo: updatedLeadDoc.assignedTo,
      actorId: actor._id,
    });
    const ts = (updatedLeadDoc.updatedAt || new Date()).getTime();
    for (const recipientId of statusRecipients) {
      await persistAndEmitNotification({
        recipientId,
        type: 'LEAD_STATUS_CHANGED',
        title: 'Lead Status Updated',
        message: `Lead "${updatedLeadDoc.title}" moved from ${existing.status} to ${updatedLeadDoc.status}.`,
        entityType: 'Lead',
        entityId: updatedLeadDoc._id,
        dedupeKey: `lead_status:${updatedLeadDoc._id}:${updatedLeadDoc.status}:${ts}:${recipientId}`,
      });
    }
  }

  if (updatedLeadDoc.status === 'Converted' && updatedLeadDoc.campaignId) {
    await evaluateCampaignTarget({ campaignId: updatedLeadDoc.campaignId });
  }

  const populated = await populateLeadQuery(Lead.findById(updatedLeadDoc._id)).lean();
  return {
    lead: sanitizeLead(populated),
  };
}

/**
 * AUTH-01 concurrency safeguard:
 * Executes source ownership + destination representative eligibility checks inside a MongoDB transaction.
 */
export async function assignLead({ actor, leadId, assignedTo }) {
  if (isMarketingManager(actor) || isSalesRep(actor)) {
    throw new AppError(
      'You do not have permission to reassign leads.',
      403,
      'FORBIDDEN_ROLE',
    );
  }

  const session = await mongoose.startSession();
  let updatedLeadId = null;
  let postCommitNotifs = [];

  try {
    await session.withTransaction(async () => {
      postCommitNotifs = [];
      const lead = await Lead.findById(leadId).session(session);
      if (!lead) {
        throw new AppError('Lead not found.', 404, 'LEAD_NOT_FOUND');
      }

      const currentAssignee = await User.findOne({
        _id: lead.assignedTo,
        ...USER_RECORD_FILTER,
      })
        .select('_id managerId')
        .session(session)
        .lean();

      const destinationRep = await User.findOne({
        _id: assignedTo,
        ...USER_RECORD_FILTER,
      })
        .select('_id role managerId isActive')
        .session(session)
        .lean();

      assertCanReassignResource({
        actor,
        sourceOwnerManagerId: currentAssignee?.managerId ?? null,
        destinationRep,
      });

      const assigneeChanged = lead.assignedTo?.toString() !== destinationRep._id.toString();
      lead.assignedTo = destinationRep._id;
      await lead.save({ session });
      updatedLeadId = lead._id;

      if (assigneeChanged && destinationRep._id.toString() !== actor._id.toString()) {
        const ts = (lead.updatedAt || new Date()).getTime();
        const { doc, created } = await persistNotificationInTx({
          recipientId: destinationRep._id,
          type: 'LEAD_ASSIGNED',
          title: 'Lead Assigned to You',
          message: `Lead "${lead.title}" has been assigned to you.`,
          entityType: 'Lead',
          entityId: lead._id,
          dedupeKey: `lead_assigned:${lead._id}:${destinationRep._id}:${ts}`,
          session,
        });
        if (created && doc) {
          postCommitNotifs.push(doc);
        }
      }
    });

    if (postCommitNotifs.length > 0) {
      await emitPersistedNotifications(postCommitNotifs);
    }
  } finally {
    await session.endSession();
  }

  const populated = await populateLeadQuery(Lead.findById(updatedLeadId)).lean();
  return {
    lead: sanitizeLead(populated),
  };
}

export async function addLeadNote({ actor, leadId, text }) {
  const { teamRepIds } = await resolveLeadActorScope(actor);

  const existing = await Lead.findById(leadId).select('_id assignedTo').lean();
  if (!existing) {
    throw new AppError('Lead not found.', 404, 'LEAD_NOT_FOUND');
  }
  if (!isLeadInScope(actor, existing, teamRepIds)) {
    throw new AppError(
      'You do not have permission to add notes to this lead.',
      403,
      'FORBIDDEN_SCOPE',
    );
  }

  const updated = await populateLeadQuery(
    Lead.findByIdAndUpdate(
      existing._id,
      {
        $push: {
          notes: {
            text,
            createdBy: actor._id,
            createdAt: new Date(),
          },
        },
      },
      { new: true, runValidators: true },
    ),
  ).lean();

  return {
    lead: sanitizeLead(updated),
  };
}

export async function deleteLead({ actor, leadId }) {
  if (isMarketingManager(actor) || isSalesRep(actor)) {
    throw new AppError(
      'You do not have permission to delete leads.',
      403,
      'FORBIDDEN_ROLE',
    );
  }

  const { teamRepIds } = await resolveLeadActorScope(actor);

  const lead = await Lead.findById(leadId).lean();
  if (!lead) {
    throw new AppError('Lead not found.', 404, 'LEAD_NOT_FOUND');
  }
  if (!isLeadInScope(actor, lead, teamRepIds)) {
    throw new AppError(
      'You do not have permission to delete this lead.',
      403,
      'FORBIDDEN_SCOPE',
    );
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const lockedLead = await Lead.findOneAndUpdate(
        { _id: lead._id },
        { $inc: { __v: 1 } },
        { returnDocument: 'after', session },
      ).lean();

      if (!lockedLead) {
        throw new AppError('Lead not found.', 404, 'LEAD_NOT_FOUND');
      }
      if (!isLeadInScope(actor, lockedLead, teamRepIds)) {
        throw new AppError(
          'You do not have permission to delete this lead.',
          403,
          'FORBIDDEN_SCOPE',
        );
      }
      if (lockedLead.status === 'Converted') {
        throw new AppError(
          'Converted leads cannot be deleted to preserve conversion history.',
          409,
          'RESOURCE_IN_USE',
        );
      }

      const referencedByTask = await Task.exists({ leadId: lockedLead._id }).session(session);
      if (referencedByTask) {
        throw new AppError(
          'Lead is referenced by one or more tasks and cannot be deleted.',
          409,
          'RESOURCE_IN_USE',
        );
      }

      await Lead.deleteOne({ _id: lockedLead._id }, { session });
    });
  } finally {
    await session.endSession();
  }
  return { deleted: true };
}

/**
 * CL-04 / MP007-R01:
 * Converts a Contact Form Submission activity into a Lead inside a MongoDB transaction
 * backed by the partial unique index on Leads.sourceActivityId.
 */
export async function convertEnquiryToLead({ actor, activityId, payload }) {
  const { teamRepIds } = await resolveLeadActorScope(actor);

  const estimatedValue = toDecimal128(payload.estimatedValue ?? '0.00', 'estimatedValue');

  const session = await mongoose.startSession();
  let createdLeadId = null;
  let postCommitNotifs = [];

  try {
    await session.withTransaction(async () => {
      postCommitNotifs = [];
      const activity = await Activity.findOne({
        _id: activityId,
        ...ACTIVITY_RECORD_FILTER,
      }).session(session);
      if (!activity) {
        throw new AppError('Activity not found.', 404, 'ACTIVITY_NOT_FOUND');
      }

      if (activity.eventType !== 'Contact Form Submission') {
        throw new AppError(
          'Only Contact Form Submission activities can be converted into leads.',
          400,
          'INVALID_ENQUIRY_ACTIVITY',
        );
      }

      if (!activity.companyId) {
        throw new AppError(
          'Activity is not linked to a company yet. Link the visitor to a company before converting.',
          400,
          'UNLINKED_ACTIVITY',
        );
      }

      const company = await Company.findById(activity.companyId)
        .select('_id name isArchived assignedTo')
        .session(session)
        .lean();
      if (!company || (company.isArchived && !isAdmin(actor))) {
        throw new AppError('Company not found.', 404, 'COMPANY_NOT_FOUND');
      }
      if (company.isArchived) {
        throw new AppError('Cannot convert enquiry for an archived company.', 409, 'COMPANY_ARCHIVED');
      }
      if (!isCompanyInScope(actor, company, teamRepIds)) {
        throw new AppError(
          'You do not have permission to convert enquiries for this company.',
          403,
          'FORBIDDEN_SCOPE',
        );
      }

      const existingLead = await Lead.findOne({ sourceActivityId: activity._id })
        .select('_id assignedTo')
        .session(session)
        .lean();

      if (existingLead || activity.metadata?.convertedLeadId) {
        const refLeadId = existingLead?._id || activity.metadata?.convertedLeadId;
        const canSeeExisting = existingLead ? isLeadInScope(actor, existingLead, teamRepIds) : false;
        throw new AppError(
          'This enquiry has already been converted into a lead.',
          409,
          'ENQUIRY_ALREADY_CONVERTED',
          canSeeExisting && refLeadId ? [{ existingLeadId: refLeadId.toString() }] : [],
        );
      }

      const contact = await Contact.findOneAndUpdate(
        { _id: payload.contactId },
        { $inc: { __v: 1 } },
        { session, new: true },
      )
        .select('_id companyId')
        .lean();
      if (!contact) {
        throw new AppError('Contact not found.', 404, 'CONTACT_NOT_FOUND');
      }
      if (contact.companyId.toString() !== company._id.toString()) {
        throw new AppError(
          'Selected contact does not belong to the enquiry company.',
          400,
          'CONTACT_COMPANY_MISMATCH',
        );
      }

      const assignedToId = await resolveValidAssignee({
        actor,
        requestedAssignedTo: payload.assignedTo,
        teamRepIds,
      });

      let validCampaignId = null;
      if (activity.campaignId) {
        const campaign = await Campaign.findOne({ _id: activity.campaignId, isArchived: false })
          .select('_id')
          .session(session)
          .lean();
        if (campaign) {
          validCampaignId = campaign._id;
        }
      }

      const enquiryName = activity.metadata?.enquiryName || company.name;
      const defaultTitle = `Website Enquiry — ${enquiryName}`.slice(0, 150);
      const leadTitle = payload.title || defaultTitle;

      const noteText =
        payload.note ||
        (activity.metadata?.enquiryMessage
          ? `Converted from website enquiry (${activity.metadata?.enquiryEmail || 'email N/A'}): ${activity.metadata.enquiryMessage}`
          : '');

      const initialNotes = noteText
        ? [{ text: noteText.slice(0, 2000), createdBy: actor._id, createdAt: new Date() }]
        : [];

      let created;
      try {
        [created] = await Lead.create(
          [
            {
              title: leadTitle,
              companyId: company._id,
              contactId: contact._id,
              assignedTo: assignedToId,
              status: 'New',
              estimatedValue,
              campaignId: validCampaignId,
              sourceActivityId: activity._id,
              notes: initialNotes,
              nextFollowUpAt: null,
              createdBy: actor._id,
            },
          ],
          { session },
        );
      } catch (err) {
        if (err?.code === 11000) {
          throw new AppError(
            'This enquiry has already been converted into a lead.',
            409,
            'ENQUIRY_ALREADY_CONVERTED',
          );
        }
        throw err;
      }

      const activityUpdate = await Activity.updateOne(
        { _id: activity._id, 'metadata.convertedLeadId': null },
        { $set: { 'metadata.convertedLeadId': created._id } },
        { session },
      );

      if (activityUpdate.modifiedCount === 0) {
        throw new AppError(
          'This enquiry has already been converted into a lead.',
          409,
          'ENQUIRY_ALREADY_CONVERTED',
        );
      }

      createdLeadId = created._id;

      if (assignedToId.toString() !== actor._id.toString()) {
        const ts = (created.updatedAt || new Date()).getTime();
        const { doc, created: notifCreated } = await persistNotificationInTx({
          recipientId: assignedToId,
          type: 'LEAD_ASSIGNED',
          title: 'New Lead Assigned',
          message: `Lead "${created.title}" has been assigned to you.`,
          entityType: 'Lead',
          entityId: created._id,
          dedupeKey: `lead_assigned:${created._id}:${assignedToId}:${ts}`,
          session,
        });
        if (notifCreated && doc) {
          postCommitNotifs.push(doc);
        }
      }
    });

    if (postCommitNotifs.length > 0) {
      await emitPersistedNotifications(postCommitNotifs);
    }
  } finally {
    await session.endSession();
  }

  const populated = await populateLeadQuery(Lead.findById(createdLeadId)).lean();
  return {
    lead: sanitizeLead(populated),
  };
}
