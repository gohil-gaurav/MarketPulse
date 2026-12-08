import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { deleteLead, listLeads, updateLead } from '@/services/leadService';
import { listTeamReps } from '@/services/userService';
import { extractApiError } from '@/utils/apiError';
import { LEAD_STAGES } from '@/utils/constants';
import { formatINR, formatISTDate } from '@/utils/formatters';

const KANBAN_PAGE_SIZE = 50;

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
  const [kanbanPage, setKanbanPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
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

  const fetchLeads = useCallback(async () => {
    const reqId = ++requestSeqRef.current;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError('');
    setKanbanPage(1);

    const baseParams = {
      sortBy,
      sortOrder,
    };
    if (search.trim()) baseParams.search = search.trim();
    if (statusFilter) baseParams.status = statusFilter;
    if (companyId) baseParams.companyId = companyId;
    if (canFilterByRep && assignedTo) baseParams.assignedTo = assignedTo;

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
        const firstPage = await listLeads(
          { ...baseParams, page: 1, limit: KANBAN_PAGE_SIZE },
          { signal: controller.signal },
        );
        if (reqId !== requestSeqRef.current) return;
        const initialLeads = firstPage.leads || [];
        setLeads(initialLeads);
        setKanbanPage(1);
        setMeta(
          firstPage.meta || {
            page: 1,
            limit: KANBAN_PAGE_SIZE,
            total: initialLeads.length,
            totalPages: 1,
            hasNextPage: false,
          },
        );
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
  }, [viewMode, page, sortBy, sortOrder, search, statusFilter, companyId, canFilterByRep, assignedTo]);

  const handleLoadMoreKanban = async () => {
    if (isLoadingMore || kanbanPage >= (meta.totalPages || 1)) return;
    const nextPage = kanbanPage + 1;
    setIsLoadingMore(true);

    const baseParams = { sortBy, sortOrder };
    if (search.trim()) baseParams.search = search.trim();
    if (statusFilter) baseParams.status = statusFilter;
    if (companyId) baseParams.companyId = companyId;
    if (canFilterByRep && assignedTo) baseParams.assignedTo = assignedTo;

    try {
      const data = await listLeads({ ...baseParams, page: nextPage, limit: KANBAN_PAGE_SIZE });
      const nextLeads = data.leads || [];
      setLeads((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const merged = [...prev];
        for (const item of nextLeads) {
          if (!seen.has(item.id)) merged.push(item);
        }
        return merged;
      });
      setKanbanPage(nextPage);
      if (data.meta) setMeta(data.meta);
    } catch (err) {
      addToast({
        title: 'Unable to load more leads',
        description: extractApiError(err, 'Failed to fetch additional leads.').message,
        tone: 'error',
      });
    } finally {
      setIsLoadingMore(false);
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

  const handleKanbanStageChange = async (lead, nextStatus) => {
    if (!nextStatus || nextStatus === lead.status || movingLeadId) return;
    setMovingLeadId(lead.id);
    try {
      const updated = await updateLead(lead.id, { status: nextStatus });
      setLeads((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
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

  const groupedByStage = useMemo(() => {
    const map = {};
    for (const stage of LEAD_STAGES) {
      map[stage] = { items: [], totalValue: 0 };
    }
    for (const lead of leads) {
      const bucket = map[lead.status] || map.New;
      bucket.items.push(lead);
      bucket.totalValue += Number(lead.estimatedValue || 0);
    }
    return map;
  }, [leads]);

  const columns = [
    {
      key: 'title',
      header: 'Lead',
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
      header: 'Company',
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
      header: 'Stage',
      render: (row) => <LeadStageBadge status={row.status} />,
    },
    {
      key: 'estimatedValue',
      header: 'Est. Value',
      align: 'right',
      render: (row) => (
        <span className="font-medium text-[var(--mp-text-primary)] tabular-nums">
          {formatINR(row.estimatedValue)}
        </span>
      ),
    },
    {
      key: 'assignedRep',
      header: 'Owner',
      render: (row) => (
        <span className="text-xs text-[var(--mp-text-secondary)]">
          {row.assignedRep?.name || '—'}
        </span>
      ),
    },
    {
      key: 'nextFollowUpAt',
      header: 'Follow-Up',
      render: (row) => (
        <span className="text-xs text-[var(--mp-text-secondary)] tabular-nums">
          {row.nextFollowUpAt ? formatISTDate(row.nextFollowUpAt) : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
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
            <div className="flex-1">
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

      {error && <ErrorAlert title="Unable to load leads" message={error} />}

      {viewMode === 'kanban' && !isLoading && (meta.total > leads.length || kanbanPage < (meta.totalPages || 1)) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] px-4 py-2.5 text-xs">
          <span className="text-[var(--mp-text-secondary)]">
            Showing <strong className="text-[var(--mp-text-primary)]">{leads.length}</strong> of{' '}
            <strong className="text-[var(--mp-text-primary)]">{meta.total}</strong> leads in Kanban.
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleLoadMoreKanban}
            isLoading={isLoadingMore}
          >
            Load more leads
          </Button>
        </div>
      )}

      {viewMode === 'table' ? (
        <>
          <DataTable
            columns={columns}
            rows={leads}
            getRowId={(row) => row.id}
            isLoading={isLoading}
            emptyState={
              <EmptyState
                icon={Briefcase}
                title="No leads found"
                description={
                  search || statusFilter || companyId || assignedTo
                    ? 'Adjust your filters to view matching leads.'
                    : 'Create your first lead to start tracking your sales pipeline.'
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
      ) : isLoading ? (
        <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {LEAD_STAGES.map((stage) => (
            <div
              key={stage}
              className="space-y-3 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-3"
            >
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ))}
        </div>
      ) : leads.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No leads in pipeline"
          description="Create a lead or adjust your filters to populate the Kanban board."
          action={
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
          }
        />
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {LEAD_STAGES.map((stage) => {
            const bucket = groupedByStage[stage];
            return (
              <div
                key={stage}
                className="flex w-[270px] shrink-0 flex-col rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)]"
              >
                <div className="border-b border-[var(--mp-border)] px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <LeadStageBadge status={stage} />
                    <span className="text-xs font-semibold text-[var(--mp-text-secondary)] tabular-nums">
                      {bucket.items.length}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-[var(--mp-text-secondary)] tabular-nums">
                    {formatINR(bucket.totalValue)}
                  </p>
                </div>

                <div className="flex-1 space-y-2.5 p-2.5">
                  {bucket.items.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--mp-text-secondary)]">
                      No leads
                    </p>
                  ) : (
                    bucket.items.map((lead) => {
                      const nextStages = getAllowedStageTransitions(lead.status, user?.role);
                      return (
                        <div
                          key={lead.id}
                          className="space-y-2 rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] p-2.5 transition-colors hover:border-[var(--mp-border-strong)]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailLead(lead)}
                              className="text-left text-xs font-semibold leading-snug text-[var(--mp-text-primary)] hover:underline"
                            >
                              {lead.title}
                            </button>
                          </div>

                          <div className="space-y-0.5 text-[11px] text-[var(--mp-text-secondary)]">
                            <p className="truncate font-medium text-[var(--mp-text-primary)]">
                              {lead.company?.name || 'Company'}
                            </p>
                            <p className="truncate">{lead.contact?.fullName || 'Contact'}</p>
                          </div>

                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[var(--mp-text-primary)] tabular-nums">
                              {formatINR(lead.estimatedValue)}
                            </span>
                            {lead.nextFollowUpAt && (
                              <span className="inline-flex items-center gap-1 text-[var(--mp-text-secondary)] tabular-nums">
                                <Calendar className="h-3 w-3" aria-hidden="true" />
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
                              className="w-full rounded-[4px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] px-2 py-1 text-[11px] text-[var(--mp-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--mp-focus-ring)] disabled:opacity-60"
                            >
                              <option value={lead.status}>Stage: {lead.status}</option>
                              {nextStages.map((s) => (
                                <option key={s} value={s}>
                                  Move → {s}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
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
          setDetailLead(updated);
          setLeads((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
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
