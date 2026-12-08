import mongoose from 'mongoose';
import {
  BASELINE_INTENT_SCORING_RULES,
  INTENT_EVENT_WEIGHTS,
} from '../config/constants.js';
import {
  Activity,
  ACTIVITY_RECORD_FILTER,
  Company,
  User,
  USER_RECORD_FILTER,
} from '../models/index.js';
import AppError from '../utils/AppError.js';
import { logger } from '../utils/logger.js';
import { emitPersistedNotifications } from '../sockets/notification.emitter.js';
import { evaluateCampaignTarget } from './campaign.service.js';
import { persistNotificationInTx } from './notification.service.js';

const BREAKDOWN_KEY_BY_EVENT = Object.freeze({
  'Homepage Visit': 'homepageVisits',
  'Product Page Visit': 'productVisits',
  'Pricing Page Visit': 'pricingVisits',
  'Brochure Download': 'brochureDownloads',
  'Contact Form Submission': 'contactSubmissions',
  'Repeated Visit': 'repeatedVisits',
});

export function getPointsForEventType(eventType) {
  if (!Object.prototype.hasOwnProperty.call(INTENT_EVENT_WEIGHTS, eventType)) {
    throw new AppError(`Unknown activity event type: ${eventType}`, 400, 'INVALID_EVENT_TYPE');
  }
  return INTENT_EVENT_WEIGHTS[eventType];
}

export function classifyIntentScore(score) {
  const numeric = Number(score) || 0;
  if (numeric >= 70) return 'High Intent';
  if (numeric >= 40) return 'Medium Intent';
  return 'Low Intent';
}

export function computeIntentBreakdown(activities = [], calculatedAt = new Date()) {
  const breakdown = {
    homepageVisits: 0,
    productVisits: 0,
    pricingVisits: 0,
    brochureDownloads: 0,
    contactSubmissions: 0,
    repeatedVisits: 0,
    rawPoints: 0,
    cappedPoints: 0,
    lastCalculatedAt: calculatedAt,
  };

  for (const act of activities) {
    const key = BREAKDOWN_KEY_BY_EVENT[act.eventType];
    if (!key) continue;
    breakdown[key] += 1;
    breakdown.rawPoints += getPointsForEventType(act.eventType);
  }

  breakdown.cappedPoints = Math.min(BASELINE_INTENT_SCORING_RULES.cap, breakdown.rawPoints);

  return {
    intentScore: breakdown.cappedPoints,
    intentLevel: classifyIntentScore(breakdown.cappedPoints),
    intentBreakdown: breakdown,
  };
}

export async function resolveHighIntentRecipients(company, session = null) {
  const recipientIds = new Set();

  if (company.assignedTo) {
    const repQuery = User.findOne({
      ...USER_RECORD_FILTER,
      _id: company.assignedTo,
      isActive: true,
    }).select('_id managerId role');
    if (session) repQuery.session(session);
    const rep = await repQuery.lean();

    if (rep) {
      recipientIds.add(rep._id.toString());
      if (rep.managerId) {
        const mgrQuery = User.findOne({
          ...USER_RECORD_FILTER,
          _id: rep.managerId,
          isActive: true,
          role: 'Sales Manager',
        }).select('_id');
        if (session) mgrQuery.session(session);
        const mgr = await mgrQuery.lean();
        if (mgr) recipientIds.add(mgr._id.toString());
      }
    }
  }

  // Unassigned (or inactive assignee fallback): active Admins + Sales Managers
  if (recipientIds.size === 0) {
    const fallbackQuery = User.find({
      ...USER_RECORD_FILTER,
      isActive: true,
      role: { $in: ['Admin', 'Sales Manager'] },
    }).select('_id');
    if (session) fallbackQuery.session(session);
    const adminsAndManagers = await fallbackQuery.lean();
    for (const u of adminsAndManagers) {
      recipientIds.add(u._id.toString());
    }
  }

  return Array.from(recipientIds);
}

export async function persistHighIntentNotificationsInTx({
  company,
  prevScore,
  nextScore,
  nextLevel,
  session,
}) {
  if (!(prevScore < 70 && nextScore >= 70)) {
    return [];
  }

  const recipientIds = await resolveHighIntentRecipients(company, session);
  const newlyCreatedAlerts = [];

  for (const recipientId of recipientIds) {
    const dedupeKey = `high_intent:${company._id}:above70:${recipientId}`;
    const { doc, created } = await persistNotificationInTx({
      recipientId,
      type: 'HIGH_INTENT_COMPANY',
      title: 'High-Intent Account Identified',
      message: `${company.name} reached an intent score of ${nextScore}/100 (${nextLevel}).`,
      entityType: 'Company',
      entityId: company._id,
      dedupeKey,
      session,
    });

    if (created && doc) {
      newlyCreatedAlerts.push(doc);
    }
  }

  return newlyCreatedAlerts;
}

/**
 * Scores a single persisted activity inside a MongoDB multi-document transaction.
 * No silent nontransactional fallback is permitted (DEC-036 / VER-02).
 */
