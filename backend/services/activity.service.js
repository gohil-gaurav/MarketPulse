import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  Activity,
  ACTIVITY_RECORD_FILTER,
  Campaign,
  CampaignAccount,
  Company,
  User,
  VISITOR_BINDING_RECORD_FILTER,
} from '../models/index.js';
import AppError from '../utils/AppError.js';
import { emitPersistedNotifications } from '../sockets/notification.emitter.js';
import { issueVisitorToken, verifyVisitorToken } from '../utils/visitorToken.js';
import { evaluateCampaignTarget } from './campaign.service.js';
import {
  computeIntentBreakdown,
  getPointsForEventType,
  persistHighIntentNotificationsInTx,
  scoreActivityInTransaction,
} from './intent.service.js';
import {
  buildCompanyReadScope,
  getManagerTeamRepIds,
  isAdmin,
  isMarketingManager,
  isSalesManager,
  isSalesRep,
} from './scope.service.js';

const REPEATED_VISIT_INACTIVITY_MS = 30 * 60 * 1000;

function isTransientMongoError(err) {
  return (
    err?.code === 112 ||
    (Array.isArray(err?.errorLabels) && err.errorLabels.includes('TransientTransactionError'))
  );
}

export async function ensureAtomicVisitorBinding({
  visitorId,
  companyId,
  session = null,
  conflictCode = 'VISITOR_COMPANY_CONFLICT',
  conflictMessage = 'Visitor session is already associated with a different demo company.',
}) {
  const filter = { ...VISITOR_BINDING_RECORD_FILTER, visitorId };
  const maxAttempts = session ? 1 : 4;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let binding;
    try {
      binding = await Activity.findOneAndUpdate(
        filter,
        {
          $setOnInsert: {
            recordType: 'visitor_binding',
            visitorId,
            companyId,
          },
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
          ...(session ? { session } : {}),
        },
      ).lean();
    } catch (err) {
      if (err?.code === 11000) {
        binding = await Activity.findOne(filter)
          .session(session || null)
          .lean();
      } else if (!session && isTransientMongoError(err) && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 25 * attempt));
        continue;
      } else {
        throw err;
      }
    }

    if (!binding || binding.companyId?.toString() !== companyId.toString()) {
      throw new AppError(conflictMessage, 409, conflictCode);
    }

    return binding;
  }

  throw new AppError(conflictMessage, 409, conflictCode);
}

