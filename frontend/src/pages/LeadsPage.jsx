import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  Eye,
  Kanban,
  Pencil,
  Plus,
  RotateCcw,
  Table2,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Select } from '@/components/common/Select';
import { Skeleton } from '@/components/common/Skeleton';
import { DataTable } from '@/components/data/DataTable';
import { Pagination } from '@/components/data/Pagination';
import { SearchInput } from '@/components/data/SearchInput';
import { LeadDetailsModal } from '@/features/leads/LeadDetailsModal';
import { LeadFormModal } from '@/features/leads/LeadFormModal';
import { LeadStageBadge } from '@/features/leads/LeadStageBadge';
import { getAllowedStageTransitions } from '@/features/leads/leadTransitions';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { listCompanies } from '@/services/companyService';
import {
  deleteLead,
  listLeads,
  listLeadsKanban,
  updateLead,
} from '@/services/leadService';
import { listTeamReps } from '@/services/userService';
import { extractApiError } from '@/utils/apiError';
import { LEAD_STAGES } from '@/utils/constants';
import { formatINR, formatISTDate } from '@/utils/formatters';

const KANBAN_STAGE_LIMIT = 5;

const STAGE_ACCENT_BORDERS = {
  New: 'border-t-2 border-t-slate-400 dark:border-t-slate-500',
  Contacted: 'border-t-2 border-t-sky-500 dark:border-t-sky-400',
  Qualified: 'border-t-2 border-t-blue-500 dark:border-t-blue-400',
  Proposal: 'border-t-2 border-t-violet-500 dark:border-t-violet-400',
  Negotiation: 'border-t-2 border-t-amber-500 dark:border-t-amber-400',
  Converted: 'border-t-2 border-t-emerald-500 dark:border-t-emerald-400',
  Lost: 'border-t-2 border-t-rose-500 dark:border-t-rose-400',
};

function createEmptyKanbanStages() {
  const stages = {};
  for (const stage of LEAD_STAGES) {
    stages[stage] = {
      items: [],
      total: 0,
      totalValue: '0.00',
      page: 1,
      limit: KANBAN_STAGE_LIMIT,
      hasMore: false,
    };
  }
  return stages;
}

function addDecimalStrings(a, b) {
  const paiseA = Math.round(Number(a || 0) * 100);
  const paiseB = Math.round(Number(b || 0) * 100);
  return ((paiseA + paiseB) / 100).toFixed(2);
}

function subtractDecimalStrings(a, b) {
  const paiseA = Math.round(Number(a || 0) * 100);
  const paiseB = Math.round(Number(b || 0) * 100);
  return (Math.max(0, paiseA - paiseB) / 100).toFixed(2);
}

