import { User, USER_RECORD_FILTER } from '../models/index.js';
import { logger } from '../utils/logger.js';
import { getSocketServer } from './index.js';

export function serializeNotificationForSocket(doc) {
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
 * Emits persisted notifications only to currently active, unexpired, non-revoked
 * socket sessions (SAFE-04). Never emits inside a database transaction and never
 * throws to callers if socket delivery fails.
 */
export async function emitPersistedNotifications(notifications = []) {
  const io = getSocketServer();
  if (!io || !Array.isArray(notifications) || notifications.length === 0) {
    return;
  }

  try {
    const byRecipient = new Map();
    for (const notif of notifications) {
      if (!notif || !notif.recipientId) continue;
      const rid = notif.recipientId.toString();
      if (!byRecipient.has(rid)) byRecipient.set(rid, []);
      byRecipient.get(rid).push(notif);
    }

    const now = Date.now();

    for (const [recipientId, recipientNotifs] of byRecipient.entries()) {
      const userRoom = `user:${recipientId}`;
      const connectedSockets = await io.in(userRoom).fetchSockets();
      if (connectedSockets.length === 0) {
        continue;
      }

      const user = await User.findOne({
        _id: recipientId,
        ...USER_RECORD_FILTER,
        isActive: true,
      })
        .select('sessions')
        .lean();

      const validSessionIds = new Set(
        (user?.sessions || [])
          .filter((s) => new Date(s.expiresAt).getTime() > now)
          .map((s) => s.sessionId),
      );

      for (const sock of connectedSockets) {
        const sockSessionId = sock.data?.auth?.sessionId;
        if (!sockSessionId || !validSessionIds.has(sockSessionId)) {
          // Evict stale/revoked/expired socket immediately before emitting (SAFE-04)
          sock.emit('auth:expired', { code: 'SESSION_REVOKED' });
          sock.disconnect(true);
          continue;
        }

        for (const notif of recipientNotifs) {
          sock.emit('notification:new', serializeNotificationForSocket(notif));
        }
      }
    }
  } catch (error) {
    logger.warn('Socket.IO notification emission failed; MongoDB persistence preserved', {
      error: error?.message || String(error),
    });
  }
}
