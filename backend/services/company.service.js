import mongoose from 'mongoose';
import { Activity, ACTIVITY_RECORD_FILTER, Company, User, USER_RECORD_FILTER } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { decimal128ToFixedString, toDecimal128 } from '../utils/decimal.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { escapeRegex } from '../utils/sanitize.js';
import {
  assertCanReassignResource,
  buildCompanyReadScope,
  getManagerTeamRepIds,
  isAdmin,
  isMarketingManager,
  isSalesManager,
  isSalesRep,
} from './scope.service.js';

function formatAssignedUser(assignedTo) {
  if (!assignedTo) return null;
  if (typeof assignedTo === 'object' && assignedTo._id) {
    return {
      _id: assignedTo._id,
      name: assignedTo.name,
      email: assignedTo.email,
      role: assignedTo.role,
      isActive: assignedTo.isActive,
    };
  }
  return assignedTo;
}

export function sanitizeCompany(company, { marketingOnly = false } = {}) {
  if (!company) return null;
  const base = {
    _id: company._id,
    name: company.name,
    website: company.website ?? '',
    industry: company.industry,
    location: company.location,
    employeeCount: company.employeeCount,
    annualRevenue: decimal128ToFixedString(company.annualRevenue),
    size: company.size,
    status: company.status,
    intentScore: company.intentScore ?? 0,
    intentLevel: company.intentLevel ?? 'Low Intent',
    createdAt: company.createdAt,
    updatedAt: company.updatedAt,
  };

  if (marketingOnly) {
    return base;
  }

  return {
    ...base,
    intentBreakdown: company.intentBreakdown ?? {
      homepageVisits: 0,
      productVisits: 0,
      pricingVisits: 0,
      brochureDownloads: 0,
      contactSubmissions: 0,
      repeatedVisits: 0,
      rawPoints: 0,
      cappedPoints: 0,
      lastCalculatedAt: null,
    },
    isDemoCompany: Boolean(company.isDemoCompany),
    ...(company.demoPublicKey ? { demoPublicKey: company.demoPublicKey } : {}),
    assignedTo: formatAssignedUser(company.assignedTo),
    createdBy: company.createdBy?._id ? { _id: company.createdBy._id, name: company.createdBy.name, email: company.createdBy.email } : company.createdBy ?? null,
    isArchived: Boolean(company.isArchived),
    archivedAt: company.archivedAt ?? null,
    archivedBy: company.archivedBy?._id ? { _id: company.archivedBy._id, name: company.archivedBy.name, email: company.archivedBy.email } : company.archivedBy ?? null,
  };
}

async function assertCompanyInScope({ actor, company }) {
  if (!company) {
    throw new AppError('Company not found.', 404, 'COMPANY_NOT_FOUND');
  }

  if (company.isArchived && !isAdmin(actor)) {
    throw new AppError('Company not found.', 404, 'COMPANY_NOT_FOUND');
  }

  if (isAdmin(actor)) {
    return;
  }

  if (isMarketingManager(actor)) {
    throw new AppError('Marketing Managers do not have access to private company CRM details.', 403, 'FORBIDDEN_ROLE');
  }

  const assignedId = company.assignedTo?._id
    ? company.assignedTo._id.toString()
    : company.assignedTo?.toString() ?? null;

  if (isSalesRep(actor)) {
    if (!assignedId || assignedId !== actor._id.toString()) {
      throw new AppError('You do not have permission to access this company.', 403, 'FORBIDDEN_SCOPE');
    }
    return;
  }

  if (isSalesManager(actor)) {
    if (!assignedId) {
      return;
    }
    const teamRepIds = await getManagerTeamRepIds(User, actor._id);
    const inTeam = teamRepIds.some((id) => id.toString() === assignedId);
    if (!inTeam) {
      throw new AppError('You do not have permission to access a company assigned outside your team.', 403, 'FORBIDDEN_SCOPE');
    }
    return;
  }

  throw new AppError('Access denied for your current role.', 403, 'FORBIDDEN_ROLE');
}

