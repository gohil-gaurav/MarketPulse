import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCheck, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Skeleton } from '@/components/common/Skeleton';
import {
  getNotificationTypeMeta,
  resolveNotificationTargetPath,
} from '@/features/notifications/notificationMeta';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { listNotifications } from '@/services/notificationService';
import { formatISTDateTime } from '@/utils/formatters';

export function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    unreadCount,
    connectionState,
    reconcileNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submittingAll, setSubmittingAll] = useState(false);
  const [error, setError] = useState('');

  const fetchPage = useCallback(async (targetPage = 1, onlyUnread = false) => {
    setLoading(true);
    setError('');
    try {
      const res = await listNotifications({
        page: targetPage,
        limit: 20,
        ...(onlyUnread ? { unreadOnly: 'true' } : {}),
      });
      setItems(res?.data?.notifications || []);
      setPage(res?.meta?.page || 1);
      setTotalPages(res?.meta?.totalPages || 1);
      setTotal(res?.meta?.total || 0);
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      void fetchPage(page, unreadOnly);
    });
  }, [page, unreadOnly, fetchPage]);

  const handleMarkRead = async (notif) => {
    try {
      const updated = await markAsRead(notif.id);
      setItems((prev) =>
        prev.map((item) =>
          item.id === notif.id ? updated || { ...item, isRead: true } : item,
        ),
      );
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    setSubmittingAll(true);
    setError('');
    try {
      await markAllAsRead();
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to mark all notifications as read.');
    } finally {
      setSubmittingAll(false);
    }
  };

  const handleOpenEntity = async (notif) => {
    if (!notif.isRead) {
      await handleMarkRead(notif);
    }
    const targetPath = resolveNotificationTargetPath(notif, user?.role);
    if (targetPath) {
      navigate(targetPath);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--mp-text-muted-canvas)]">
            Workspace / Notifications
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--mp-text-primary)]">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[var(--mp-text-secondary)]">
            Real-time alerts and persistent notification history ({unreadCount} unread).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--mp-text-secondary)]"
            title="Real-time Socket.IO connection status"
          >
            {connectionState === 'connected' ? (
              <Wifi className="h-3.5 w-3.5 text-[var(--mp-success-fg)]" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-[var(--mp-text-muted)]" />
            )}
            <span className="capitalize">{connectionState}</span>
          </span>

          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              void reconcileNotifications();
              void fetchPage(page, unreadOnly);
            }}
            isLoading={loading}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>

          <Button
            type="button"
            variant="primary"
            disabled={unreadCount === 0}
            isLoading={submittingAll}
            onClick={handleMarkAllRead}
          >
            <CheckCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Mark All Read
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-[var(--mp-border)] p-0.5">
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setUnreadOnly(false);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              !unreadOnly
                ? 'bg-[var(--mp-primary)] text-[var(--mp-primary-fg)]'
                : 'text-[var(--mp-text-secondary)] hover:text-[var(--mp-text-primary)]'
            }`}
          >
            All ({total})
          </button>
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setUnreadOnly(true);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              unreadOnly
                ? 'bg-[var(--mp-primary)] text-[var(--mp-primary-fg)]'
                : 'text-[var(--mp-text-secondary)] hover:text-[var(--mp-text-primary)]'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      {error ? (
        <ErrorAlert
          message={error}
          onRetry={() => {
            void fetchPage(page, unreadOnly);
          }}
        />
      ) : null}

      <Card className="divide-y divide-[var(--mp-border)]">
        {loading && items.length === 0 ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title={unreadOnly ? 'No unread notifications' : 'No notifications yet'}
              description={
                unreadOnly
                  ? 'All caught up. Switch to All to review past alerts.'
                  : 'High-intent alerts, lead assignments, follow-up reminders, and campaign milestones appear here.'
              }
            />
          </div>
        ) : (
          items.map((notif) => {
            const meta = getNotificationTypeMeta(notif.type);
            const Icon = meta.icon;
            const targetPath = resolveNotificationTargetPath(notif, user?.role);

            return (
              <div
                key={notif.id}
                className={`flex flex-wrap items-start justify-between gap-4 p-4 transition-colors ${
                  notif.isRead ? 'bg-transparent' : 'bg-[var(--mp-bg-elevated)]'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] text-[var(--mp-text-secondary)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!notif.isRead ? (
                        <span
                          className="h-2 w-2 rounded-full bg-[var(--mp-primary)]"
                          aria-label="Unread"
                        />
                      ) : null}
                      <p className="text-sm font-semibold text-[var(--mp-text-primary)]">
                        {notif.title}
                      </p>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-[var(--mp-text-secondary)]">
                      {notif.message}
                    </p>
                    <p className="mt-1.5 text-xs text-[var(--mp-text-muted)]">
                      {formatISTDateTime(notif.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {targetPath ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        void handleOpenEntity(notif);
                      }}
                    >
                      View {notif.entityType}
                    </Button>
                  ) : null}
                  {!notif.isRead ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        void handleMarkRead(notif);
                      }}
                    >
                      Mark Read
                    </Button>
                  ) : (
                    <Link
                      to={targetPath || '#'}
                      className="sr-only"
                    >
                      Read
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </Card>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-[var(--mp-text-secondary)]">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default NotificationsPage;
