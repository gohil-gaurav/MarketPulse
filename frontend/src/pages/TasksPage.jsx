import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Select } from '@/components/common/Select';
import { Skeleton } from '@/components/common/Skeleton';
import { TaskFormModal } from '@/features/tasks/TaskFormModal';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { deleteTask, listTasks, updateTask } from '@/services/taskService';
import { listTeamReps, listUsers } from '@/services/userService';
import { formatISTDateTime } from '@/utils/formatters';

function getStatusBadgeVariant(effectiveStatus) {
  switch (effectiveStatus) {
    case 'Completed':
      return 'success';
    case 'Overdue':
      return 'danger';
    case 'In Progress':
      return 'warning';
    case 'Pending':
    default:
      return 'neutral';
  }
}

export function TasksPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const canDelete = user?.role === 'Admin' || user?.role === 'Sales Manager';
  const canFilterAssignee = user?.role === 'Admin' || user?.role === 'Sales Manager';

  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [dueFrom, setDueFrom] = useState('');
  const [dueTo, setDueTo] = useState('');
  const [sort, setSort] = useState('dueDate');

  const [assigneeOptions, setAssigneeOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (!canFilterAssignee) return;
    let cancelled = false;
    async function loadAssignees() {
      try {
        if (user?.role === 'Admin') {
          const res = await listUsers({ limit: 50, isActive: 'true' });
          const list = (res?.data?.users || []).filter((u) =>
            ['Admin', 'Sales Manager', 'Sales Representative'].includes(u.role),
          );
          if (!cancelled) setAssigneeOptions(list);
        } else if (user?.role === 'Sales Manager') {
          const res = await listTeamReps();
          const reps = res?.data?.users || [];
          if (!cancelled) {
            setAssigneeOptions([
              { id: user.id, name: `${user.name} (You)` },
              ...reps,
            ]);
          }
        }
      } catch {
        // Ignore dropdown load error
      }
    }
    void loadAssignees();
    return () => {
      cancelled = true;
    };
  }, [canFilterAssignee, user]);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: 15,
        sort,
        ...(search ? { search } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(assigneeFilter ? { assignedTo: assigneeFilter } : {}),
        ...(dueFrom ? { dueFrom: new Date(`${dueFrom}T00:00:00`).toISOString() } : {}),
        ...(dueTo ? { dueTo: new Date(`${dueTo}T23:59:59`).toISOString() } : {}),
      };
      const res = await listTasks(params);
      setTasks(res?.data?.tasks || []);
      setTotal(res?.meta?.total || 0);
      setTotalPages(res?.meta?.totalPages || 1);
      if (res?.meta?.summary) {
        setSummary(res.meta.summary);
      }
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [page, sort, search, statusFilter, assigneeFilter, dueFrom, dueTo]);

  useEffect(() => {
    Promise.resolve().then(() => {
      void fetchTasks();
    });
  }, [fetchTasks]);

  const handleMarkCompleted = async (task) => {
    try {
      await updateTask(task.id, { status: 'Completed' });
      addToast({ title: 'Task completed', description: task.title, tone: 'success' });
      void fetchTasks();
    } catch (err) {
      addToast({
        title: 'Update failed',
        description: err?.response?.data?.error?.message || 'Unable to complete task.',
        tone: 'error',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTask(deleteTarget.id);
      addToast({ title: 'Task deleted', description: deleteTarget.title, tone: 'success' });
      setDeleteTarget(null);
      void fetchTasks();
    } catch (err) {
      addToast({
        title: 'Delete failed',
        description: err?.response?.data?.error?.message || 'Unable to delete task.',
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Workspace / Tasks & Follow-ups
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Tasks
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Track follow-ups, due dates (IST), and overdue actions across your authorized scope.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          New Task
        </Button>
      </div>

      {/* Full-dataset Summary Counts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Card className="p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Total Tasks
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {summary.total}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Pending
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {summary.pending}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            In Progress
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {summary.inProgress}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Completed
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {summary.completed}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-red-600 dark:text-red-400">
            Overdue
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-red-600 dark:text-red-400">
            {summary.overdue}
          </p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title or description..."
                className="h-9 w-full rounded-md border border-neutral-300 bg-white pl-8 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>

          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'Pending', label: 'Pending' },
              { value: 'In Progress', label: 'In Progress' },
              { value: 'Completed', label: 'Completed' },
              { value: 'Overdue', label: 'Overdue' },
            ]}
          />

          {canFilterAssignee ? (
            <Select
              label="Assignee"
              value={assigneeFilter}
              onChange={(e) => {
                setPage(1);
                setAssigneeFilter(e.target.value);
              }}
              options={[
                { value: '', label: 'All Authorized Users' },
                ...assigneeOptions.map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
          ) : null}

          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
              Due From
            </label>
            <input
              type="date"
              value={dueFrom}
              onChange={(e) => {
                setPage(1);
                setDueFrom(e.target.value);
              }}
              className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </div>

          <Select
            label="Sort By"
            value={sort}
            onChange={(e) => {
              setPage(1);
              setSort(e.target.value);
            }}
            options={[
              { value: 'dueDate', label: 'Due Date (Earliest)' },
              { value: '-dueDate', label: 'Due Date (Latest)' },
              { value: '-createdAt', label: 'Newest First' },
              { value: 'title', label: 'Title (A–Z)' },
            ]}
          />
        </div>
        {dueFrom || dueTo || statusFilter || assigneeFilter || search ? (
          <div className="mt-3 flex items-center justify-between border-t border-neutral-200 pt-2.5 text-xs dark:border-neutral-800">
            <span className="text-neutral-500 dark:text-neutral-400">
              Showing {total} matching task{total === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearch('');
                setStatusFilter('');
                setAssigneeFilter('');
                setDueFrom('');
                setDueTo('');
                setPage(1);
              }}
              className="font-medium text-neutral-700 hover:underline dark:text-neutral-300"
            >
              Clear Filters
            </button>
          </div>
        ) : null}
      </Card>

      {error ? <ErrorAlert message={error} onRetry={fetchTasks} /> : null}

      <Card className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {loading && tasks.length === 0 ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No tasks found"
              description="Create a follow-up task or adjust your active filters."
            />
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-wrap items-start justify-between gap-4 p-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {task.title}
                  </p>
                  <Badge variant={getStatusBadgeVariant(task.effectiveStatus)}>
                    {task.effectiveStatus}
                  </Badge>
                  {task.isOverdue ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Overdue
                    </span>
                  ) : null}
                </div>

                {task.description ? (
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    {task.description}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Due: {formatISTDateTime(task.dueDate)}
                  </span>
                  {task.assignedTo?.name ? (
                    <span>Assignee: {task.assignedTo.name}</span>
                  ) : null}
                  {task.companyId?.name ? (
                    <span>
                      Company:{' '}
                      <Link
                        to={`/companies/${task.companyId.id}`}
                        className="font-medium text-neutral-800 hover:underline dark:text-neutral-200"
                      >
                        {task.companyId.name}
                      </Link>
                    </span>
                  ) : null}
                  {task.leadId?.title ? (
                    <span>Lead: {task.leadId.title}</span>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {task.status !== 'Completed' ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      void handleMarkCompleted(task);
                    }}
                  >
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    Complete
                  </Button>
                ) : null}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Edit ${task.title}`}
                  onClick={() => {
                    setEditingTask(task);
                    setModalOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>

                {canDelete ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${task.title}`}
                    onClick={() => setDeleteTarget(task)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600 dark:text-red-400" aria-hidden="true" />
                  </Button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </Card>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400">
          <span>
            Page {page} of {totalPages} ({total} total)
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

      <TaskFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        task={editingTask}
        onSaved={(_, isEdit) => {
          addToast({
            title: isEdit ? 'Task updated' : 'Task created',
            tone: 'success',
          });
          void fetchTasks();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDeleteTarget(null);
        }}
        title="Delete Task"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Task"
        variant="danger"
        isLoading={deleting}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
      />
    </div>
  );
}

export default TasksPage;
