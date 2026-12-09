import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Bell,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  User,
  X,
} from 'lucide-react';
import { getNavItemsForRole } from '@/layouts/navigation.config';
import {
  getNotificationTypeMeta,
  resolveNotificationTargetPath,
} from '@/features/notifications/notificationMeta';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { formatISTDateTime } from '@/utils/formatters';
import { SIDEBAR_STORAGE_KEY } from '@/utils/theme';
import { cn } from '@/utils/cn';

function readInitialExpanded() {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const {
    notifications,
    unreadCount,
    connectionState,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(readInitialExpanded);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const visibleNavItems = getNavItemsForRole(user?.role);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(expanded));
    } catch {
      // Ignore storage error
    }
  }, [expanded]);

  function handleCompanySearchSubmit(e) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/companies?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/companies');
    }
  }

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      addToast({ title: 'Signed out', description: 'Your active session has been ended.', tone: 'info' });
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <Tooltip.Provider delayDuration={150}>
      <div className="mx-auto flex min-h-screen max-w-[1480px] gap-4 bg-[var(--mp-bg-canvas)] p-3 sm:p-4 text-[var(--mp-text-primary)]">
        {/* Desktop & Tablet Floating Monochrome Rail */}
        <aside
          aria-label="Primary workspace navigation"
          className={cn(
            'hidden md:flex shrink-0 flex-col justify-between rounded-[12px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-3 shadow-[var(--mp-shadow-rail)] transition-[width] duration-200 sticky top-4 h-[calc(100vh-2rem)]',
            expanded ? 'w-[232px]' : 'w-16',
          )}
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <Link
                to="/dashboard"
                aria-label="MarketPulse Dashboard"
                className="flex items-center gap-2.5 overflow-hidden"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-[var(--mp-primary)] text-sm font-bold text-[var(--mp-primary-fg)]">
                  M
                </span>
                {expanded && (
                  <span className="truncate text-sm font-semibold tracking-tight">
                    marketpulse.
                  </span>
                )}
              </Link>
            </div>

            <nav aria-label="Module routes" className="flex flex-col gap-1.5">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink key={item.to} to={item.to} className="block">
                    {({ isActive }) => {
                      const linkEl = (
                        <span
                          aria-current={isActive ? 'page' : undefined}
                          className={cn(
                            'flex h-10 items-center rounded-[6px] text-sm font-medium transition-colors duration-150',
                            expanded ? 'gap-3 px-2.5' : 'justify-center px-0',
                            isActive
                              ? 'bg-[var(--mp-primary)] text-[var(--mp-primary-fg)]'
                              : 'text-[var(--mp-text-secondary)] hover:bg-[var(--mp-bg-hover)] hover:text-[var(--mp-text-primary)]',
                          )}
                        >
                          <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          {expanded && <span className="truncate">{item.label}</span>}
                        </span>
                      );

                      if (expanded) return linkEl;

                      return (
                        <Tooltip.Root>
                          <Tooltip.Trigger asChild>{linkEl}</Tooltip.Trigger>
                          <Tooltip.Portal>
                            <Tooltip.Content
                              side="right"
                              sideOffset={8}
                              className="z-50 rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--mp-text-primary)] shadow-[var(--mp-shadow-pop)]"
                            >
                              {item.label}
                            </Tooltip.Content>
                          </Tooltip.Portal>
                        </Tooltip.Root>
                      );
                    }}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? 'Collapse navigation sidebar' : 'Expand navigation sidebar'}
            className={cn(
              'flex h-9 items-center rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] text-xs font-medium text-[var(--mp-text-secondary)] transition-colors hover:bg-[var(--mp-bg-hover)] hover:text-[var(--mp-text-primary)]',
              expanded ? 'gap-2.5 px-2.5' : 'justify-center',
            )}
          >
            {expanded ? (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Collapse rail</span>
              </>
            ) : (
              <PanelLeftOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </aside>

        {/* Responsive Mobile Drawer (< 768px) */}
        <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 md:hidden" />
            <DialogPrimitive.Content
              aria-label="Mobile navigation menu"
              className="fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col justify-between border-r border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-4 md:hidden"
            >
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[var(--mp-primary)] text-xs font-bold text-[var(--mp-primary-fg)]">
                      M
                    </span>
                    <span className="text-sm font-semibold">marketpulse.</span>
                  </Link>
                  <DialogPrimitive.Close
                    aria-label="Close navigation menu"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--mp-text-secondary)] hover:bg-[var(--mp-bg-hover)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </DialogPrimitive.Close>
                </div>
                <nav aria-label="Mobile module routes" className="flex flex-col gap-1">
                  {visibleNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            'flex h-10 items-center gap-3 rounded-[6px] px-3 text-sm font-medium transition-colors',
                            isActive
                              ? 'bg-[var(--mp-primary)] text-[var(--mp-primary-fg)]'
                              : 'text-[var(--mp-text-secondary)] hover:bg-[var(--mp-bg-hover)] hover:text-[var(--mp-text-primary)]',
                          )
                        }
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </nav>
              </div>
              <div className="border-t border-[var(--mp-border)] pt-3 text-xs">
                <p className="font-medium text-[var(--mp-text-primary)]">{user?.name}</p>
                <p className="text-[11px] text-[var(--mp-text-secondary)]">{user?.role}</p>
              </div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <header className="flex h-14 items-center justify-between gap-3 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] px-3 sm:px-4">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--mp-border)] text-[var(--mp-text-primary)] hover:bg-[var(--mp-bg-hover)] md:hidden"
              >
                <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <span className="text-sm font-semibold tracking-tight md:hidden">marketpulse.</span>
              <span className="hidden text-xs font-medium text-[var(--mp-text-secondary)] md:inline">
                marketpulse.
              </span>
            </div>

            <form
              onSubmit={handleCompanySearchSubmit}
              role="search"
              className="relative hidden max-w-sm flex-1 sm:block"
            >
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mp-text-secondary)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search companies..."
                aria-label="Search companies"
                className="h-9 w-full rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] pl-9 pr-3 text-sm text-[var(--mp-text-primary)] placeholder:text-[var(--mp-text-secondary)] focus:border-[var(--mp-border-strong)]"
              />
            </form>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] text-[var(--mp-text-primary)] hover:bg-[var(--mp-bg-hover)]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>

              {/* Notification Bell Dropdown */}
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    aria-label={`Notifications menu (${unreadCount} unread)`}
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] text-[var(--mp-text-primary)] hover:bg-[var(--mp-bg-hover)]"
                  >
                    <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    {unreadCount > 0 ? (
                      <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-neutral-900 px-1 py-0.5 text-[10px] font-semibold leading-none text-white dark:bg-neutral-100 dark:text-neutral-900">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    ) : null}
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="end"
                    sideOffset={6}
                    className="z-50 w-80 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] p-2 text-xs shadow-[var(--mp-shadow-pop)]"
                  >
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-[var(--mp-text-primary)]">Notifications</p>
                        <span className="text-[10px] capitalize text-[var(--mp-text-secondary)]">
                          ({connectionState})
                        </span>
                      </div>
                      {unreadCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            void markAllAsRead();
                          }}
                          className="text-[11px] font-medium text-[var(--mp-text-primary)] hover:underline"
                        >
                          Mark all read
                        </button>
                      ) : null}
                    </div>
                    <DropdownMenu.Separator className="my-1 h-px bg-[var(--mp-border)]" />
                    {notifications.length === 0 ? (
                      <p className="px-2 py-4 text-center text-[var(--mp-text-secondary)]">
                        No notifications yet.
                      </p>
                    ) : (
                      <div className="max-h-72 space-y-1 overflow-y-auto py-1">
                        {notifications.slice(0, 6).map((notif) => {
                          const meta = getNotificationTypeMeta(notif.type);
                          const Icon = meta.icon;
                          const targetPath = resolveNotificationTargetPath(notif, user?.role);

                          return (
                            <DropdownMenu.Item
                              key={notif.id}
                              onSelect={() => {
                                if (!notif.isRead) {
                                  void markAsRead(notif.id);
                                }
                                if (targetPath) {
                                  navigate(targetPath);
                                } else {
                                  navigate('/notifications');
                                }
                              }}
                              className={`flex cursor-pointer items-start gap-2.5 rounded-[6px] px-2 py-2 outline-none hover:bg-[var(--mp-bg-hover)] ${
                                notif.isRead ? 'opacity-75' : 'bg-[var(--mp-bg-surface)]'
                              }`}
                            >
                              <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--mp-text-secondary)]" />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <p className="truncate font-medium text-[var(--mp-text-primary)]">
                                    {notif.title}
                                  </p>
                                  {!notif.isRead ? (
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--mp-text-primary)]" />
                                  ) : null}
                                </div>
                                <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--mp-text-secondary)]">
                                  {notif.message}
                                </p>
                                <p className="mt-0.5 text-[10px] text-[var(--mp-text-secondary)]">
                                  {formatISTDateTime(notif.createdAt)}
                                </p>
                              </div>
                            </DropdownMenu.Item>
                          );
                        })}
                      </div>
                    )}
                    <DropdownMenu.Separator className="my-1 h-px bg-[var(--mp-border)]" />
                    <DropdownMenu.Item asChild>
                      <Link
                        to="/notifications"
                        className="block rounded-[4px] px-2 py-1.5 text-center font-medium text-[var(--mp-text-primary)] outline-none hover:bg-[var(--mp-bg-hover)]"
                      >
                        View All Notifications
                      </Link>
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>

              {/* Authenticated Account Menu */}
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] px-2.5 text-xs font-medium text-[var(--mp-text-primary)] hover:bg-[var(--mp-bg-hover)]"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-[var(--mp-primary)] text-[10px] font-semibold text-[var(--mp-primary-fg)]">
                      {getInitials(user?.name)}
                    </span>
                    <span className="hidden max-w-[120px] truncate sm:inline">{user?.name}</span>
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="end"
                    sideOffset={6}
                    className="z-50 w-56 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] p-1.5 text-xs shadow-[var(--mp-shadow-pop)]"
                  >
                    <div className="px-2 py-1.5">
                      <p className="truncate font-semibold text-[var(--mp-text-primary)]">
                        {user?.name}
                      </p>
                      <p className="truncate text-[11px] text-[var(--mp-text-secondary)]">
                        {user?.email}
                      </p>
                      <p className="mt-1 inline-block rounded-[4px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--mp-text-secondary)]">
                        {user?.role}
                      </p>
                    </div>
                    <DropdownMenu.Separator className="my-1 h-px bg-[var(--mp-border)]" />
                    <DropdownMenu.Item asChild>
                      <Link
                        to="/profile"
                        className="flex items-center gap-2 rounded-[4px] px-2 py-1.5 font-medium text-[var(--mp-text-primary)] outline-none hover:bg-[var(--mp-bg-hover)]"
                      >
                        <User className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>My Profile</span>
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      disabled={isLoggingOut}
                      onSelect={handleLogout}
                      className="flex cursor-pointer items-center gap-2 rounded-[4px] px-2 py-1.5 font-medium text-[var(--mp-danger-fg)] outline-none hover:bg-[var(--mp-bg-hover)] data-[disabled]:opacity-50"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isLoggingOut ? 'Signing out...' : 'Sign out'}</span>
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </div>
          </header>

          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>
    </Tooltip.Provider>
  );
}

export default DashboardLayout;
