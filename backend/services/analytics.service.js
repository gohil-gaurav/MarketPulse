import {
  LEAD_STAGES,
} from '../config/constants.js';
import {
  Campaign,
  Company,
  Contact,
  Lead,
  User,
} from '../models/index.js';
import AppError from '../utils/AppError.js';
import { decimal128ToFixedString } from '../utils/decimal.js';
import {
  buildAssignedResourceScope,
  buildCompanyReadScope,
  getManagerTeamRepIds,
  isAdmin,
  isMarketingManager,
  isSalesManager,
  isSalesRep,
} from './scope.service.js';

const OPEN_LEAD_STAGES = Object.freeze([
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
]);

const IST_OFFSET_MS = 330 * 60 * 1000;
const MONTH_NAMES = Object.freeze([
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]);

function round2(value) {
  return Number(Number(value).toFixed(2));
}

function formatMonthLabel(yearMonth) {
  const [yStr, mStr] = yearMonth.split('-');
  const mIdx = Number(mStr) - 1;
  return `${MONTH_NAMES[mIdx] || mStr} ${yStr}`;
}

export function resolveIstDateRange({ months, startDate, endDate } = {}) {
  const now = new Date();
  const effectiveMonths = months || 6;

  if (startDate && endDate) {
    const startIst = new Date(startDate.getTime() + IST_OFFSET_MS);
    const endIst = new Date(endDate.getTime() + IST_OFFSET_MS);

    const startYear = startIst.getUTCFullYear();
    const startMonth = startIst.getUTCMonth();
    const endYear = endIst.getUTCFullYear();
    const endMonth = endIst.getUTCMonth();

    const monthKeys = [];
    let y = startYear;
    let m = startMonth;
    while (y < endYear || (y === endYear && m <= endMonth)) {
      monthKeys.push(`${y}-${String(m + 1).padStart(2, '0')}`);
      m += 1;
      if (m > 11) {
        m = 0;
        y += 1;
      }
    }

    return {
      rangeStart: startDate,
      rangeEnd: endDate,
      months: monthKeys.length,
      monthKeys,
    };
  }

  const nowIst = new Date(now.getTime() + IST_OFFSET_MS);
  const currentYear = nowIst.getUTCFullYear();
  const currentMonth = nowIst.getUTCMonth();

  // Start at 00:00:00.000 IST of (currentMonth - (effectiveMonths - 1))
  const totalMonthsFromEpoch = currentYear * 12 + currentMonth - (effectiveMonths - 1);
  const startYear = Math.floor(totalMonthsFromEpoch / 12);
  const startMonth = ((totalMonthsFromEpoch % 12) + 12) % 12;

  const rangeStart = new Date(Date.UTC(startYear, startMonth, 1, 0, 0, 0, 0) - IST_OFFSET_MS);
  const rangeEnd = now;

  const monthKeys = [];
  for (let i = 0; i < effectiveMonths; i += 1) {
    const idx = startYear * 12 + startMonth + i;
    const y = Math.floor(idx / 12);
    const m = idx % 12;
    monthKeys.push(`${y}-${String(m + 1).padStart(2, '0')}`);
  }

  return {
    rangeStart,
    rangeEnd,
    months: effectiveMonths,
    monthKeys,
  };
}

async function buildAnalyticsRoleContext(actor) {
  if (isAdmin(actor)) {
    return {
      scope: 'organization',
      canViewSales: true,
      canViewCampaigns: true,
      isMarketingOnly: false,
      companyFilter: { isArchived: false },
      leadFilter: {},
      campaignFilter: { isArchived: false },
    };
  }

  if (isSalesManager(actor)) {
    const teamRepIds = await getManagerTeamRepIds(User, actor._id);
    return {
      scope: 'team',
      canViewSales: true,
      canViewCampaigns: false,
      isMarketingOnly: false,
      companyFilter: {
        isArchived: false,
        ...buildCompanyReadScope(actor, teamRepIds),
      },
      leadFilter: buildAssignedResourceScope(actor, teamRepIds),
      campaignFilter: null,
    };
  }

  if (isSalesRep(actor)) {
    return {
      scope: 'assigned',
      canViewSales: true,
      canViewCampaigns: false,
      isMarketingOnly: false,
      companyFilter: {
        isArchived: false,
        ...buildCompanyReadScope(actor),
      },
      leadFilter: buildAssignedResourceScope(actor),
      campaignFilter: null,
    };
  }

  if (isMarketingManager(actor)) {
    return {
      scope: 'marketing',
      canViewSales: false,
      canViewCampaigns: true,
      isMarketingOnly: true,
      companyFilter: { isArchived: false },
      leadFilter: null,
      campaignFilter: { isArchived: false },
    };
  }

  throw new AppError('Access denied for your current role.', 403, 'FORBIDDEN_ROLE');
}

