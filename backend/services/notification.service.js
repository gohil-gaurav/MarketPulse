import { Notification, User, USER_RECORD_FILTER } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { emitPersistedNotifications } from '../sockets/notification.emitter.js';

export function serializeNotification(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    _id: doc._id.toString(),
    recipientId: doc.recipientId.toString(),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    entityType: doc.entityType,
    entityId: doc.entityId.toString(),
    isRead: Boolean(doc.isRead),
    readAt: doc.readAt || null,
    createdAt: doc.createdAt,
  };
}

/**
 * Idempotently persists a notification inside an existing MongoDB transaction.
 * Returns { doc, created } so callers can emit strictly after TX commit.
 */
export async function persistNotificationInTx({
  recipientId,
  type,
  title,
  message,
  entityType,
  entityId,
  dedupeKey,
  session,
}) {
  const result = await Notification.findOneAndUpdate(
    { dedupeKey },
    {
      $setOnInsert: {
        recipientId,
        type,
        title,
        message,
        entityType,
        entityId,
        dedupeKey,
        isRead: false,
        readAt: null,
      },
    },
    {
      upsert: true,
      returnDocument: 'after',
      includeResultMetadata: true,
      session,
    },
  );

  const created = Boolean(result?.lastErrorObject?.upserted);
  return {
    doc: result?.value ? result.value.toObject?.() || result.value : null,
    created,
  };
}

/**
 * Persists a notification first, then emits via Socket.IO outside any TX.
 * Socket failures never roll back or throw over persisted DB history.
 */
export async function persistAndEmitNotification({
  recipientId,
  type,
  title,
  message,
  entityType,
  entityId,
  dedupeKey,
}) {
  const result = await Notification.findOneAndUpdate(
    { dedupeKey },
    {
      $setOnInsert: {
        recipientId,
        type,
        title,
        message,
        entityType,
        entityId,
        dedupeKey,
        isRead: false,
        readAt: null,
      },
    },
    {
      upsert: true,
      returnDocument: 'after',
      includeResultMetadata: true,
    },
  );

  const created = Boolean(result?.lastErrorObject?.upserted);
  const doc = result?.value ? result.value.toObject?.() || result.value : null;

  if (created && doc) {
    await emitPersistedNotifications([doc]);
  }

  return { doc, created };
}

/**
 * Resolves authorized active recipients for a lead status change:
 * assigned Sales Rep + their managerId Sales Manager (excluding acting user).
 */
export async function resolveLeadStatusRecipients({ assignedTo, actorId, session = null }) {
  if (!assignedTo) return [];

  const assigneeQuery = User.findOne({
    _id: assignedTo,
    ...USER_RECORD_FILTER,
    isActive: true,
  }).select('_id managerId');
  if (session) assigneeQuery.session(session);
  const assignee = await assigneeQuery.lean();
  if (!assignee) return [];

  const candidates = new Set([assignee._id.toString()]);

  if (assignee.managerId) {
    const managerQuery = User.findOne({
      _id: assignee.managerId,
      ...USER_RECORD_FILTER,
      role: 'Sales Manager',
      isActive: true,
    }).select('_id');
    if (session) managerQuery.session(session);
    const manager = await managerQuery.lean();
    if (manager) {
      candidates.add(manager._id.toString());
    }
  }

  const actorStr = actorId ? actorId.toString() : null;
  if (actorStr) {
    candidates.delete(actorStr);
  }

  return Array.from(candidates);
}

export async function listNotifications({ actor, query = {} }) {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 50);
  const skip = (page - 1) * limit;

  const filter = { recipientId: actor._id };
  if (query.unreadOnly === 'true') {
    filter.isRead = false;
  }

  const [docs, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipientId: actor._id, isRead: false }),
  ]);

  return {
    notifications: docs.map(serializeNotification),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
      unreadCount,
    },
  };
}

export async function markNotificationRead({ actor, notificationId }) {
  const now = new Date();
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientId: actor._id },
    [
      {
        $set: {
          isRead: true,
          readAt: { $ifNull: ['$readAt', now] },
        },
      },
    ],
    { returnDocument: 'after', updatePipeline: true },
  ).lean();

  if (!updated) {
    throw new AppError('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND');
  }

  return serializeNotification(updated);
}

export async function markAllNotificationsRead({ actor }) {
  const now = new Date();
  const result = await Notification.updateMany(
    { recipientId: actor._id, isRead: false },
    { $set: { isRead: true, readAt: now } },
  );

  return { modifiedCount: result.modifiedCount ?? 0 };
}
