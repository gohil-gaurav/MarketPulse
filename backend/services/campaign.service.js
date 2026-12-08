import mongoose from 'mongoose';
import {
  Activity,
  ACTIVITY_RECORD_FILTER,
  Campaign,
  CampaignAccount,
  Company,
  Contact,
  Lead,
  User,
  USER_RECORD_FILTER,
} from '../models/index.js';
import AppError from '../utils/AppError.js';
import { emitPersistedNotifications } from '../sockets/notification.emitter.js';
import { persistNotificationInTx } from './notification.service.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function serializeCampaign(doc, targetedCompaniesCount = undefined) {
  if (!doc) return null;
  const serialized = {
    id: doc._id.toString(),
    name: doc.name,
    description: doc.description,
    targetIndustry: doc.targetIndustry,
    targetLocation: doc.targetLocation,
    targetCompanySizes: Array.isArray(doc.targetCompanySizes) ? doc.targetCompanySizes : [],
    minIntentScore: doc.minIntentScore ?? 0,
    startDate: doc.startDate,
    endDate: doc.endDate,
    status: doc.status,
    targetMetric: doc.targetMetric,
    targetGoal: doc.targetGoal,
    targetReachedAt: doc.targetReachedAt || null,
    isArchived: Boolean(doc.isArchived),
    createdBy:
      doc.createdBy && typeof doc.createdBy === 'object' && doc.createdBy._id
        ? {
            id: doc.createdBy._id.toString(),
            name: doc.createdBy.name,
            email: doc.createdBy.email,
            role: doc.createdBy.role,
          }
        : doc.createdBy
          ? doc.createdBy.toString()
          : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  if (targetedCompaniesCount !== undefined) {
    serialized.targetedCompaniesCount = targetedCompaniesCount;
  }

  return serialized;
}

export async function findTargetCompanies(query = {}) {
  const filter = { isArchived: false };

  if (query.industry && query.industry.toLowerCase() !== 'all') {
    filter.industry = new RegExp(`^${escapeRegex(query.industry)}$`, 'i');
  }

  if (query.location && query.location.toLowerCase() !== 'all') {
    filter.location = new RegExp(escapeRegex(query.location), 'i');
  }

  if (query.minIntentScore !== undefined) {
    filter.intentScore = { $gte: Number(query.minIntentScore) };
  }

  if (Array.isArray(query.sizes) && query.sizes.length > 0) {
    filter.size = { $in: query.sizes };
  }

  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 50, 1), 100);
  const skip = (page - 1) * limit;

  const [docs, total] = await Promise.all([
    Company.find(filter)
      .select('name industry location size status intentScore intentLevel isDemoCompany')
      .sort({ intentScore: -1, name: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Company.countDocuments(filter),
  ]);

  return {
    companies: docs.map((doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      industry: doc.industry,
      location: doc.location,
      size: doc.size,
      status: doc.status,
      intentScore: doc.intentScore ?? 0,
      intentLevel: doc.intentLevel || 'Low Intent',
      isDemoCompany: Boolean(doc.isDemoCompany),
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    },
  };
}

export async function listCampaigns({ actor, query = {} } = {}) {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 50);
  const skip = (page - 1) * limit;

  const filter = {};
  if (!(actor?.role === 'Admin' && query.includeArchived === 'true')) {
    filter.isArchived = false;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: rx }, { targetIndustry: rx }, { targetLocation: rx }];
  }

  const [docs, total] = await Promise.all([
    Campaign.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Campaign.countDocuments(filter),
  ]);

  const campaignIds = docs.map((d) => d._id);
  const countsMap = new Map();
  if (campaignIds.length > 0) {
    const counts = await CampaignAccount.aggregate([
      { $match: { campaignId: { $in: campaignIds } } },
      { $group: { _id: '$campaignId', count: { $sum: 1 } } },
    ]);
    for (const row of counts) {
      countsMap.set(row._id.toString(), row.count);
    }
  }

  return {
    campaigns: docs.map((d) => serializeCampaign(d, countsMap.get(d._id.toString()) || 0)),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    },
  };
}