function prefixCompanyFilter(filter) {
  const out = {};
  for (const [key, val] of Object.entries(filter || {})) {
    if ((key === '$or' || key === '$and') && Array.isArray(val)) {
      out[key] = val.map((branch) => prefixCompanyFilter(branch));
    } else {
      out[`company.${key}`] = val;
    }
  }
  return out;
}

async function countScopedContacts(companyFilter) {
  const rows = await Contact.aggregate([
    {
      $lookup: {
        from: 'companies',
        localField: 'companyId',
        foreignField: '_id',
        as: 'company',
      },
    },
    { $unwind: '$company' },
    {
      $match: prefixCompanyFilter(companyFilter),
    },
    { $count: 'total' },
  ]);
  return rows[0]?.total || 0;
}

async function aggregateLeadsAnalytics(leadFilter, { rangeStart, rangeEnd, monthKeys }) {
  const [leadFacet] = await Lead.aggregate([
    { $match: leadFilter },
    {
      $facet: {
        byStatus: [
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
              totalValue: { $sum: '$estimatedValue' },
            },
          },
        ],
        openPipeline: [
          { $match: { status: { $in: OPEN_LEAD_STAGES } } },
          {
            $group: {
              _id: null,
              totalValue: { $sum: '$estimatedValue' },
            },
          },
        ],
        monthly: [
          {
            $match: {
              createdAt: { $gte: rangeStart, $lte: rangeEnd },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m',
                  date: '$createdAt',
                  timezone: 'Asia/Kolkata',
                },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ],
        repPerformance: [
          {
            $group: {
              _id: '$assignedTo',
              assignedLeads: { $sum: 1 },
              convertedLeads: {
                $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
              },
              openPipeline: {
                $sum: {
                  $cond: [{ $in: ['$status', OPEN_LEAD_STAGES] }, '$estimatedValue', 0],
                },
              },
            },
          },
          {
            $lookup: {
              from: 'users',
              let: { repId: '$_id' },
              pipeline: [
                {
                  $match: {
                    $expr: { $eq: ['$_id', '$$repId'] },
                    recordType: 'user',
                    isActive: true,
                  },
                },
                { $project: { _id: 1, name: 1 } },
              ],
              as: 'rep',
            },
          },
          { $unwind: '$rep' },
          {
            $project: {
              _id: 0,
              repId: { $toString: '$_id' },
              repName: '$rep.name',
              assignedLeads: 1,
              convertedLeads: 1,
              openPipeline: 1,
            },
          },
          { $sort: { convertedLeads: -1, assignedLeads: -1, repName: 1 } },
          { $limit: 20 },
        ],
      },
    },
  ]);

  const statusMap = new Map();
  for (const row of leadFacet?.byStatus || []) {
    statusMap.set(row._id, row);
  }

  let totalLeads = 0;
  let convertedLeads = 0;
  const leadsByStatus = LEAD_STAGES.map((stage) => {
    const row = statusMap.get(stage);
    const count = row?.count || 0;
    totalLeads += count;
    if (stage === 'Converted') {
      convertedLeads = count;
    }
    return {
      status: stage,
      count,
      totalValue: decimal128ToFixedString(row?.totalValue),
    };
  });

  const conversionRate = totalLeads > 0 ? round2((convertedLeads / totalLeads) * 100) : 0;
  const revenuePipeline = decimal128ToFixedString(leadFacet?.openPipeline?.[0]?.totalValue);

  const monthMap = new Map();
  for (const row of leadFacet?.monthly || []) {
    monthMap.set(row._id, row.count);
  }
  const monthlyLeadGeneration = monthKeys.map((month) => ({
    month,
    label: formatMonthLabel(month),
    count: monthMap.get(month) || 0,
  }));

  const salesRepPerformance = (leadFacet?.repPerformance || []).map((rep) => ({
    repId: rep.repId,
    repName: rep.repName,
    assignedLeads: rep.assignedLeads,
    convertedLeads: rep.convertedLeads,
    conversionRate:
      rep.assignedLeads > 0 ? round2((rep.convertedLeads / rep.assignedLeads) * 100) : 0,
    openPipeline: decimal128ToFixedString(rep.openPipeline),
  }));

  return {
    totalLeads,
    convertedLeads,
    conversionRate,
    revenuePipeline,
    leadsByStatus,
    monthlyLeadGeneration,
    salesRepPerformance,
  };
}

