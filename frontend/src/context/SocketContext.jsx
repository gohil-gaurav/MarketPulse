import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SocketContext } from '@/context/socketContextValue';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/services/notificationService';
import { createNotificationSocket } from '@/services/socket';
import { getStoredToken } from '@/utils/authSession';

export function SocketProvider({ children }) {
  const { user, clearSession } = useAuth();
  const { addToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [connectionState, setConnectionState] = useState('disconnected');
  const [error, setError] = useState('');

  const socketRef = useRef(null);
  const seenIdsRef = useRef(new Set());

  const reconcileNotifications = useCallback(async () => {
    if (!getStoredToken()) return;
    setLoading(true);
    setError('');
    try {
      const res = await listNotifications({ page: 1, limit: 20 });
      const items = res?.data?.notifications || [];
      const nextUnread = res?.meta?.unreadCount ?? 0;

      const seen = new Set();
      for (const item of items) {
        if (item?.id) seen.add(item.id);
      }
      seenIdsRef.current = seen;
      setNotifications(items);
      setUnreadCount(nextUnread);
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!user || !token) {
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      seenIdsRef.current = new Set();
      let cancelled = false;
      Promise.resolve().then(() => {
        if (cancelled) return;
        setNotifications([]);
        setUnreadCount(0);
        setConnectionState('disconnected');
        setError('');
      });
      return () => {
        cancelled = true;
      };
    }

    let cancelled = false;
    const socket = createNotificationSocket(token);
    socketRef.current = socket;
    Promise.resolve().then(() => {
      if (!cancelled) {
        setConnectionState('connecting');
      }
    });

    const handleConnect = () => {
      if (cancelled) return;
      setConnectionState('connected');
      setError('');
      void reconcileNotifications();
    };

    const handleDisconnect = () => {
      if (cancelled) return;
      setConnectionState('disconnected');
    };

    const handleConnectError = (err) => {
      if (cancelled) return;
      if (err?.message === 'UNAUTHORIZED') {
        setConnectionState('unauthorized');
        socket.disconnect();
        clearSession();
        return;
      }
      setConnectionState('error');
      setError('Real-time connection interrupted. Reconnecting...');
    };

    const handleAuthExpired = () => {
      if (cancelled) return;
      setConnectionState('unauthorized');
      socket.disconnect();
      clearSession();
    };

    const handleNewNotification = (payload) => {
      if (cancelled || !payload) return;
      const stableId = payload.id || payload._id;
      if (!stableId || seenIdsRef.current.has(stableId)) {
        return;
      }
      seenIdsRef.current.add(stableId);
      const normalized = { ...payload, id: stableId };

      setNotifications((prev) => [normalized, ...prev.filter((n) => n.id !== stableId)].slice(0, 50));
      if (!normalized.isRead) {
        setUnreadCount((prev) => prev + 1);
      }

      addToast({
        title: normalized.title || 'New Notification',
        description: normalized.message,
        tone: 'info',
      });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('auth:expired', handleAuthExpired);
    socket.on('notification:new', handleNewNotification);

    // Initial REST fetch immediately on mount
    Promise.resolve().then(() => {
      if (!cancelled) {
        void reconcileNotifications();
      }
    });

    return () => {
      cancelled = true;
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('auth:expired', handleAuthExpired);
      socket.off('notification:new', handleNewNotification);
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [user, clearSession, reconcileNotifications, addToast]);

  const markAsRead = useCallback(async (id) => {
    const res = await markNotificationRead(id);
    const updated = res?.data?.notification;
    let decremented = false;
    setNotifications((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          if (!item.isRead) decremented = true;
          return updated || { ...item, isRead: true, readAt: new Date().toISOString() };
        }
        return item;
      }),
    );
    if (decremented) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    return updated;
  }, []);

  const markAllAsRead = useCallback(async () => {
    const res = await markAllNotificationsRead();
    setNotifications((prev) =>
      prev.map((item) =>
        item.isRead ? item : { ...item, isRead: true, readAt: new Date().toISOString() },
      ),
    );
    setUnreadCount(0);
    return res?.data;
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      connectionState,
      error,
      reconcileNotifications,
      markAsRead,
      markAllAsRead,
    }),
    [
      notifications,
      unreadCount,
      loading,
      connectionState,
      error,
      reconcileNotifications,
      markAsRead,
      markAllAsRead,
    ],
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}