export async function computeCampaignMetrics(campaign, targetedCompanyIds, session = null) {
  const totalTargetedCompanies = targetedCompanyIds.length;
  if (totalTargetedCompanies === 0) {
    return {
      totalTargetedCompanies: 0,
      totalContactsTargeted: 0,
      enquiries: 0,
      totalAttributedLeads: 0,
      convertedLeads: 0,
      distinctConvertedCompanies: 0,
      campaignConversionRate: 0,
      accountConversionRate: 0,
    };
  }

  const windowFilter = { $gte: campaign.startDate, $lte: campaign.endDate };

  const contactsQuery = Contact.countDocuments({ companyId: { $in: targetedCompanyIds } });
  const enquiriesQuery = Activity.countDocuments({
    ...ACTIVITY_RECORD_FILTER,
    campaignId: campaign._id,
    companyId: { $in: targetedCompanyIds },
    eventType: 'Contact Form Submission',
    timestamp: windowFilter,
  });
  const leadsQuery = Lead.find({
    campaignId: campaign._id,
    companyId: { $in: targetedCompanyIds },
    createdAt: windowFilter,
  }).select('_id companyId status convertedAt');

  if (session) {
    contactsQuery.session(session);
    enquiriesQuery.session(session);
    leadsQuery.session(session);
  }

  const [totalContactsTargeted, enquiries, attributedLeads] = await Promise.all([
    contactsQuery,
    enquiriesQuery,
    leadsQuery.lean(),
  ]);

  const totalAttributedLeads = attributedLeads.length;
  const convertedLeadDocs = attributedLeads.filter(
    (lead) =>
      lead.status === 'Converted' &&
      lead.convertedAt &&
      lead.convertedAt >= campaign.startDate &&
      lead.convertedAt <= campaign.endDate,
  );
  const convertedLeads = convertedLeadDocs.length;
  const distinctConvertedCompanies = new Set(
    convertedLeadDocs.map((lead) => lead.companyId.toString()),
  ).size;

  const campaignConversionRate =
    totalAttributedLeads > 0
      ? Number(((convertedLeads / totalAttributedLeads) * 100).toFixed(2))
      : 0;
  const accountConversionRate =
    totalTargetedCompanies > 0
      ? Number(((distinctConvertedCompanies / totalTargetedCompanies) * 100).toFixed(2))
      : 0;

  return {
    totalTargetedCompanies,
    totalContactsTargeted,
    enquiries,
    totalAttributedLeads,
    convertedLeads,
    distinctConvertedCompanies,
    campaignConversionRate,
    accountConversionRate,
  };
}

export async function evaluateCampaignTarget({ campaignId, session = null } = {}) {
  if (!campaignId) return { triggered: false };

  const campaignQuery = Campaign.findOne({
    _id: campaignId,
    isArchived: false,
    status: 'Active',
    targetReachedAt: null,
  });
  if (session) campaignQuery.session(session);
  const campaign = await campaignQuery.lean();
  if (!campaign) return { triggered: false };

  const accountsQuery = CampaignAccount.find({ campaignId: campaign._id }).select('companyId');
  if (session) accountsQuery.session(session);
  const accounts = await accountsQuery.lean();
  const targetedCompanyIds = accounts.map((a) => a.companyId);

  const metrics = await computeCampaignMetrics(campaign, targetedCompanyIds, session);
  const currentValue =
    campaign.targetMetric === 'enquiries' ? metrics.enquiries : metrics.convertedLeads;

  if (currentValue < campaign.targetGoal) {
    return { triggered: false, currentValue, targetGoal: campaign.targetGoal };
  }

  const now = new Date();
  const updated = await Campaign.findOneAndUpdate(
    { _id: campaign._id, status: 'Active', targetReachedAt: null },
    { $set: { targetReachedAt: now } },
    { returnDocument: 'after', session },
  ).lean();

  if (!updated) return { triggered: false };

  // UNC-RBAC-06: Notify campaign creator (if active Marketing Manager/Admin) and active Admins
  const recipientQuery = User.find({
    ...USER_RECORD_FILTER,
    isActive: true,
    $or: [
      { role: 'Admin' },
      { _id: campaign.createdBy, role: { $in: ['Admin', 'Marketing Manager'] } },
    ],
  }).select('_id');
  if (session) recipientQuery.session(session);
  const recipients = await recipientQuery.lean();

  const createdNotifications = [];
  for (const recipient of recipients) {
    const dedupeKey = `campaign_target:${campaign._id}:${recipient._id}`;
    const { doc, created } = await persistNotificationInTx({
      recipientId: recipient._id,
      type: 'CAMPAIGN_TARGET_REACHED',
      title: 'Campaign Target Reached',
      message: `Campaign "${campaign.name}" reached its target of ${campaign.targetGoal} ${campaign.targetMetric === 'enquiries' ? 'enquiries' : 'converted leads'}.`,
      entityType: 'Campaign',
      entityId: campaign._id,
      dedupeKey,
      session,
    });
    if (created && doc) {
      createdNotifications.push(doc);
    }
  }

  if (!session && createdNotifications.length > 0) {
    await emitPersistedNotifications(createdNotifications);
  }

  return { triggered: true, currentValue, targetGoal: campaign.targetGoal, createdNotifications };
}