async function aggregateCampaignPerformance(campaignFilter) {
  const rows = await Campaign.aggregate([
    {
      $match: {
        ...campaignFilter,
        status: { $in: ['Active', 'Completed'] },
      },
    },
    { $sort: { startDate: -1, _id: 1 } },
    { $limit: 10 },
    {
      $lookup: {
        from: 'campaignaccounts',
        localField: '_id',
        foreignField: 'campaignId',
        as: 'accounts',
      },
    },
    {
      $addFields: {
        targetedCompanyIds: {
          $map: { input: '$accounts', as: 'a', in: '$$a.companyId' },
        },
      },
    },
    {
      $lookup: {
        from: 'activities',
        let: {
          campId: '$_id',
          compIds: '$targetedCompanyIds',
          sDate: '$startDate',
          eDate: '$endDate',
        },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$recordType', 'activity'] },
                  { $eq: ['$campaignId', '$$campId'] },
                  { $in: ['$companyId', '$$compIds'] },
                  { $eq: ['$eventType', 'Contact Form Submission'] },
                  { $gte: ['$timestamp', '$$sDate'] },
                  { $lte: ['$timestamp', '$$eDate'] },
                ],
              },
            },
          },
          { $project: { _id: 1 } },
        ],
        as: 'attributedEnquiries',
      },
    },
    {
      $lookup: {
        from: 'leads',
        let: {
          campId: '$_id',
          compIds: '$targetedCompanyIds',
          sDate: '$startDate',
          eDate: '$endDate',
        },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$campaignId', '$$campId'] },
                  { $in: ['$companyId', '$$compIds'] },
                  { $gte: ['$createdAt', '$$sDate'] },
                  { $lte: ['$createdAt', '$$eDate'] },
                ],
              },
            },
          },
          { $project: { _id: 1, companyId: 1, status: 1, convertedAt: 1 } },
        ],
        as: 'attributedLeads',
      },
    },
    {
      $project: {
        _id: 0,
        campaignId: { $toString: '$_id' },
        name: 1,
        status: 1,
        targetMetric: 1,
        targetGoal: 1,
        startDate: 1,
        endDate: 1,
        targetedCompanies: { $size: '$targetedCompanyIds' },
        enquiries: { $size: '$attributedEnquiries' },
        totalAttributedLeads: { $size: '$attributedLeads' },
        convertedLeadDocs: {
          $filter: {
            input: '$attributedLeads',
            as: 'l',
            cond: {
              $and: [
                { $eq: ['$$l.status', 'Converted'] },
                { $ne: ['$$l.convertedAt', null] },
                { $gte: ['$$l.convertedAt', '$startDate'] },
                { $lte: ['$$l.convertedAt', '$endDate'] },
              ],
            },
          },
        },
      },
    },
  ]);

  return rows.map((row) => {
    const convertedLeads = row.convertedLeadDocs?.length || 0;
    const distinctConvertedCompanies = new Set(
      (row.convertedLeadDocs || []).map((l) => l.companyId?.toString()).filter(Boolean),
    ).size;

    const campaignConversionRate =
      row.totalAttributedLeads > 0
        ? round2((convertedLeads / row.totalAttributedLeads) * 100)
        : 0;
    const accountConversionRate =
      row.targetedCompanies > 0
        ? round2((distinctConvertedCompanies / row.targetedCompanies) * 100)
        : 0;

    return {
      campaignId: row.campaignId,
      name: row.name,
      status: row.status,
      targetMetric: row.targetMetric,
      targetGoal: row.targetGoal,
      targetedCompanies: row.targetedCompanies,
      enquiries: row.enquiries,
      totalAttributedLeads: row.totalAttributedLeads,
      convertedLeads,
      campaignConversionRate,
      accountConversionRate,
    };
  });
}