export async function scoreActivityInTransaction(
  activityId,
  { beforeCommitHook = null, beforeFailureMarkHook = null } = {},
) {
  const session = await mongoose.startSession();
  let txResult = null;

  try {
    await session.withTransaction(async () => {
      txResult = null;
      const act = await Activity.findOne({
        _id: activityId,
        ...ACTIVITY_RECORD_FILTER,
      }).session(session);

      if (!act) {
        txResult = {
          notFound: true,
          pendingRecovery: false,
          activity: null,
          newlyCreatedAlerts: [],
        };
        return;
      }

      if (act.processingStatus === 'completed') {
        txResult = {
          alreadyCompleted: true,
          pendingRecovery: false,
          activity: act.toObject(),
          newlyCreatedAlerts: [],
        };
        return;
      }

      if (!act.companyId || act.processingStatus === 'unlinked') {
        txResult = {
          unlinked: true,
          pendingRecovery: false,
          activity: act.toObject(),
          newlyCreatedAlerts: [],
        };
        return;
      }

      const comp = await Company.findOne({
        _id: act.companyId,
        isArchived: false,
      }).session(session);

      if (!comp) {
        const failedArchived = await Activity.findOneAndUpdate(
          {
            _id: act._id,
            ...ACTIVITY_RECORD_FILTER,
            processingStatus: { $in: ['pending_processing', 'failed_retryable'] },
          },
          {
            $set: {
              processingStatus: 'failed_retryable',
              lastProcessingError: 'Associated company is archived or not found.',
            },
            $inc: { processingAttempts: 1 },
          },
          { returnDocument: 'after', session },
        ).lean();

        txResult = {
          archivedCompany: true,
          pendingRecovery: false,
          activity: failedArchived || act.toObject(),
          newlyCreatedAlerts: [],
        };
        return;
      }

      const now = new Date();
      const points = getPointsForEventType(act.eventType);

      const eligibleActivities = await Activity.find({
        ...ACTIVITY_RECORD_FILTER,
        companyId: comp._id,
        $or: [{ processingStatus: 'completed' }, { _id: act._id }],
      })
        .select('_id eventType')
        .session(session)
        .lean();

      const { intentScore, intentLevel, intentBreakdown } = computeIntentBreakdown(
        eligibleActivities,
        now,
      );
      const prevScore = comp.intentScore ?? 0;

      await Company.updateOne(
        { _id: comp._id, isArchived: false },
        {
          $set: {
            intentScore,
            intentLevel,
            intentBreakdown,
          },
        },
        { session },
      );

      const newlyCreatedAlerts = await persistHighIntentNotificationsInTx({
        company: comp,
        prevScore,
        nextScore: intentScore,
        nextLevel: intentLevel,
        session,
      });

      const updatedActivity = await Activity.findOneAndUpdate(
        {
          _id: act._id,
          ...ACTIVITY_RECORD_FILTER,
          processingStatus: { $in: ['pending_processing', 'failed_retryable'] },
        },
        {
          $set: {
            processingStatus: 'completed',
            scoredPoints: points,
            processedAt: now,
            lastProcessingError: '',
          },
          $inc: { processingAttempts: 1 },
        },
        { returnDocument: 'after', session },
      ).lean();

      let campaignAlerts = [];
      if (act.eventType === 'Contact Form Submission' && act.campaignId) {
        const evalResult = await evaluateCampaignTarget({ campaignId: act.campaignId, session });
        if (evalResult?.createdNotifications?.length) {
          campaignAlerts = evalResult.createdNotifications;
        }
      }

      if (process.env.NODE_ENV === 'test' && typeof beforeCommitHook === 'function') {
        await beforeCommitHook({ session, activity: updatedActivity, intentScore });
      }

      txResult = {
        alreadyCompleted: false,
        pendingRecovery: false,
        activity: updatedActivity,
        intentScore,
        intentLevel,
        intentBreakdown,
        newlyCreatedAlerts: [...newlyCreatedAlerts, ...campaignAlerts],
      };
    });

    if (txResult?.newlyCreatedAlerts?.length > 0) {
      await emitPersistedNotifications(txResult.newlyCreatedAlerts);
    }

    return txResult;
  } catch (txErr) {
    // SAFE-03: A failed transaction handler must NEVER overwrite an activity already completed by another worker.
    const safeError = String(txErr?.message || 'Intent scoring transaction failed.').slice(0, 500);
    logger.warn('Intent scoring transaction failed; applying SAFE-03 guarded failure state', {
      activityId: activityId?.toString?.() || String(activityId),
      error: safeError,
    });

    if (process.env.NODE_ENV === 'test' && typeof beforeFailureMarkHook === 'function') {
      await beforeFailureMarkHook({ activityId, error: txErr });
    }

    const guardedFailure = await Activity.findOneAndUpdate(
      {
        _id: activityId,
        ...ACTIVITY_RECORD_FILTER,
        processingStatus: { $in: ['pending_processing', 'failed_retryable'] },
      },
      {
        $set: {
          processingStatus: 'failed_retryable',
          lastProcessingError: safeError,
        },
        $inc: { processingAttempts: 1 },
      },
      { returnDocument: 'after' },
    ).lean();

    if (!guardedFailure) {
      const existing = await Activity.findOne({
        _id: activityId,
        ...ACTIVITY_RECORD_FILTER,
      }).lean();
      if (existing?.processingStatus === 'completed') {
        return {
          alreadyCompleted: true,
          pendingRecovery: false,
          activity: existing,
          newlyCreatedAlerts: [],
        };
      }
    }

    return {
      alreadyCompleted: false,
      pendingRecovery: true,
      activity: guardedFailure,
      newlyCreatedAlerts: [],
      error: safeError,
    };
  } finally {
    await session.endSession();
  }
}