export function LeadsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const canDelete = user?.role === 'Admin' || user?.role === 'Sales Manager';
  const canFilterByRep = user?.role === 'Admin' || user?.role === 'Sales Manager';

  const [viewMode, setViewMode] = useState('kanban');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [companies, setCompanies] = useState([]);
  const [reps, setReps] = useState([]);
  const [leads, setLeads] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [kanbanStages, setKanbanStages] = useState(createEmptyKanbanStages);
  const [kanbanTotal, setKanbanTotal] = useState(0);
  const [loadingStage, setLoadingStage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [movingLeadId, setMovingLeadId] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [detailLead, setDetailLead] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    let active = true;
    listCompanies({ limit: 50, sortBy: 'createdAt', sortOrder: 'desc' })
      .then((res) => {
        if (active) setCompanies(res.companies || []);
      })
      .catch(() => {
        if (active) setCompanies([]);
      });

    if (canFilterByRep) {
      listTeamReps()
        .then((list) => {
          if (active) setReps(list || []);
        })
        .catch(() => {
          if (active) setReps([]);
        });
    }
    return () => {
      active = false;
    };
  }, [canFilterByRep]);

  const buildFilterParams = useCallback(() => {
    const params = {
      sortBy,
      sortOrder,
    };
    if (search.trim()) params.search = search.trim();
    if (statusFilter) params.status = statusFilter;
    if (companyId) params.companyId = companyId;
    if (canFilterByRep && assignedTo) params.assignedTo = assignedTo;
    return params;
  }, [sortBy, sortOrder, search, statusFilter, companyId, canFilterByRep, assignedTo]);

  const fetchLeads = useCallback(async () => {
    const reqId = ++requestSeqRef.current;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError('');

    const baseParams = buildFilterParams();

    try {
      if (viewMode === 'table') {
        const data = await listLeads(
          { ...baseParams, page, limit: 10 },
          { signal: controller.signal },
        );
        if (reqId !== requestSeqRef.current) return;
        setLeads(data.leads || []);
        setMeta(data.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
      } else {
        const data = await listLeadsKanban(
          { ...baseParams, perStageLimit: KANBAN_STAGE_LIMIT },
          { signal: controller.signal },
        );
        if (reqId !== requestSeqRef.current) return;
        setKanbanStages(data.stages || createEmptyKanbanStages());
        setKanbanTotal(data.meta?.total ?? 0);
      }
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      if (reqId !== requestSeqRef.current) return;
      setError(extractApiError(err, 'Failed to load leads.').message);
    } finally {
      if (reqId === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [viewMode, page, buildFilterParams]);

  const handleLoadMoreStage = async (stage) => {
    const bucket = kanbanStages[stage];
    if (!bucket || !bucket.hasMore || loadingStage) return;

    const nextPage = (bucket.page || 1) + 1;
    setLoadingStage(stage);

    try {
      const baseParams = buildFilterParams();
      const data = await listLeads({
        ...baseParams,
        status: stage,
        page: nextPage,
        limit: KANBAN_STAGE_LIMIT,
      });
      const nextItems = data.leads || [];
      setKanbanStages((prev) => {
        const current = prev[stage] || { items: [], total: 0, totalValue: '0.00', page: 1 };
        const seen = new Set(current.items.map((item) => item.id));
        const merged = [...current.items];
        for (const item of nextItems) {
          if (!seen.has(item.id)) merged.push(item);
        }
        const total = data.meta?.total ?? current.total;
        return {
          ...prev,
          [stage]: {
            ...current,
            items: merged,
            total,
            page: nextPage,
            hasMore: merged.length < total,
          },
        };
      });
    } catch (err) {
      addToast({
        title: `Unable to load more ${stage} leads`,
        description: extractApiError(err, 'Failed to fetch additional stage leads.').message,
        tone: 'error',
      });
    } finally {
      setLoadingStage('');
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads();
    }, 0);
    return () => {
      clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
  }, [fetchLeads]);

  const handleDebouncedSearch = useCallback((value) => {
    setSearch((prev) => {
      if (prev === value) return prev;
      setPage(1);
      return value;
    });
  }, []);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setCompanyId('');
    setAssignedTo('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder(field === 'title' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const applyLeadUpdateToKanban = useCallback((updated, previousStatus) => {
    setKanbanStages((prev) => {
      const next = { ...prev };
      if (previousStatus && previousStatus !== updated.status && next[previousStatus]) {
        const oldBucket = next[previousStatus];
        const filteredItems = oldBucket.items.filter((item) => item.id !== updated.id);
        const newOldTotal = Math.max(0, (oldBucket.total || 0) - 1);
        next[previousStatus] = {
          ...oldBucket,
          items: filteredItems,
          total: newOldTotal,
          totalValue: subtractDecimalStrings(oldBucket.totalValue, updated.estimatedValue),
          hasMore: filteredItems.length < newOldTotal,
        };

        const targetBucket = next[updated.status] || {
          items: [],
          total: 0,
          totalValue: '0.00',
          page: 1,
          limit: KANBAN_STAGE_LIMIT,
          hasMore: false,
        };
        const targetItems = [updated, ...targetBucket.items.filter((item) => item.id !== updated.id)];
        const newTargetTotal = (targetBucket.total || 0) + 1;
        next[updated.status] = {
          ...targetBucket,
          items: targetItems,
          total: newTargetTotal,
          totalValue: addDecimalStrings(targetBucket.totalValue, updated.estimatedValue),
          hasMore: targetItems.length < newTargetTotal,
        };
      } else if (next[updated.status]) {
        const bucket = next[updated.status];
        next[updated.status] = {
          ...bucket,
          items: bucket.items.map((item) => (item.id === updated.id ? updated : item)),
        };
      }
      return next;
    });
  }, []);

  const handleKanbanStageChange = async (lead, nextStatus) => {
    if (!nextStatus || nextStatus === lead.status || movingLeadId) return;
    const previousStatus = lead.status;
    setMovingLeadId(lead.id);
    try {
      const updated = await updateLead(lead.id, { status: nextStatus });
      applyLeadUpdateToKanban(updated, previousStatus);
      addToast({
        title: 'Stage updated',
        description: `${lead.title} moved to ${updated.status}.`,
        tone: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Stage update rejected',
        description: extractApiError(err, 'Transition not allowed.').message,
        tone: 'error',
      });
    } finally {
      setMovingLeadId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteLead(deleteTarget.id);
      addToast({
        title: 'Lead deleted',
        description: `${deleteTarget.title} has been removed.`,
        tone: 'success',
      });
      setDeleteTarget(null);
      fetchLeads();
    } catch (err) {
      addToast({
        title: 'Cannot delete lead',
        description: extractApiError(err, 'Unable to delete lead.').message,
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Lead',
      sortable: true,
      render: (row) => (
        <div className="min-w-[180px]">
          <button
            type="button"
            onClick={() => setDetailLead(row)}
            className="text-left font-medium text-[var(--mp-text-primary)] hover:underline"
          >
            {row.title}
          </button>
          <p className="text-xs text-[var(--mp-text-secondary)]">
            {row.contact?.fullName || 'No contact'}
          </p>
        </div>
      ),
    },
    {
      key: 'company',
      label: 'Company',
      render: (row) =>
        row.company ? (
          <Link
            to={`/companies/${row.company.id}`}
            className="text-sm text-[var(--mp-text-primary)] hover:underline"
          >
            {row.company.name}
          </Link>
        ) : (
          '—'
        ),
    },
    {
      key: 'status',
      label: 'Stage',
      render: (row) => <LeadStageBadge status={row.status} />,
    },
    {
      key: 'estimatedValue',
      label: 'Est. Value',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span className="font-medium whitespace-nowrap text-[var(--mp-text-primary)] tabular-nums">
          {formatINR(row.estimatedValue)}
        </span>
      ),
    },
    ...(canFilterByRep
      ? [
          {
            key: 'assignedRep',
            label: 'Assigned Rep',
            render: (row) => (
              <span className="text-xs text-[var(--mp-text-secondary)]">
                {row.assignedRep?.name || '—'}
              </span>
            ),
          },
        ]
      : []),
    {
      key: 'nextFollowUpAt',
      label: 'Follow-Up',
      sortable: true,
      render: (row) => (
        <span className="text-xs whitespace-nowrap text-[var(--mp-text-secondary)] tabular-nums">
          {row.nextFollowUpAt ? formatISTDate(row.nextFollowUpAt) : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDetailLead(row)}
            aria-label={`Inspect ${row.title}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditingLead(row);
              setFormOpen(true);
            }}
            aria-label={`Edit ${row.title}`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          {canDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(row)}
              aria-label={`Delete ${row.title}`}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const hasActiveFilters = Boolean(search.trim() || statusFilter || companyId || assignedTo);
  const visibleStages = statusFilter ? LEAD_STAGES.filter((s) => s === statusFilter) : LEAD_STAGES;

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--mp-text-secondary)]">
            Workspace / Leads
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--mp-text-primary)]">
            Leads Pipeline
          </h1>
          <p className="mt-1 text-sm text-[var(--mp-text-secondary)]">
            Track sales opportunities across the 7 official stages with notes and follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-0.5">
            <Button
              variant={viewMode === 'kanban' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('kanban')}
            >
              <Kanban className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kanban</span>
            </Button>
            <Button
              variant={viewMode === 'table' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => {
                setViewMode('table');
                setPage(1);
              }}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Table</span>
            </Button>
          </div>

          <Button
            onClick={() => {
              setEditingLead(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Lead</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <SearchInput
          label="Search leads"
          value={search}
          onDebouncedChange={handleDebouncedSearch}
          placeholder="Search lead title..."
        />

        <Select
          label="Stage"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All stages</option>
          {LEAD_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {stage}
            </option>
          ))}
        </Select>

        <Select
          label="Company"
          value={companyId}
          onChange={(e) => {
            setCompanyId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All companies</option>
          {companies.map((c) => (
            <option key={c._id || c.id} value={c._id || c.id}>
              {c.name}
            </option>
          ))}
        </Select>

        {canFilterByRep ? (
          <Select
            label="Assigned Rep"
            value={assignedTo}
            onChange={(e) => {
              setAssignedTo(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All representatives</option>
            {reps.map((r) => (
              <option key={r.id || r._id} value={r.id || r._id}>
                {r.name}
              </option>
            ))}
          </Select>
        ) : (
          <Select
            label="Sort by"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [nextSort, nextOrder] = e.target.value.split(':');
              setSortBy(nextSort);
              setSortOrder(nextOrder);
              setPage(1);
            }}
          >
            <option value="createdAt:desc">Newest first</option>
            <option value="estimatedValue:desc">Highest value</option>
            <option value="nextFollowUpAt:asc">Earliest follow-up</option>
          </Select>
        )}

        <div className="flex items-end gap-2">
          {canFilterByRep && (
            <div className="min-w-0 flex-1">
              <Select
                label="Sort by"
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [nextSort, nextOrder] = e.target.value.split(':');
                  setSortBy(nextSort);
                  setSortOrder(nextOrder);
                  setPage(1);
                }}
              >
                <option value="createdAt:desc">Newest</option>
                <option value="estimatedValue:desc">Value ↓</option>
                <option value="nextFollowUpAt:asc">Follow-up ↑</option>
              </Select>
            </div>
          )}
          <Button variant="secondary" onClick={handleResetFilters}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {error ? (
        <ErrorAlert title="Unable to load leads" message={error} onRetry={fetchLeads} />
      ) : viewMode === 'table' ? (
        <>
          <DataTable
            columns={columns}
            data={leads}
            rowKey="id"
            isLoading={isLoading}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            emptyState={
              <EmptyState
                icon={Briefcase}
                title="No leads found"
                description={
                  hasActiveFilters
                    ? 'Adjust your search or filter criteria to view matching leads.'
                    : 'Create your first lead to start tracking your sales pipeline.'
                }
                action={
                  hasActiveFilters ? (
                    <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                      Reset filters
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => {
                        setEditingLead(null);
                        setFormOpen(true);
                      }}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Create Lead</span>
                    </Button>
                  )
                }
              />
            }
          />
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        </>
      ) : (
        <div className="@container min-w-0">
          {isLoading ? (
            <div className="grid grid-cols-1 items-start gap-4 @[520px]:grid-cols-2 @[840px]:grid-cols-3 @[1140px]:grid-cols-4">
              {visibleStages.map((stage) => (
                <div
                  key={stage}
                  className="space-y-2.5 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-3"
                >
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ))}
            </div>
          ) : kanbanTotal === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={hasActiveFilters ? 'No matching leads found' : 'No leads in pipeline'}
              description={
                hasActiveFilters
                  ? 'Adjust your search or filter criteria to view matching leads.'
                  : 'Create a lead to populate the sales pipeline.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                    Reset filters
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingLead(null);
                      setFormOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Create Lead</span>
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 items-start gap-4 @[520px]:grid-cols-2 @[840px]:grid-cols-3 @[1140px]:grid-cols-4">
              {visibleStages.map((stage) => {
                const bucket = kanbanStages[stage] || {
                  items: [],
                  total: 0,
                  totalValue: '0.00',
                  hasMore: false,
                };
                const remaining = Math.max(0, bucket.total - bucket.items.length);

                return (
                  <section
                    key={stage}
                    aria-label={`${stage} stage`}
                    className={`min-w-0 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] ${STAGE_ACCENT_BORDERS[stage] || ''}`}
                  >
                    <header className="border-b border-[var(--mp-border)] px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <LeadStageBadge status={stage} />
                        <span className="text-xs font-semibold text-[var(--mp-text-primary)] tabular-nums">
                          {bucket.total}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-[var(--mp-text-secondary)] tabular-nums">
                        {formatINR(bucket.totalValue)}
                      </p>
                    </header>

                    <div className="space-y-2 p-2.5">
                      {bucket.items.length === 0 ? (
                        <p className="py-3 text-center text-xs text-[var(--mp-text-muted)]">
                          No leads in {stage}
                        </p>
                      ) : (
                        bucket.items.map((lead) => {
                          const nextStages = getAllowedStageTransitions(lead.status, user?.role);
                          return (
                            <article
                              key={lead.id}
                              className="min-w-0 space-y-1.5 rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] p-2.5 transition-colors hover:border-[var(--mp-border-strong)]"
                            >
                              <button
                                type="button"
                                onClick={() => setDetailLead(lead)}
                                className="line-clamp-2 w-full break-words text-left text-xs font-semibold leading-snug text-[var(--mp-text-primary)] hover:underline"
                              >
                                {lead.title}
                              </button>

                              <div className="min-w-0 space-y-0.5 text-[11px] text-[var(--mp-text-secondary)]">
                                <p className="truncate font-medium text-[var(--mp-text-primary)]">
                                  {lead.company?.name || 'Company'}
                                </p>
                                <p className="truncate">{lead.contact?.fullName || 'No contact'}</p>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
                                <span className="font-semibold text-[var(--mp-text-primary)] tabular-nums">
                                  {formatINR(lead.estimatedValue)}
                                </span>
                                {lead.nextFollowUpAt && (
                                  <span className="inline-flex items-center gap-1 whitespace-nowrap text-[var(--mp-text-secondary)] tabular-nums">
                                    <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    {formatISTDate(lead.nextFollowUpAt)}
                                  </span>
                                )}
                              </div>

                              {lead.assignedRep?.name && (
                                <p className="truncate text-[11px] text-[var(--mp-text-secondary)]">
                                  Owner: {lead.assignedRep.name}
                                </p>
                              )}

                              {nextStages.length > 0 && (
                                <select
                                  aria-label={`Change stage for ${lead.title}`}
                                  value={lead.status}
                                  disabled={movingLeadId === lead.id}
                                  onChange={(e) => handleKanbanStageChange(lead, e.target.value)}
                                  className="h-7 w-full min-w-0 rounded-[4px] border border-[var(--mp-border-strong)] bg-[var(--mp-bg-input)] px-2 text-[11px] text-[var(--mp-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--mp-focus-ring)] disabled:opacity-60"
                                >
                                  <option value={lead.status}>Stage: {lead.status}</option>
                                  {nextStages.map((s) => (
                                    <option key={s} value={s}>
                                      Move → {s}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </article>
                          );
                        })
                      )}

                      {bucket.hasMore && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="w-full"
                          isLoading={loadingStage === stage}
                          loadingText="Loading..."
                          onClick={() => handleLoadMoreStage(stage)}
                        >
                          Load more ({remaining} left)
                        </Button>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      <LeadFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingLead(null);
        }}
        lead={editingLead}
        onSaved={fetchLeads}
      />

      <LeadDetailsModal
        open={Boolean(detailLead)}
        onClose={() => setDetailLead(null)}
        lead={detailLead}
        onUpdated={(updated) => {
          const prevStatus = detailLead?.status;
          setDetailLead(updated);
          setLeads((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
          applyLeadUpdateToKanban(updated, prevStatus);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
        title="Delete Lead"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.title}"? Converted leads and leads linked to tasks cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Lead"
        tone="danger"
      />
    </div>
  );
}

export default LeadsPage;