export async function createCampaign({ actor, payload }) {
  const uniqueCompanyIds = Array.from(new Set(payload.companyIds || []));
  const session = await mongoose.startSession();
  let createdCampaign = null;
  let postCommitNotifications = [];

  try {
    await session.withTransaction(async () => {
      postCommitNotifications = [];
      if (uniqueCompanyIds.length > 0) {
        const activeCompanies = await Company.find({
          _id: { $in: uniqueCompanyIds },
          isArchived: false,
        })
          .select('_id intentScore')
          .session(session)
          .lean();

        if (activeCompanies.length !== uniqueCompanyIds.length) {
          throw new AppError(
            'One or more selected companies were not found or are archived.',
            404,
            'COMPANY_NOT_FOUND',
          );
        }

        const [doc] = await Campaign.create(
          [
            {
              name: payload.name,
              description: payload.description,
              targetIndustry: payload.targetIndustry,
              targetLocation: payload.targetLocation,
              targetCompanySizes: payload.targetCompanySizes || [],
              minIntentScore: payload.minIntentScore ?? 0,
              startDate: payload.startDate,
              endDate: payload.endDate,
              status: payload.status || 'Draft',
              targetMetric: payload.targetMetric || 'converted_leads',
              targetGoal: payload.targetGoal || 1,
              createdBy: actor._id,
            },
          ],
          { session },
        );

        const now = new Date();
        await CampaignAccount.insertMany(
          activeCompanies.map((c) => ({
            campaignId: doc._id,
            companyId: c._id,
            addedBy: actor._id,
            matchedAt: now,
            intentScoreAtSelection: c.intentScore ?? 0,
          })),
          { session },
        );

        createdCampaign = doc;
      } else {
        const [doc] = await Campaign.create(
          [
            {
              name: payload.name,
              description: payload.description,
              targetIndustry: payload.targetIndustry,
              targetLocation: payload.targetLocation,
              targetCompanySizes: payload.targetCompanySizes || [],
              minIntentScore: payload.minIntentScore ?? 0,
              startDate: payload.startDate,
              endDate: payload.endDate,
              status: payload.status || 'Draft',
              targetMetric: payload.targetMetric || 'converted_leads',
              targetGoal: payload.targetGoal || 1,
              createdBy: actor._id,
            },
          ],
          { session },
        );
        createdCampaign = doc;
      }

      if (createdCampaign.status === 'Active') {
        const evalResult = await evaluateCampaignTarget({ campaignId: createdCampaign._id, session });
        if (evalResult?.createdNotifications?.length) {
          postCommitNotifications.push(...evalResult.createdNotifications);
        }
      }
    });
    if (postCommitNotifications.length > 0) {
      await emitPersistedNotifications(postCommitNotifications);
    }
  } finally {
    await session.endSession();
  }

  const populated = await Campaign.findById(createdCampaign._id)
    .populate('createdBy', 'name email role')
    .lean();

  return serializeCampaign(populated, uniqueCompanyIds.length);
}