export async function getDashboardAnalytics({ actor, query = {} }) {
  const ctx = await buildAnalyticsRoleContext(actor);
  const dateRange = resolveIstDateRange(query);

  const [
    totalCompanies,
    highIntentAccounts,
    industriesRaw,
    highIntentRaw,
    totalContacts,
    leadAnalytics,
    activeCampaigns,
    campaignPerformance,
  ] = await Promise.all([
    Company.countDocuments(ctx.companyFilter),
    Company.countDocuments({ ...ctx.companyFilter, intentScore: { $gte: 70 } }),
    Company.aggregate([
      { $match: ctx.companyFilter },
      { $group: { _id: '$industry', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 20 },
    ]),
    Company.find({ ...ctx.companyFilter, intentScore: { $gte: 70 } })
      .select(
        ctx.isMarketingOnly
          ? 'name industry location size intentScore intentLevel'
          : 'name industry location size status intentScore intentLevel',
      )
      .sort({ intentScore: -1, updatedAt: -1, _id: 1 })
      .limit(10)
      .lean(),
    ctx.canViewSales ? countScopedContacts(ctx.companyFilter) : Promise.resolve(null),
    ctx.canViewSales
      ? aggregateLeadsAnalytics(ctx.leadFilter, dateRange)
      : Promise.resolve(null),
    ctx.canViewCampaigns
      ? Campaign.countDocuments({ ...ctx.campaignFilter, status: 'Active' })
      : Promise.resolve(null),
    ctx.canViewCampaigns
      ? aggregateCampaignPerformance(ctx.campaignFilter)
      : Promise.resolve([]),
  ]);

  const companiesByIndustry = industriesRaw.map((row) => ({
    industry: row._id || 'Unspecified',
    count: row.count,
  }));

  const highIntentCompanies = highIntentRaw.map((comp) => {
    const base = {
      id: comp._id.toString(),
      name: comp.name,
      industry: comp.industry,
      location: comp.location,
      size: comp.size,
      intentScore: comp.intentScore ?? 0,
      intentLevel: comp.intentLevel || 'High Intent',
    };
    if (!ctx.isMarketingOnly) {
      base.status = comp.status;
    }
    return base;
  });

  return {
    data: {
      kpis: {
        totalCompanies,
        totalContacts: ctx.canViewSales ? totalContacts : null,
        totalLeads: ctx.canViewSales ? leadAnalytics.totalLeads : null,
        highIntentAccounts,
        activeCampaigns: ctx.canViewCampaigns ? activeCampaigns : null,
        convertedLeads: ctx.canViewSales ? leadAnalytics.convertedLeads : null,
        conversionRate: ctx.canViewSales ? leadAnalytics.conversionRate : null,
        revenuePipeline: ctx.canViewSales ? leadAnalytics.revenuePipeline : null,
      },
      charts: {
        leadsByStatus: ctx.canViewSales ? leadAnalytics.leadsByStatus : [],
        companiesByIndustry,
        monthlyLeadGeneration: ctx.canViewSales ? leadAnalytics.monthlyLeadGeneration : [],
        campaignPerformance: ctx.canViewCampaigns ? campaignPerformance : [],
        highIntentCompanies,
        salesRepPerformance: ctx.canViewSales ? leadAnalytics.salesRepPerformance : [],
      },
      permissions: {
        canViewSalesMetrics: ctx.canViewSales,
        canViewCampaignMetrics: ctx.canViewCampaigns,
        canDrillDownCompanies: !ctx.isMarketingOnly,
        canDrillDownCampaigns: ctx.canViewCampaigns,
      },
    },
    meta: {
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      scope: ctx.scope,
      months: dateRange.months,
      range: {
        startDate: dateRange.rangeStart.toISOString(),
        endDate: dateRange.rangeEnd.toISOString(),
      },
      generatedAt: new Date().toISOString(),
    },
  };
}
