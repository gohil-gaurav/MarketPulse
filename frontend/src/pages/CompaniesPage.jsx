import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Archive, Building2, ExternalLink, Pencil, Plus, RotateCcw, UserCheck } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { DataTable } from '@/components/data/DataTable';
import { Pagination } from '@/components/data/Pagination';
import { SearchInput } from '@/components/data/SearchInput';
import { AssignRepDialog } from '@/features/companies/AssignRepDialog';
import { CompanyStatusBadge, IntentScoreBadge } from '@/features/companies/CompanyBadges';
import { CompanyFormModal } from '@/features/companies/CompanyFormModal';
import { useAuth } from '@/hooks/useAuth';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { archiveCompany, listCompanies } from '@/services/companyService';
import { extractApiError } from '@/utils/apiError';
import { COMPANY_SIZES, COMPANY_STATUSES } from '@/utils/constants';
import { formatINR, formatISTDate } from '@/utils/formatters';

export function CompaniesPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAdmin = user?.role === 'Admin';
  const isSalesManager = user?.role === 'Sales Manager';
  const isMarketing = user?.role === 'Marketing Manager';
  const canCreateEditAssign = isAdmin || isSalesManager;
  const canViewDetails = !isMarketing;

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [size, setSize] = useState('');
  const [status, setStatus] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const debouncedIndustry = useDebounce(industry.trim(), 350);
  const debouncedLocation = useDebounce(location.trim(), 350);

  const [companies, setCompanies] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef(null);

  const fetchCompanies = useCallback(async () => {
    const reqId = ++requestSeqRef.current;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError('');

    const params = {
      page,
      limit: 10,
      sortBy,
      sortOrder,
    };
    if (search.trim()) params.search = search.trim();
    if (debouncedIndustry) params.industry = debouncedIndustry;
    if (debouncedLocation) params.location = debouncedLocation;
    if (size) params.size = size;
    if (status) params.status = status;
    if (isAdmin && includeArchived) params.includeArchived = 'true';

    try {
      const data = await listCompanies(params, { signal: controller.signal });
      if (reqId !== requestSeqRef.current) return;
      setCompanies(data.companies || []);
      setMeta(data.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      if (reqId !== requestSeqRef.current) return;
      setError(extractApiError(err, 'Failed to load companies.').message);
    } finally {
      if (reqId === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [page, sortBy, sortOrder, search, debouncedIndustry, debouncedLocation, size, status, isAdmin, includeArchived]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCompanies();
    }, 0);
    return () => {
      clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
  }, [fetchCompanies]);

  const handleDebouncedSearch = useCallback(
    (value) => {
      setSearch((prev) => {
        if (prev === value) return prev;
        setPage(1);
        if (value) {
          setSearchParams({ search: value }, { replace: true });
        } else if (searchParams.has('search')) {
          setSearchParams({}, { replace: true });
        }
        return value;
      });
    },
    [searchParams, setSearchParams],
  );

  function handleSort(columnKey) {
    setPage(1);
    if (sortBy === columnKey) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortOrder('desc');
    }
  }

  function handleResetFilters() {
    setSearch('');
    setIndustry('');
    setLocation('');
    setSize('');
    setStatus('');
    setIncludeArchived(false);
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
    if (searchParams.has('search')) {
      setSearchParams({}, { replace: true });
    }
  }

  async function handleConfirmArchive() {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await archiveCompany(archiveTarget._id);
      addToast({
        title: 'Company archived',
        description: `${archiveTarget.name} has been archived and marked Inactive.`,
        variant: 'success',
      });
      setArchiveTarget(null);
      fetchCompanies();
    } catch (err) {
      addToast({
        title: 'Archive failed',
        description: extractApiError(err, 'Unable to archive company.').message,
        variant: 'error',
      });
    } finally {
      setArchiving(false);
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Company',
      render: (row) => (
        <div className="min-w-[180px]">
          {canViewDetails ? (
            <Link
              to={`/companies/${row._id}`}
              className="font-medium text-[var(--mp-text-primary)] hover:underline"
            >
              {row.name}
            </Link>
          ) : (
            <span className="font-medium text-[var(--mp-text-primary)]">{row.name}</span>
          )}
          {row.website ? (
            <div className="mt-0.5 flex items-center gap-1 text-xs text-[var(--mp-text-secondary)]">
              <a
                href={row.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[var(--mp-text-primary)]"
              >
                <span className="max-w-[180px] truncate">{row.website.replace(/^https?:\/\//i, '')}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          ) : null}
        </div>
      ),
    },
    { key: 'industry', label: 'Industry' },
    { key: 'location', label: 'Location' },
    { key: 'size', label: 'Size' },
    {
      key: 'annualRevenue',
      label: 'Annual Revenue',
      sortable: true,
      cellClassName: 'tabular-nums font-medium',
      render: (row) => formatINR(row.annualRevenue),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <CompanyStatusBadge status={row.status} isArchived={row.isArchived} />,
    },
    {
      key: 'intentScore',
      label: 'Intent',
      sortable: true,
      render: (row) => (
        <IntentScoreBadge score={row.intentScore} level={row.intentLevel} showBar />
      ),
    },
  ];

  if (!isMarketing) {
    columns.push({
      key: 'assignedTo',
      label: 'Assigned Rep',
      render: (row) =>
        row.assignedTo ? (
          <span className="text-sm text-[var(--mp-text-primary)]">{row.assignedTo.name}</span>
        ) : (
          <span className="text-xs text-[var(--mp-text-secondary)]">Unassigned</span>
        ),
    });
  }

  columns.push({
    key: 'createdAt',
    label: 'Created',
    sortable: true,
    cellClassName: 'tabular-nums text-xs text-[var(--mp-text-secondary)]',
    render: (row) => formatISTDate(row.createdAt),
  });

  if (canViewDetails) {
    columns.push({
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Link
            to={`/companies/${row._id}`}
            className="rounded-[6px] px-2 py-1 text-xs font-medium text-[var(--mp-text-secondary)] hover:bg-[var(--mp-bg-hover)] hover:text-[var(--mp-text-primary)]"
          >
            View
          </Link>
          {canCreateEditAssign && !row.isArchived && (
            <>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Edit ${row.name}`}
                onClick={() => {
                  setEditingCompany(row);
                  setFormOpen(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Assign representative for ${row.name}`}
                onClick={() => setAssignTarget(row)}
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </>
          )}
          {isAdmin && !row.isArchived && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Archive ${row.name}`}
              onClick={() => setArchiveTarget(row)}
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      ),
    });
  }

  const hasFilters = Boolean(search || industry || location || size || status || includeArchived);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[var(--mp-text-secondary)]">Workspace / Companies</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--mp-text-primary)]">
            Companies
          </h1>
          <p className="mt-1 text-sm text-[var(--mp-text-secondary)]">
            {isMarketing
              ? 'Read-only account targeting directory for marketing segmentation.'
              : 'Centralized B2B account registry with server-side search, filters, intent sorting, and assignment.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={sortBy === 'intentScore' && sortOrder === 'desc' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => {
              setPage(1);
              if (sortBy === 'intentScore' && sortOrder === 'desc') {
                setSortBy('createdAt');
                setSortOrder('desc');
              } else {
                setSortBy('intentScore');
                setSortOrder('desc');
              }
            }}
            aria-pressed={sortBy === 'intentScore' && sortOrder === 'desc'}
          >
            <span>Prioritize High Intent</span>
          </Button>
          {canCreateEditAssign && (
            <Button
              onClick={() => {
                setEditingCompany(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Company</span>
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-[10px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <SearchInput
              value={search}
              onDebouncedChange={handleDebouncedSearch}
              placeholder="Search by company name..."
              ariaLabel="Search companies by name"
            />
          </div>
          <Input
            aria-label="Filter by industry"
            placeholder="Industry (e.g. Jewellery)"
            value={industry}
            onChange={(e) => {
              setIndustry(e.target.value);
              setPage(1);
            }}
          />
          <Input
            aria-label="Filter by location"
            placeholder="Location (e.g. Mumbai)"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Filter by size"
            value={size}
            onChange={(e) => {
              setSize(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Sizes</option>
            {COMPANY_SIZES.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            {COMPANY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--mp-border)] pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[var(--mp-text-secondary)]">Sort:</span>
              <Select
                aria-label="Sort companies"
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split(':');
                  setSortBy(field);
                  setSortOrder(order);
                  setPage(1);
                }}
                className="h-8 text-xs"
              >
                <option value="createdAt:desc">Newest First</option>
                <option value="intentScore:desc">Intent Score (High–Low)</option>
                <option value="intentScore:asc">Intent Score (Low–High)</option>
                <option value="annualRevenue:desc">Annual Revenue (High–Low)</option>
                <option value="annualRevenue:asc">Annual Revenue (Low–High)</option>
              </Select>
            </div>

            {isAdmin && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--mp-text-secondary)]">
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(e) => {
                    setIncludeArchived(e.target.checked);
                    setPage(1);
                  }}
                  className="h-3.5 w-3.5 rounded border-[var(--mp-border-strong)] accent-[var(--mp-primary)]"
                />
                <span>Include Archived</span>
              </label>
            )}
          </div>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={handleResetFilters}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </Button>
          )}
        </div>
      </div>

      <ErrorAlert message={error} />

      {!isLoading && companies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies found"
          description={
            hasFilters
              ? 'No companies match your current search or filter criteria.'
              : 'No companies are currently available in your scope.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                Reset filters
              </Button>
            ) : canCreateEditAssign ? (
              <Button
                size="sm"
                onClick={() => {
                  setEditingCompany(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Company</span>
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={companies}
            isLoading={isLoading}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
          />
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        </>
      )}

      <CompanyFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingCompany(null);
        }}
        company={editingCompany}
        onSaved={fetchCompanies}
      />

      <AssignRepDialog
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        company={assignTarget}
        onAssigned={fetchCompanies}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        loading={archiving}
        title="Archive Company"
        description={
          archiveTarget
            ? `Archive "${archiveTarget.name}"? Its status will be set to Inactive while preserving historical contacts, leads, activities, and analytics.`
            : ''
        }
        confirmLabel="Archive Company"
      />
    </div>
  );
}

export default CompaniesPage;