export async function getCampaignById({ actor, campaignId }) {
  const filter = { _id: campaignId };
  if (actor?.role !== 'Admin') {
    filter.isArchived = false;
  }

  const campaign = await Campaign.findOne(filter)
    .populate('createdBy', 'name email role')
    .lean();

  if (!campaign) {
    throw new AppError('Campaign not found.', 404, 'CAMPAIGN_NOT_FOUND');
  }

  const accountRows = await CampaignAccount.find({ campaignId: campaign._id })
    .populate(
      'companyId',
      'name industry location size status intentScore intentLevel isArchived',
    )
    .sort({ matchedAt: -1 })
    .lean();

  const targetedCompanyIds = accountRows
    .map((row) => row.companyId?._id)
    .filter(Boolean);

  const metrics = await computeCampaignMetrics(campaign, targetedCompanyIds);

  const accounts = accountRows
    .filter((row) => row.companyId)
    .map((row) => ({
      companyId: row.companyId._id.toString(),
      name: row.companyId.name,
      industry: row.companyId.industry,
      location: row.companyId.location,
      size: row.companyId.size,
      status: row.companyId.status,
      currentIntentScore: row.companyId.intentScore ?? 0,
      currentIntentLevel: row.companyId.intentLevel || 'Low Intent',
      intentScoreAtSelection: row.intentScoreAtSelection ?? 0,
      matchedAt: row.matchedAt,
      isArchived: Boolean(row.companyId.isArchived),
    }));

  return {
    campaign: serializeCampaign(campaign, accounts.length),
    accounts,
    metrics,
  };
}

export async function updateCampaign({ campaignId, payload }) {
  const session = await mongoose.startSession();
  let updatedId = null;
  let postCommitNotifications = [];

  try {
    await session.withTransaction(async () => {
      postCommitNotifications = [];
      const campaign = await Campaign.findById(campaignId).session(session).lean();
      if (!campaign) {
        throw new AppError('Campaign not found.', 404, 'CAMPAIGN_NOT_FOUND');
      }

      if (campaign.isArchived || campaign.status === 'Completed') {
        throw new AppError(
          'Completed or archived campaigns are read-only and cannot be modified.',
          409,
          'CAMPAIGN_COMPLETED',
        );
      }

      if (payload.status && payload.status !== campaign.status) {
        const validNext =
          (campaign.status === 'Draft' && payload.status === 'Active') ||
          (campaign.status === 'Active' && payload.status === 'Completed');
        if (!validNext) {
          throw new AppError(
            `Invalid campaign status transition from ${campaign.status} to ${payload.status}.`,
            400,
            'INVALID_TRANSITION',
          );
        }
      }

      if (
        campaign.status === 'Active' &&
        payload.startDate &&
        new Date(payload.startDate).getTime() !== new Date(campaign.startDate).getTime()
      ) {
        throw new AppError(
          'startDate cannot be modified once a campaign is Active.',
          409,
          'CAMPAIGN_START_DATE_LOCKED',
        );
      }

      const nextStart = payload.startDate ? new Date(payload.startDate) : new Date(campaign.startDate);
      const nextEnd = payload.endDate ? new Date(payload.endDate) : new Date(campaign.endDate);
      if (nextEnd < nextStart) {
        throw new AppError('endDate must be on or after startDate.', 400, 'VALIDATION_ERROR');
      }

      const updates = {};
      const allowedFields = [
        'name',
        'description',
        'targetIndustry',
        'targetLocation',
        'targetCompanySizes',
        'minIntentScore',
        'startDate',
        'endDate',
        'status',
        'targetMetric',
        'targetGoal',
      ];
      for (const field of allowedFields) {
        if (payload[field] !== undefined) {
          updates[field] = payload[field];
        }
      }

      const updated = await Campaign.findOneAndUpdate(
        { _id: campaignId, status: campaign.status, isArchived: false },
        { $set: updates },
        { returnDocument: 'after', runValidators: true, session },
      ).lean();

      if (!updated) {
        throw new AppError(
          'Campaign state changed concurrently. Please retry.',
          409,
          'CAMPAIGN_COMPLETED',
        );
      }

      if (updated.status === 'Active') {
        const evalResult = await evaluateCampaignTarget({ campaignId: updated._id, session });
        if (evalResult?.createdNotifications?.length) {
          postCommitNotifications.push(...evalResult.createdNotifications);
        }
      }
      updatedId = updated._id;
    });
    if (postCommitNotifications.length > 0) {
      await emitPersistedNotifications(postCommitNotifications);
    }
  } finally {
    await session.endSession();
  }

  const fresh = await Campaign.findById(updatedId)
    .populate('createdBy', 'name email role')
    .lean();
  const count = await CampaignAccount.countDocuments({ campaignId: updatedId });

  return serializeCampaign(fresh, count);
}

