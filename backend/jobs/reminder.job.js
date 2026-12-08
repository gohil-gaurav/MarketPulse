import {
  DEFAULT_REMINDER_WINDOW_HOURS,
  REMINDER_WINDOW_MAX_HOURS,
  REMINDER_WINDOW_MIN_HOURS,
} from '../config/constants.js';
import {
  Lead,
  SYSTEM_SETTINGS_FILTER,
  Task,
  User,
  USER_RECORD_FILTER,
} from '../models/index.js';
import { persistAndEmitNotification } from '../services/notification.service.js';
import { logger } from '../utils/logger.js';

const DEFAULT_SWEEP_INTERVAL_MS = 15 * 60 * 1000;
const DEFAULT_BATCH_LIMIT = 200;

let isSweeping = false;

async function resolveReminderWindowHours() {
  const settings = await User.findOne(SYSTEM_SETTINGS_FILTER)
    .select('systemSettings.reminderWindowHours')
    .lean();
  const configured = Number(settings?.systemSettings?.reminderWindowHours);
  if (!Number.isInteger(configured)) {
    return DEFAULT_REMINDER_WINDOW_HOURS;
  }
  return Math.min(
    Math.max(configured, REMINDER_WINDOW_MIN_HOURS),
    REMINDER_WINDOW_MAX_HOURS,
  );
}

/**
 * Sweeps eligible uncompleted Tasks and open Lead follow-ups due within the
 * configured reminder window (or missed during server downtime per SAFE-06).
 * Deterministic dedupeKey prevents duplicate alerts across catch-up/retries
 * while allowing fresh reminders when due dates are rescheduled.
 */
export async function runReminderSweep({
  now = new Date(),
  batchLimit = DEFAULT_BATCH_LIMIT,
} = {}) {
  if (isSweeping) {
    return {
      skipped: true,
      reason: 'sweep_in_progress',
      tasksChecked: 0,
      leadsChecked: 0,
      notificationsCreated: 0,
    };
  }

  isSweeping = true;
  let tasksChecked = 0;
  let leadsChecked = 0;
  let notificationsCreated = 0;

  try {
    const windowHours = await resolveReminderWindowHours();
    const referenceTime = now instanceof Date ? now : new Date(now);
    const windowEnd = new Date(referenceTime.getTime() + windowHours * 3_600_000);

    const [activeUsers] = await Promise.all([
      User.find({
        ...USER_RECORD_FILTER,
        isActive: true,
      })
        .select('_id')
        .lean(),
    ]);
    const activeUserSet = new Set(activeUsers.map((u) => u._id.toString()));

    // REM-01 / SAFE-06: Cursor-based bounded batches prevent starvation of newer
    // eligible records behind >batchLimit already-notified or inactive-user records.
    let taskCursor = null;
    while (true) {
      const taskQuery = {
        status: { $ne: 'Completed' },
        dueDate: taskCursor ? { $lte: windowEnd } : { $lte: windowEnd },
      };
      if (taskCursor) {
        taskQuery.$or = [
          { dueDate: { $gt: taskCursor.dueDate } },
          { dueDate: taskCursor.dueDate, _id: { $gt: taskCursor._id } },
        ];
      }

      const dueTasks = await Task.find(taskQuery)
        .select('_id title assignedTo dueDate status')
        .sort({ dueDate: 1, _id: 1 })
        .limit(batchLimit)
        .lean();

      if (dueTasks.length === 0) break;
      tasksChecked += dueTasks.length;

      for (const task of dueTasks) {
        const recipientId = task.assignedTo?.toString();
        if (!recipientId || !activeUserSet.has(recipientId)) continue;

        const dueIso = new Date(task.dueDate).toISOString();
        const isMissed = new Date(task.dueDate).getTime() <= referenceTime.getTime();
        const dedupeKey = `task_due:${task._id}:${dueIso}:${recipientId}`;

        const { created } = await persistAndEmitNotification({
          recipientId,
          type: 'TASK_DUE_SOON',
          title: isMissed ? 'Task Follow-Up Overdue' : 'Task Due Soon',
          message: isMissed
            ? `Task "${task.title}" passed its due date (${dueIso}).`
            : `Task "${task.title}" is due within ${windowHours}h (${dueIso}).`,
          entityType: 'Task',
          entityId: task._id,
          dedupeKey,
        });

        if (created) notificationsCreated += 1;
      }

      if (dueTasks.length < batchLimit) break;
      const lastTask = dueTasks[dueTasks.length - 1];
      taskCursor = { dueDate: lastTask.dueDate, _id: lastTask._id };
    }

    let leadCursor = null;
    while (true) {
      const leadQuery = {
        status: { $nin: ['Converted', 'Lost'] },
        nextFollowUpAt: { $ne: null, $lte: windowEnd },
      };
      if (leadCursor) {
        leadQuery.$or = [
          { nextFollowUpAt: { $gt: leadCursor.nextFollowUpAt } },
          { nextFollowUpAt: leadCursor.nextFollowUpAt, _id: { $gt: leadCursor._id } },
        ];
      }

      const dueLeads = await Lead.find(leadQuery)
        .select('_id title assignedTo nextFollowUpAt status')
        .sort({ nextFollowUpAt: 1, _id: 1 })
        .limit(batchLimit)
        .lean();

      if (dueLeads.length === 0) break;
      leadsChecked += dueLeads.length;

      for (const lead of dueLeads) {
        const recipientId = lead.assignedTo?.toString();
        if (!recipientId || !activeUserSet.has(recipientId)) continue;

        const followUpIso = new Date(lead.nextFollowUpAt).toISOString();
        const isMissed = new Date(lead.nextFollowUpAt).getTime() <= referenceTime.getTime();
        const dedupeKey = `lead_followup_due:${lead._id}:${followUpIso}:${recipientId}`;

        const { created } = await persistAndEmitNotification({
          recipientId,
          type: 'TASK_DUE_SOON',
          title: isMissed ? 'Lead Follow-Up Overdue' : 'Lead Follow-Up Due Soon',
          message: isMissed
            ? `Follow-up for lead "${lead.title}" passed its scheduled time (${followUpIso}).`
            : `Follow-up for lead "${lead.title}" is due within ${windowHours}h (${followUpIso}).`,
          entityType: 'Lead',
          entityId: lead._id,
          dedupeKey,
        });

        if (created) notificationsCreated += 1;
      }

      if (dueLeads.length < batchLimit) break;
      const lastLead = dueLeads[dueLeads.length - 1];
      leadCursor = { nextFollowUpAt: lastLead.nextFollowUpAt, _id: lastLead._id };
    }

    return {
      skipped: false,
      windowHours,
      tasksChecked,
      leadsChecked,
      notificationsCreated,
    };
  } finally {
    isSweeping = false;
  }
}

export function startReminderJob({ intervalMs = DEFAULT_SWEEP_INTERVAL_MS } = {}) {
  let stopped = false;

  // Immediate startup catch-up sweep (SAFE-06)
  void runReminderSweep().catch((error) => {
    logger.error('Startup reminder catch-up sweep failed', {
      error: error?.message || String(error),
    });
  });

  const timer = setInterval(() => {
    if (stopped) return;
    void runReminderSweep().catch((error) => {
      logger.error('Periodic reminder sweep failed', {
        error: error?.message || String(error),
      });
    });
  }, intervalMs);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  return {
    stop() {
      stopped = true;
      clearInterval(timer);
    },
  };
}
