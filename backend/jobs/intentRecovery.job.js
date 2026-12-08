import { Activity, ACTIVITY_RECORD_FILTER, Company } from '../models/index.js';
import { scoreActivityInTransaction } from '../services/intent.service.js';
import { logger } from '../utils/logger.js';

const DEFAULT_RECOVERY_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const DEFAULT_BATCH_LIMIT = 50;

let isSweepRunning = false;

export async function runIntentRecoverySweep({ limit = DEFAULT_BATCH_LIMIT } = {}) {
  if (isSweepRunning) {
    return { skipped: true, scanned: 0, recovered: 0, alreadyCompleted: 0, failed: 0 };
  }

  isSweepRunning = true;
  const summary = {
    skipped: false,
    scanned: 0,
    recovered: 0,
    alreadyCompleted: 0,
    failed: 0,
  };

  try {
    // SCORE-03 + SCORE-05: Exclude visitor_binding records and permanently ineligible
    // (archived/missing company) activities before applying the batch limit, and prioritize
    // lower-attempt activities so repeated failures never starve eligible work.
    const pendingActivities = await Activity.aggregate([
      {
        $match: {
          ...ACTIVITY_RECORD_FILTER,
          companyId: { $ne: null },
          processingStatus: { $in: ['pending_processing', 'failed_retryable'] },
        },
      },
      {
        $lookup: {
          from: Company.collection.name,
          let: { cid: '$companyId' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [{ $eq: ['$_id', '$$cid'] }, { $eq: ['$isArchived', false] }],
                },
              },
            },
            { $project: { _id: 1 } },
          ],
          as: 'activeCompany',
        },
      },
      { $match: { 'activeCompany.0': { $exists: true } } },
      { $sort: { processingAttempts: 1, createdAt: 1, _id: 1 } },
      { $limit: limit },
      { $project: { _id: 1 } },
    ]);

    summary.scanned = pendingActivities.length;

    for (const item of pendingActivities) {
      const res = await scoreActivityInTransaction(item._id);
      if (res?.alreadyCompleted) {
        summary.alreadyCompleted += 1;
      } else if (res?.activity?.processingStatus === 'completed') {
        summary.recovered += 1;
      } else {
        summary.failed += 1;
      }
    }

    if (summary.scanned > 0) {
      logger.info('Intent recovery sweep completed', summary);
    }

    return summary;
  } catch (err) {
    logger.error('Intent recovery sweep encountered an error', { error: err?.message });
    return { ...summary, error: err?.message || 'Recovery sweep failed' };
  } finally {
    isSweepRunning = false;
  }
}

export function startIntentRecoveryJob({ intervalMs = DEFAULT_RECOVERY_INTERVAL_MS } = {}) {
  // Startup recovery sweep
  runIntentRecoverySweep().catch((err) => {
    logger.error('Startup intent recovery sweep failed', { error: err?.message });
  });

  const timer = setInterval(() => {
    runIntentRecoverySweep().catch((err) => {
      logger.error('Scheduled intent recovery sweep failed', { error: err?.message });
    });
  }, intervalMs);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  return {
    stop() {
      clearInterval(timer);
    },
  };
}