export async function deleteCampaign({ campaignId }) {
  const campaign = await Campaign.findById(campaignId).lean();
  if (!campaign) {
    throw new AppError('Campaign not found.', 404, 'CAMPAIGN_NOT_FOUND');
  }

  if (campaign.status === 'Draft' && !campaign.isArchived) {
    const [hasLeads, hasActivities] = await Promise.all([
      Lead.exists({ campaignId: campaign._id }),
      Activity.exists({ ...ACTIVITY_RECORD_FILTER, campaignId: campaign._id }),
    ]);

    if (!hasLeads && !hasActivities) {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          await CampaignAccount.deleteMany({ campaignId: campaign._id }, { session });
          await Campaign.deleteOne({ _id: campaign._id }, { session });
        });
      } finally {
        await session.endSession();
      }
      return { deleted: true, archived: false };
    }
  }

  await Campaign.updateOne({ _id: campaign._id }, { $set: { isArchived: true } });
  return { deleted: false, archived: true };
}

export async function addCampaignAccounts({ actor, campaignId, companyIds }) {
  const uniqueIds = Array.from(new Set(companyIds));
  const session = await mongoose.startSession();
  let addedCount = 0;
  let totalTargetedCompanies = 0;
  let postCommitNotifications = [];

  try {
    await session.withTransaction(async () => {
      postCommitNotifications = [];
      const campaign = await Campaign.findOneAndUpdate(
        { _id: campaignId, isArchived: false, status: { $in: ['Draft', 'Active'] } },
        { $inc: { __v: 1 } },
        { returnDocument: 'after', session },
      ).lean();

      if (!campaign) {
        const existing = await Campaign.findById(campaignId).session(session).lean();
        if (!existing) {
          throw new AppError('Campaign not found.', 404, 'CAMPAIGN_NOT_FOUND');
        }
        throw new AppError(
          'Cannot add accounts to a Completed or archived campaign.',
          409,
          'CAMPAIGN_COMPLETED',
        );
      }

      const companies = await Company.find({
        _id: { $in: uniqueIds },
        isArchived: false,
      })
        .select('_id intentScore')
        .session(session)
        .lean();

      if (companies.length !== uniqueIds.length) {
        throw new AppError(
          'One or more selected companies were not found or are archived.',
          404,
          'COMPANY_NOT_FOUND',
        );
      }

      const now = new Date();
      addedCount = 0;

      for (const comp of companies) {
        const res = await CampaignAccount.updateOne(
          { campaignId: campaign._id, companyId: comp._id },
          {
            $setOnInsert: {
              campaignId: campaign._id,
              companyId: comp._id,
              addedBy: actor._id,
              matchedAt: now,
              intentScoreAtSelection: comp.intentScore ?? 0,
            },
          },
          { upsert: true, session },
        );
        if (res.upsertedCount > 0) addedCount += 1;
      }

      totalTargetedCompanies = await CampaignAccount.countDocuments({
        campaignId: campaign._id,
      }).session(session);

      if (campaign.status === 'Active') {
        const evalResult = await evaluateCampaignTarget({ campaignId: campaign._id, session });
        if (evalResult?.createdNotifications?.length) {
          postCommitNotifications.push(...evalResult.createdNotifications);
        }
      }
    });
    if (postCommitNotifications.length > 0) {
      await emitPersistedNotifications(postCommitNotifications);
    }
  } finally {
    await session.endSession();
  }

  return { addedCount, totalTargetedCompanies };
}

export async function removeCampaignAccount({ campaignId, companyId }) {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const campaign = await Campaign.findOneAndUpdate(
        { _id: campaignId, isArchived: false, status: 'Draft' },
        { $inc: { __v: 1 } },
        { returnDocument: 'after', session },
      ).lean();

      if (!campaign) {
        const existing = await Campaign.findById(campaignId).session(session).lean();
        if (!existing) {
          throw new AppError('Campaign not found.', 404, 'CAMPAIGN_NOT_FOUND');
        }
        throw new AppError(
          'Snapshot accounts can only be removed while the campaign is in Draft status.',
          409,
          'CAMPAIGN_SNAPSHOT_LOCKED',
        );
      }

      const deleted = await CampaignAccount.findOneAndDelete(
        { campaignId: campaign._id, companyId },
        { session },
      ).lean();

      if (!deleted) {
        throw new AppError(
          'Company is not associated with this campaign.',
          404,
          'CAMPAIGN_ACCOUNT_NOT_FOUND',
        );
      }
    });
  } finally {
    await session.endSession();
  }

  return { removed: true };
}
