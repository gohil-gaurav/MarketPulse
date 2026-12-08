import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Settings, Trash2, Users } from 'lucide-react';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Select } from '@/components/common/Select';
import { DataTable } from '@/components/data/DataTable';
import { Pagination } from '@/components/data/Pagination';
import { SearchInput } from '@/components/data/SearchInput';
import SystemSettingsTab from '@/features/users/SystemSettingsTab';
import UserFormModal from '@/features/users/UserFormModal';
import { useAuth } from '@/hooks/useAuth';
import { usePagination } from '@/hooks/usePagination';
import { useToast } from '@/hooks/useToast';
import * as userService from '@/services/userService';
import { extractApiError } from '@/utils/apiError';
import { cn } from '@/utils/cn';
import { USER_ROLES } from '@/utils/constants';
import { formatISTDateTime } from '@/utils/formatters';

const ROLE_FILTER_OPTIONS = [
  { label: 'All roles', value: 'all' },
  ...USER_ROLES.map((r) => ({ label: r, value: r })),
];

const STATUS_FILTER_OPTIONS = [
  { label: 'All statuses', value: 'all' },
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' },
];

export function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const { addToast } = useToast();
  const { page, limit, setPage, resetPage } = usePagination(1, 10);

  const [activeTab, setActiveTab] = useState('directory');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [salesManagers, setSalesManagers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadDirectoryData = useCallback(async () => {
    const params = { page, limit };
    if (search.trim()) params.search = search.trim();
    if (roleFilter !== 'all') params.role = roleFilter;
    if (statusFilter !== 'all') params.isActive = statusFilter;

    const [dirRes, mgrRes] = await Promise.all([
      userService.listUsers(params),
      userService.listUsers({ role: 'Sales Manager', isActive: true, limit: 50 }),
    ]);
    return { dirRes, mgrRes };
  }, [page, limit, search, roleFilter, statusFilter]);

  const fetchDirectory = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const { dirRes, mgrRes } = await loadDirectoryData();
      setUsers(dirRes.users);
      setMeta(dirRes.meta);
      setSalesManagers(mgrRes.users);
    } catch (err) {
      setLoadError(extractApiError(err, 'Failed to load staff directory.').message);
    } finally {
      setIsLoading(false);
    }
  }, [loadDirectoryData]);

  useEffect(() => {
    if (activeTab !== 'directory') return undefined;
    let active = true;
    loadDirectoryData()
      .then(({ dirRes, mgrRes }) => {
        if (!active) return;
        setUsers(dirRes.users);
        setMeta(dirRes.meta);
        setSalesManagers(mgrRes.users);
        setLoadError('');
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(extractApiError(err, 'Failed to load staff directory.').message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, loadDirectoryData]);

  const handleDebouncedSearch = useCallback(
    (val) => {
      setSearch((prev) => {
        if (prev !== val) resetPage();
        return val;
      });
    },
    [resetPage],
  );

  async function handleSaveUser(payload, existingUser) {
    if (existingUser) {
      await userService.updateUser(existingUser._id, payload);
      addToast({
        title: 'User updated',
        description: `${payload.name} has been updated.`,
        tone: 'success',
      });
    } else {
      await userService.createUser(payload);
      addToast({
        title: 'User created',
        description: `${payload.name} (${payload.role}) has been added.`,
        tone: 'success',
      });
    }
    await fetchDirectory();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await userService.deleteUser(deleteTarget._id);
      addToast({
        title: 'User deleted',
        description: `${deleteTarget.name} was removed.`,
        tone: 'success',
      });
      setDeleteTarget(null);
      await fetchDirectory();
    } catch (err) {
      const msg = extractApiError(err, 'Unable to delete user.').message;
      addToast({ title: 'Delete blocked', description: msg, tone: 'error' });
    } finally {
      setIsDeleting(false);
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Staff member',
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-[var(--mp-text-primary)]">{row.name}</span>
          <span className="text-xs text-[var(--mp-text-secondary)]">{row.email}</span>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (row) => <Badge tone="neutral">{row.role}</Badge>,
    },
    {
      key: 'manager',
      label: 'Team Manager',
      render: (row) => {
        if (row.role !== 'Sales Representative') {
          return <span className="text-xs text-[var(--mp-text-secondary)]">—</span>;
        }
        return row.manager?.name ? (
          <span className="text-xs text-[var(--mp-text-primary)]">{row.manager.name}</span>
        ) : (
          <span className="text-xs text-[var(--mp-text-secondary)]">Unassigned</span>
        );
      },
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.isActive ? 'Active' : 'Inactive'}
          tone={row.isActive ? 'success' : 'danger'}
        />
      ),
    },
    {
      key: 'lastLoginAt',
      label: 'Last login',
      render: (row) => (
        <span className="text-xs tabular-nums text-[var(--mp-text-secondary)]">
          {formatISTDateTime(row.lastLoginAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => {
        const isSelf = row._id === currentUser?._id;
        return (
          <div className="inline-flex items-center justify-end gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              aria-label={`Edit ${row.name}`}
              onClick={() => {
                setEditingUser(row);
                setModalOpen(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={isSelf}
              aria-label={`Delete ${row.name}`}
              title={isSelf ? 'You cannot delete your own active account' : 'Delete user'}
              onClick={() => setDeleteTarget(row)}
              className="text-[var(--mp-danger-fg)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[var(--mp-text-secondary)]">Workspace / Administration</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-[-0.02em] text-[var(--mp-text-primary)]">
            User management
          </h1>
        </div>
        {activeTab === 'directory' && (
          <Button
            onClick={() => {
              setEditingUser(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create user</span>
          </Button>
        )}
      </div>

      {/* Tabs (DEC-017: System Settings contained inside User Management) */}
      <div
        role="tablist"
        aria-label="Administration sections"
        className="flex items-center gap-2 border-b border-[var(--mp-border)] pb-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'directory'}
          onClick={() => setActiveTab('directory')}
          className={cn(
            'inline-flex h-9 items-center gap-2 rounded-[6px] px-3 text-xs font-medium transition-colors',
            activeTab === 'directory'
              ? 'bg-[var(--mp-primary)] text-[var(--mp-primary-fg)]'
              : 'text-[var(--mp-text-secondary)] hover:bg-[var(--mp-bg-hover)] hover:text-[var(--mp-text-primary)]',
          )}
        >
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Staff Directory</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'settings'}
          onClick={() => setActiveTab('settings')}
          className={cn(
            'inline-flex h-9 items-center gap-2 rounded-[6px] px-3 text-xs font-medium transition-colors',
            activeTab === 'settings'
              ? 'bg-[var(--mp-primary)] text-[var(--mp-primary-fg)]'
              : 'text-[var(--mp-text-secondary)] hover:bg-[var(--mp-bg-hover)] hover:text-[var(--mp-text-primary)]',
          )}
        >
          <Settings className="h-3.5 w-3.5" aria-hidden="true" />
          <span>System Settings</span>
        </button>
      </div>

      {activeTab === 'settings' ? (
        <SystemSettingsTab />
      ) : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-3 md:grid-cols-4">
            <SearchInput
              value={search}
              onDebouncedChange={handleDebouncedSearch}
              placeholder="Search name or email..."
              ariaLabel="Search staff users"
              className="md:col-span-2"
            />
            <Select
              aria-label="Filter by role"
              value={roleFilter}
              onValueChange={(val) => {
                setRoleFilter(val);
                resetPage();
              }}
              options={ROLE_FILTER_OPTIONS}
            />
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                resetPage();
              }}
              options={STATUS_FILTER_OPTIONS}
            />
          </div>

          {loadError && (
            <ErrorAlert title="Unable to load users" message={loadError} onRetry={fetchDirectory} />
          )}

          <DataTable
            columns={columns}
            data={users}
            isLoading={isLoading}
            emptyTitle="No staff users found"
            emptyDescription="Adjust your search or filter criteria, or create a new staff account."
          />

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        </div>
      )}

      {modalOpen && (
        <UserFormModal
          key={editingUser?._id || 'create'}
          open={modalOpen}
          onOpenChange={setModalOpen}
          editingUser={editingUser}
          salesManagers={salesManagers}
          onSubmit={handleSaveUser}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete staff user?"
        description={
          deleteTarget
            ? `Permanently delete ${deleteTarget.name} (${deleteTarget.email})? Users who own companies, leads, contacts, tasks, or campaigns cannot be deleted and must be deactivated instead.`
            : ''
        }
        confirmLabel="Delete user"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default UserManagementPage;