export async function listCompanies({ actor, query }) {
  if (query.includeArchived === true && !isAdmin(actor)) {
    throw new AppError('Only Admins can view archived companies.', 403, 'FORBIDDEN_ROLE');
  }

  let teamRepIds = [];
  if (isSalesManager(actor)) {
    teamRepIds = await getManagerTeamRepIds(User, actor._id);
  }

  const scopeFilter = buildCompanyReadScope(actor, teamRepIds);
  const filter = { ...scopeFilter };

  if (!(isAdmin(actor) && query.includeArchived === true)) {
    filter.isArchived = false;
  }

  if (query.search) {
    filter.name = { $regex: escapeRegex(query.search), $options: 'i' };
  }
  if (query.industry) {
    filter.industry = { $regex: `^${escapeRegex(query.industry)}$`, $options: 'i' };
  }
  if (query.location) {
    filter.location = { $regex: `^${escapeRegex(query.location)}$`, $options: 'i' };
  }
  if (query.size) {
    filter.size = query.size;
  }
  if (query.status) {
    filter.status = query.status;
  }

  const { page, limit, skip } = parsePagination({
    page: query.page,
    limit: query.limit,
    maxLimit: 50,
  });

  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;
  const sort = { [query.sortBy]: sortDirection, _id: 1 };
  const marketingOnly = isMarketingManager(actor);

  const findQuery = Company.find(filter).sort(sort).skip(skip).limit(limit);
  if (marketingOnly) {
    findQuery.select(
      '_id name website industry location employeeCount annualRevenue size status intentScore intentLevel createdAt updatedAt',
    );
  } else {
    findQuery.populate('assignedTo', 'name email role isActive');
  }

  const [companies, total] = await Promise.all([findQuery.lean(), Company.countDocuments(filter)]);

  return {
    companies: companies.map((company) => sanitizeCompany(company, { marketingOnly })),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function createCompany({ actor, payload }) {
  let validatedAssigneeId = null;

  if (payload.assignedTo) {
    const assignee = await User.findOne({
      _id: payload.assignedTo,
      ...USER_RECORD_FILTER,
      role: 'Sales Representative',
      isActive: true,
    })
      .select('_id role managerId isActive')
      .lean();

    if (!assignee) {
      throw new AppError(
        'Assigned representative must be an active Sales Representative.',
        400,
        'INVALID_ASSIGNEE',
      );
    }

    if (isSalesManager(actor)) {
      if (!assignee.managerId || assignee.managerId.toString() !== actor._id.toString()) {
        throw new AppError(
          'Sales Managers may assign companies only to active Sales Representatives in their own team.',
          403,
          'CROSS_TEAM_REASSIGN_DENIED',
        );
      }
    }

    validatedAssigneeId = assignee._id;
  }

  const company = await Company.create({
    name: payload.name,
    website: payload.website ?? '',
    industry: payload.industry,
    location: payload.location,
    employeeCount: payload.employeeCount,
    annualRevenue: toDecimal128(payload.annualRevenue, 'annualRevenue'),
    size: payload.size,
    status: payload.status ?? 'Prospect',
    assignedTo: validatedAssigneeId,
    createdBy: actor._id,
    intentScore: 0,
    intentLevel: 'Low Intent',
    isArchived: false,
  });

  const populated = await Company.findById(company._id)
    .populate('assignedTo', 'name email role isActive')
    .populate('createdBy', 'name email')
    .lean();

  return {
    company: sanitizeCompany(populated),
  };
}

async function getCompanyProcessingSummary(companyId) {
  const rows = await Activity.aggregate([
    { $match: { ...ACTIVITY_RECORD_FILTER, companyId } },
    { $group: { _id: '$processingStatus', count: { $sum: 1 } } },
  ]);
  const summary = {
    completedCount: 0,
    pendingCount: 0,
    failedCount: 0,
    unlinkedCount: 0,
  };
  for (const row of rows) {
    if (row._id === 'completed') summary.completedCount = row.count;
    else if (row._id === 'pending_processing') summary.pendingCount = row.count;
    else if (row._id === 'failed_retryable') summary.failedCount = row.count;
    else if (row._id === 'unlinked') summary.unlinkedCount = row.count;
  }
  return summary;
}

export async function getCompanyById({ actor, companyId }) {
  if (isMarketingManager(actor)) {
    throw new AppError('Marketing Managers do not have access to private company CRM details.', 403, 'FORBIDDEN_ROLE');
  }

  const company = await Company.findById(companyId)
    .populate('assignedTo', 'name email role isActive')
    .populate('createdBy', 'name email')
    .populate('archivedBy', 'name email')
    .lean();

  await assertCompanyInScope({ actor, company });
  const processingSummary = await getCompanyProcessingSummary(company._id);

  return {
    company: sanitizeCompany(company),
    contacts: [],
    leads: [],
    activities: [],
    intentBreakdown: company.intentBreakdown,
    processingSummary,
  };
}

export async function getCompanyIntent({ actor, companyId }) {
  if (isMarketingManager(actor)) {
    throw new AppError('Marketing Managers do not have access to private company intent breakdown.', 403, 'FORBIDDEN_ROLE');
  }

  const company = await Company.findById(companyId)
    .select('assignedTo isArchived intentScore intentLevel intentBreakdown')
    .lean();

  await assertCompanyInScope({ actor, company });
  const processingSummary = await getCompanyProcessingSummary(company._id);

  return {
    intentScore: company.intentScore ?? 0,
    intentLevel: company.intentLevel ?? 'Low Intent',
    intentBreakdown: company.intentBreakdown,
    processingSummary,
  };
}

export async function updateCompany({ actor, companyId, payload }) {
  const company = await Company.findById(companyId);
  await assertCompanyInScope({ actor, company });

  if (company.isArchived) {
    throw new AppError('Archived companies cannot be modified.', 409, 'COMPANY_ARCHIVED');
  }

  if (payload.name !== undefined) company.name = payload.name;
  if (payload.website !== undefined) company.website = payload.website;
  if (payload.industry !== undefined) company.industry = payload.industry;
  if (payload.location !== undefined) company.location = payload.location;
  if (payload.employeeCount !== undefined) company.employeeCount = payload.employeeCount;
  if (payload.annualRevenue !== undefined) {
    company.annualRevenue = toDecimal128(payload.annualRevenue, 'annualRevenue');
  }
  if (payload.size !== undefined) company.size = payload.size;
  if (payload.status !== undefined) company.status = payload.status;

  await company.save();

  const populated = await Company.findById(company._id)
    .populate('assignedTo', 'name email role isActive')
    .populate('createdBy', 'name email')
    .lean();

  return {
    company: sanitizeCompany(populated),
  };
}

/**
 * AUTH-01 concurrency safeguard:
 * Executes source ownership + destination representative eligibility checks inside a MongoDB transaction
 * so concurrent role/managerId/status changes or concurrent reassignments cannot create invalid team links.
 */
export async function assignCompany({ actor, companyId, assignedTo }) {
  const session = await mongoose.startSession();
  let updatedCompanyId = null;

  try {
    await session.withTransaction(async () => {
      const company = await Company.findById(companyId).session(session);
      if (!company || (company.isArchived && !isAdmin(actor))) {
        throw new AppError('Company not found.', 404, 'COMPANY_NOT_FOUND');
      }
      if (company.isArchived) {
        throw new AppError('Archived companies cannot be reassigned.', 409, 'COMPANY_ARCHIVED');
      }

      if (assignedTo === null) {
        if (!isAdmin(actor)) {
          throw new AppError('Only Admins can unassign a company.', 403, 'FORBIDDEN_ROLE');
        }
        company.assignedTo = null;
        await company.save({ session });
        updatedCompanyId = company._id;
        return;
      }

      let sourceOwnerManagerId = null;
      if (company.assignedTo) {
        const currentAssignee = await User.findOne({
          _id: company.assignedTo,
          ...USER_RECORD_FILTER,
        })
          .select('_id managerId')
          .session(session)
          .lean();

        if (isSalesManager(actor)) {
          const actorId = actor._id.toString();
          if (!currentAssignee?.managerId || currentAssignee.managerId.toString() !== actorId) {
            throw new AppError(
              'You cannot reassign a company owned by another Sales Manager team.',
              403,
              'CROSS_TEAM_REASSIGN_DENIED',
            );
          }
        }
        sourceOwnerManagerId = currentAssignee?.managerId ?? null;
      }

      const destinationRep = await User.findOne({
        _id: assignedTo,
        ...USER_RECORD_FILTER,
      })
        .select('_id role managerId isActive')
        .session(session)
        .lean();

      assertCanReassignResource({
        actor,
        sourceOwnerManagerId,
        destinationRep,
      });

      company.assignedTo = destinationRep._id;
      await company.save({ session });
      updatedCompanyId = company._id;
    });
  } finally {
    await session.endSession();
  }

  const populated = await Company.findById(updatedCompanyId)
    .populate('assignedTo', 'name email role isActive')
    .populate('createdBy', 'name email')
    .lean();

  return {
    company: sanitizeCompany(populated),
  };
}

export async function archiveCompany({ actor, companyId }) {
  const company = await Company.findById(companyId);
  if (!company) {
    throw new AppError('Company not found.', 404, 'COMPANY_NOT_FOUND');
  }

  if (!company.isArchived) {
    company.isArchived = true;
    company.status = 'Inactive';
    company.archivedAt = new Date();
    company.archivedBy = actor._id;
    await company.save();
  }

  const populated = await Company.findById(company._id)
    .populate('assignedTo', 'name email role isActive')
    .populate('createdBy', 'name email')
    .populate('archivedBy', 'name email')
    .lean();

  return {
    company: sanitizeCompany(populated),
    archived: true,
  };
}