export function buildImmutableEventFingerprint({
  visitorId,
  sessionId,
  eventType,
  visitedPage,
  campaignId,
  publicCompanyKey,
  metadata = {},
}) {
  const canonical = {
    visitorId: String(visitorId || '').trim(),
    sessionId: String(sessionId || '').trim(),
    eventType: String(eventType || '').trim(),
    visitedPage: String(visitedPage || '').trim(),
    requestedCampaignId: String(
      metadata?.requestedCampaignId !== undefined
        ? metadata.requestedCampaignId
        : campaignId || '',
    ).trim(),
    requestedPublicCompanyKey: String(
      metadata?.requestedPublicCompanyKey !== undefined
        ? metadata.requestedPublicCompanyKey
        : publicCompanyKey || '',
    )
      .trim()
      .toLowerCase(),
    metadata: {
      enquiryName: metadata.enquiryName ? String(metadata.enquiryName).trim() : '',
      enquiryEmail: metadata.enquiryEmail ? String(metadata.enquiryEmail).trim().toLowerCase() : '',
      enquiryPhone: metadata.enquiryPhone ? String(metadata.enquiryPhone).trim() : '',
      enquiryMessage: metadata.enquiryMessage ? String(metadata.enquiryMessage).trim() : '',
      brochureName: metadata.brochureName ? String(metadata.brochureName).trim() : '',
      referrer: metadata.referrer ? String(metadata.referrer).trim() : '',
    },
  };
  return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

export function sanitizeActivity(activity) {
  if (!activity) return null;
  const companyId =
    activity.companyId && typeof activity.companyId === 'object' && activity.companyId._id
      ? activity.companyId._id.toString()
      : activity.companyId?.toString() ?? null;

  const meta = activity.metadata || {};

  return {
    id: activity._id.toString(),
    eventId: activity.eventId,
    companyId,
    visitorId: activity.visitorId,
    sessionId: activity.sessionId,
    eventType: activity.eventType,
    visitedPage: activity.visitedPage,
    timestamp: activity.timestamp,
    campaignId: activity.campaignId ? activity.campaignId.toString() : null,
    identitySource: activity.identitySource,
    isSimulatedIdentity: Boolean(activity.isSimulatedIdentity),
    processingStatus: activity.processingStatus,
    scoredPoints: activity.scoredPoints ?? 0,
    processedAt: activity.processedAt ?? null,
    processingAttempts: activity.processingAttempts ?? 0,
    lastProcessingError: activity.lastProcessingError || '',
    metadata: {
      enquiryName: meta.enquiryName || undefined,
      enquiryEmail: meta.enquiryEmail || undefined,
      enquiryPhone: meta.enquiryPhone || undefined,
      enquiryMessage: meta.enquiryMessage || undefined,
      brochureName: meta.brochureName || undefined,
      referrer: meta.referrer || undefined,
      simulatedCompanyLabel: meta.simulatedCompanyLabel || undefined,
      convertedLeadId: meta.convertedLeadId ? meta.convertedLeadId.toString() : null,
      campaignAttributionVerified:
        typeof meta.campaignAttributionVerified === 'boolean'
          ? meta.campaignAttributionVerified
          : undefined,
    },
    createdAt: activity.createdAt,
  };
}

export function createDemoSession({ env }) {
  const visitorId = crypto.randomUUID();
  const sessionId = crypto.randomUUID();
  const { visitorToken, expiresAt } = issueVisitorToken({
    visitorId,
    secret: env.jwtSecret,
  });

  return {
    visitorId,
    visitorToken,
    sessionId,
    expiresAt,
    isSimulatedDemo: true,
  };
}

export async function listDemoCompanies() {
  const companies = await Company.find({
    isDemoCompany: true,
    isArchived: false,
  })
    .select('demoPublicKey name industry location -_id')
    .sort({ name: 1 })
    .lean();

  return {
    companies: companies.map((company) => ({
      publicCompanyKey: company.demoPublicKey,
      displayName: company.name,
      industry: company.industry,
      location: company.location,
      isSimulatedDemo: true,
    })),
  };
}

async function resolveDemoCompanyByKey(publicCompanyKey, session = null) {
  const query = Company.findOne({
    demoPublicKey: publicCompanyKey,
    isDemoCompany: true,
    isArchived: false,
  }).select('_id name demoPublicKey isArchived');

  if (session) query.session(session);
  const company = await query.lean();

  if (!company) {
    throw new AppError(
      'Selected demo company was not found or is no longer active.',
      400,
      'INVALID_DEMO_COMPANY',
    );
  }
  return company;
}

async function validateCampaignAttribution({ campaignId, companyId, timestamp, session = null }) {
  if (!campaignId) {
    return { campaignId: null, campaignAttributionVerified: undefined };
  }

  const campaignQuery = Campaign.findOne({
    _id: campaignId,
    isArchived: false,
    status: 'Active',
  }).select('_id startDate endDate');
  if (session) campaignQuery.session(session);
  const campaign = await campaignQuery.lean();

  if (!campaign || timestamp < campaign.startDate || timestamp > campaign.endDate) {
    throw new AppError(
      'Campaign is not active or is outside its attribution window.',
      400,
      'INVALID_CAMPAIGN_ATTRIBUTION',
    );
  }

  if (companyId) {
    const memberQuery = CampaignAccount.exists({ campaignId: campaign._id, companyId });
    if (session) memberQuery.session(session);
    const isMember = await memberQuery;
    if (!isMember) {
      throw new AppError(
        'Demo company is not a member of the attributed campaign.',
        400,
        'INVALID_CAMPAIGN_ATTRIBUTION',
      );
    }
    return { campaignId: campaign._id, campaignAttributionVerified: true };
  }

  return { campaignId: campaign._id, campaignAttributionVerified: false };
}

export async function ingestActivity({ payload, env }) {
  verifyVisitorToken({
    visitorId: payload.visitorId,
    visitorToken: payload.visitorToken,
    secret: env.jwtSecret,
  });

  const demoCompany = payload.publicCompanyKey
    ? await resolveDemoCompanyByKey(payload.publicCompanyKey)
    : null;

  const now = new Date();
  const attribution = await validateCampaignAttribution({
    campaignId: payload.campaignId,
    companyId: demoCompany?._id ?? null,
    timestamp: now,
  });

  const cleanMetadata = {
    requestedCampaignId: payload.campaignId ? String(payload.campaignId) : '',
    requestedPublicCompanyKey: payload.publicCompanyKey
      ? String(payload.publicCompanyKey).trim().toLowerCase()
      : '',
  };
  if (payload.metadata?.enquiryName) cleanMetadata.enquiryName = payload.metadata.enquiryName;
  if (payload.metadata?.enquiryEmail) cleanMetadata.enquiryEmail = payload.metadata.enquiryEmail;
  if (payload.metadata?.enquiryPhone) cleanMetadata.enquiryPhone = payload.metadata.enquiryPhone;
  if (payload.metadata?.enquiryMessage) cleanMetadata.enquiryMessage = payload.metadata.enquiryMessage;
  if (payload.metadata?.brochureName) cleanMetadata.brochureName = payload.metadata.brochureName;
  if (payload.metadata?.referrer) cleanMetadata.referrer = payload.metadata.referrer;
  if (demoCompany) cleanMetadata.simulatedCompanyLabel = demoCompany.name;
  if (attribution.campaignAttributionVerified !== undefined) {
    cleanMetadata.campaignAttributionVerified = attribution.campaignAttributionVerified;
  }

  const incomingFingerprint = buildImmutableEventFingerprint({
    visitorId: payload.visitorId,
    sessionId: payload.sessionId,
    eventType: payload.eventType,
    visitedPage: payload.visitedPage,
    campaignId: payload.campaignId,
    publicCompanyKey: payload.publicCompanyKey,
    metadata: cleanMetadata,
  });

  // Check for existing eventId first so legitimate retries (including Repeated Visit) are handled idempotently
  const preExisting = await Activity.findOne({
    ...ACTIVITY_RECORD_FILTER,
    eventId: payload.eventId,
  }).lean();

  if (preExisting) {
    const existingFingerprint = buildImmutableEventFingerprint(preExisting);
    if (existingFingerprint !== incomingFingerprint) {
      throw new AppError(
        'eventId has already been used with a different activity payload.',
        409,
        'EVENT_ID_PAYLOAD_CONFLICT',
      );
    }

    if (
      demoCompany &&
      preExisting.companyId &&
      preExisting.companyId.toString() !== demoCompany._id.toString()
    ) {
      throw new AppError(
        'Visitor session is already associated with a different demo company.',
        409,
        'VISITOR_COMPANY_CONFLICT',
      );
    }

    if (
      preExisting.companyId &&
      (preExisting.processingStatus === 'pending_processing' ||
        preExisting.processingStatus === 'failed_retryable')
    ) {
      const recoveryResult = await scoreActivityInTransaction(preExisting._id);
      return {
        duplicate: true,
        pendingRecovery: Boolean(recoveryResult?.pendingRecovery),
        activity: sanitizeActivity(recoveryResult?.activity || preExisting),
      };
    }

    return {
      duplicate: true,
      pendingRecovery: false,
      activity: sanitizeActivity(preExisting),
    };
  }

  if (demoCompany) {
    // SAFE-01: Shared atomic visitor-to-company binding prevents concurrent ingestion/linking
    // from associating the same visitorId with conflicting companies (even with 0 prior activities).
    await ensureAtomicVisitorBinding({
      visitorId: payload.visitorId,
      companyId: demoCompany._id,
      conflictCode: 'VISITOR_COMPANY_CONFLICT',
      conflictMessage:
        'Visitor session is already associated with a different demo company. Rotate your demo session to switch companies.',
    });
  }

  // ACT-02: Do not trust arbitrary client-provided sessionId changes as evidence of a Repeated Visit.
  if (payload.eventType === 'Repeated Visit') {
    const lastActivity = await Activity.findOne({
      ...ACTIVITY_RECORD_FILTER,
      visitorId: payload.visitorId,
    })
      .sort({ timestamp: -1, createdAt: -1, _id: -1 })
      .select('sessionId timestamp')
      .lean();

    if (!lastActivity) {
      throw new AppError(
        'Repeated Visit requires an existing prior visitor activity.',
        400,
        'INVALID_REPEATED_VISIT',
      );
    }
    if (lastActivity.sessionId === payload.sessionId) {
      throw new AppError(
        'Repeated Visit requires a new sessionId after session inactivity.',
        400,
        'INVALID_REPEATED_VISIT',
      );
    }
    const elapsedMs = now.getTime() - new Date(lastActivity.timestamp).getTime();
    if (elapsedMs < REPEATED_VISIT_INACTIVITY_MS) {
      throw new AppError(
        'Repeated Visit is only eligible after 30 minutes of session inactivity.',
        400,
        'INVALID_REPEATED_VISIT',
      );
    }
  }

  let created;
  try {
    created = await Activity.create({
      recordType: 'activity',
      eventId: payload.eventId,
      companyId: demoCompany?._id ?? null,
      visitorId: payload.visitorId,
      sessionId: payload.sessionId,
      eventType: payload.eventType,
      visitedPage: payload.visitedPage,
      timestamp: now,
      campaignId: attribution.campaignId,
      identitySource: demoCompany ? 'simulated_demo_selector' : 'unlinked_anonymous',
      isSimulatedIdentity: Boolean(demoCompany),
      metadata: cleanMetadata,
      processingStatus: demoCompany ? 'pending_processing' : 'unlinked',
      scoredPoints: 0,
      processedAt: null,
    });
  } catch (err) {
    if (err?.code === 11000) {
      const existing = await Activity.findOne({
        ...ACTIVITY_RECORD_FILTER,
        eventId: payload.eventId,
      }).lean();
      if (!existing) {
        throw err;
      }

      const existingFingerprint = buildImmutableEventFingerprint(existing);
      if (existingFingerprint !== incomingFingerprint) {
        throw new AppError(
          'eventId has already been used with a different activity payload.',
          409,
          'EVENT_ID_PAYLOAD_CONFLICT',
        );
      }

      if (
        demoCompany &&
        existing.companyId &&
        existing.companyId.toString() !== demoCompany._id.toString()
      ) {
        throw new AppError(
          'Visitor session is already associated with a different demo company.',
          409,
          'VISITOR_COMPANY_CONFLICT',
        );
      }

      if (
        existing.companyId &&
        (existing.processingStatus === 'pending_processing' ||
          existing.processingStatus === 'failed_retryable')
      ) {
        const recoveryResult = await scoreActivityInTransaction(existing._id);
        return {
          duplicate: true,
          pendingRecovery: Boolean(recoveryResult?.pendingRecovery),
          activity: sanitizeActivity(recoveryResult?.activity || existing),
        };
      }

      return {
        duplicate: true,
        pendingRecovery: false,
        activity: sanitizeActivity(existing),
      };
    }
    throw err;
  }

  if (demoCompany) {
    const scoreResult = await scoreActivityInTransaction(created._id);
    return {
      duplicate: false,
      pendingRecovery: Boolean(scoreResult?.pendingRecovery),
      activity: sanitizeActivity(scoreResult?.activity || created),
    };
  }

  return {
    duplicate: false,
    pendingRecovery: false,
    activity: sanitizeActivity(created),
  };
}

export async function linkVisitorToDemoCompany({ payload, env }) {
  verifyVisitorToken({
    visitorId: payload.visitorId,
    visitorToken: payload.visitorToken,
    secret: env.jwtSecret,
  });

  const session = await mongoose.startSession();
  let result = null;
  let postCommitAlerts = [];

  try {
    await session.withTransaction(async () => {
      postCommitAlerts = [];
      const demoCompany = await resolveDemoCompanyByKey(payload.publicCompanyKey, session);

      // SAFE-01: Atomic visitor binding inside transaction prevents concurrent linking/ingestion
      // conflicts even when the visitor has zero prior activity records.
      await ensureAtomicVisitorBinding({
        visitorId: payload.visitorId,
        companyId: demoCompany._id,
        session,
        conflictCode: 'VISITOR_RELINK_FORBIDDEN',
        conflictMessage:
          'Visitor is already linked to a different demo company and cannot be relinked.',
      });

      const unlinkedActivities = await Activity.find({
        ...ACTIVITY_RECORD_FILTER,
        visitorId: payload.visitorId,
        companyId: null,
        processingStatus: 'unlinked',
      }).session(session);

      let linkedCount = 0;
      const linkedActivityDocs = [];

      for (const act of unlinkedActivities) {
        let nextCampaignId = act.campaignId;
        let campaignVerified = act.metadata?.campaignAttributionVerified;

        if (act.campaignId) {
          try {
            const checked = await validateCampaignAttribution({
              campaignId: act.campaignId,
              companyId: demoCompany._id,
              timestamp: act.timestamp || new Date(),
              session,
            });
            nextCampaignId = checked.campaignId;
            campaignVerified = checked.campaignAttributionVerified;
          } catch {
            nextCampaignId = null;
            campaignVerified = false;
          }
        }

        const updateFields = {
          companyId: demoCompany._id,
          processingStatus: 'pending_processing',
          identitySource: 'demo_association_form',
          isSimulatedIdentity: true,
          campaignId: nextCampaignId,
          'metadata.simulatedCompanyLabel': demoCompany.name,
        };
        if (campaignVerified !== undefined) {
          updateFields['metadata.campaignAttributionVerified'] = campaignVerified;
        }

        const updated = await Activity.updateOne(
          { _id: act._id, ...ACTIVITY_RECORD_FILTER, companyId: null, processingStatus: 'unlinked' },
          { $set: updateFields },
          { session },
        );
        if ((updated.modifiedCount || 0) > 0) {
          linkedCount += 1;
          linkedActivityDocs.push({
            ...act.toObject(),
            campaignId: nextCampaignId,
          });
        }
      }

      let nextIntentScore = null;
      let nextIntentLevel = null;

      if (linkedCount > 0) {
        const comp = await Company.findOne({ _id: demoCompany._id, isArchived: false }).session(session);
        if (comp) {
          const now = new Date();
          const completedBefore = await Activity.find({
            ...ACTIVITY_RECORD_FILTER,
            companyId: comp._id,
            processingStatus: 'completed',
          })
            .select('_id eventType')
            .session(session)
            .lean();

          const { intentScore, intentLevel, intentBreakdown } = computeIntentBreakdown(
            [...completedBefore, ...linkedActivityDocs],
            now,
          );
          const prevScore = comp.intentScore ?? 0;

          await Company.updateOne(
            { _id: comp._id, isArchived: false },
            { $set: { intentScore, intentLevel, intentBreakdown } },
            { session },
          );

          const highIntentAlerts = await persistHighIntentNotificationsInTx({
            company: comp,
            prevScore,
            nextScore: intentScore,
            nextLevel: intentLevel,
            session,
          });
          if (highIntentAlerts.length > 0) {
            postCommitAlerts.push(...highIntentAlerts);
          }

          for (const act of linkedActivityDocs) {
            const pts = getPointsForEventType(act.eventType);
            await Activity.updateOne(
              {
                _id: act._id,
                ...ACTIVITY_RECORD_FILTER,
                processingStatus: 'pending_processing',
              },
              {
                $set: {
                  processingStatus: 'completed',
                  scoredPoints: pts,
                  processedAt: now,
                  lastProcessingError: '',
                },
                $inc: { processingAttempts: 1 },
              },
              { session },
            );

            if (act.eventType === 'Contact Form Submission' && act.campaignId) {
              const evalResult = await evaluateCampaignTarget({
                campaignId: act.campaignId,
                session,
              });
              if (evalResult?.createdNotifications?.length) {
                postCommitAlerts.push(...evalResult.createdNotifications);
              }
            }
          }

          nextIntentScore = intentScore;
          nextIntentLevel = intentLevel;
        }
      }

      result = {
        linkedCount,
        processingStatus: linkedCount > 0 ? 'completed' : 'unlinked',
        publicCompanyKey: demoCompany.demoPublicKey,
        displayName: demoCompany.name,
        isSimulatedIdentity: true,
        ...(nextIntentScore !== null ? { intentScore: nextIntentScore, intentLevel: nextIntentLevel } : {}),
      };
    });

    if (postCommitAlerts.length > 0) {
      await emitPersistedNotifications(postCommitAlerts);
    }
  } finally {
    await session.endSession();
  }

  return result;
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

export async function listActivities({ actor, query }) {
  if (isMarketingManager(actor)) {
    throw new AppError(
      'Marketing Managers do not have access to company activity timelines.',
      403,
      'FORBIDDEN_ROLE',
    );
  }

  const teamRepIds = isSalesManager(actor)
    ? await getManagerTeamRepIds(User, actor._id)
    : [];

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const filter = { ...ACTIVITY_RECORD_FILTER };

  if (query.companyId) {
    const company = await Company.findById(query.companyId)
      .select('_id isArchived assignedTo')
      .lean();
    if (!company || (company.isArchived && !isAdmin(actor))) {
      throw new AppError('Company not found.', 404, 'COMPANY_NOT_FOUND');
    }
    if (!isCompanyInScope(actor, company, teamRepIds)) {
      throw new AppError(
        'You do not have permission to view activities for this company.',
        403,
        'FORBIDDEN_SCOPE',
      );
    }
    filter.companyId = company._id;
  } else {
    const scopeFilter = buildCompanyReadScope(actor, teamRepIds);
    if (!isAdmin(actor)) {
      scopeFilter.isArchived = false;
    }
    const accessibleIds = await Company.find(scopeFilter).distinct('_id');
    filter.companyId = { $in: accessibleIds };
  }

  if (query.eventType) filter.eventType = query.eventType;
  if (query.sessionId) filter.sessionId = query.sessionId;

  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .sort({ timestamp: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Activity.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    activities: activities.map(sanitizeActivity),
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
