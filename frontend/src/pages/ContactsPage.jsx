import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, RotateCcw, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Select } from '@/components/common/Select';
import { DataTable } from '@/components/data/DataTable';
import { Pagination } from '@/components/data/Pagination';
import { SearchInput } from '@/components/data/SearchInput';
import { ContactFormModal } from '@/features/contacts/ContactFormModal';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { listCompanies } from '@/services/companyService';
import { deleteContact, listContacts } from '@/services/contactService';
import { extractApiError } from '@/utils/apiError';
import { formatISTDate } from '@/utils/formatters';

export function ContactsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const canDelete = user?.role === 'Admin' || user?.role === 'Sales Manager';
  const canCreateEdit =
    user?.role === 'Admin' ||
    user?.role === 'Sales Manager' ||
    user?.role === 'Sales Representative';

  const [search, setSearch] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    let active = true;
    listCompanies({ limit: 50, sortBy: 'createdAt', sortOrder: 'desc' })
      .then((data) => {
        if (active) setCompanies(data.companies || []);
      })
      .catch(() => {
        if (active) setCompanies([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchContacts = useCallback(async () => {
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
    if (companyId) params.companyId = companyId;

    try {
      const data = await listContacts(params, { signal: controller.signal });
      if (reqId !== requestSeqRef.current) return;
      setContacts(data.contacts || []);
      setMeta(data.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      if (reqId !== requestSeqRef.current) return;
      setError(extractApiError(err, 'Failed to load contacts.').message);
    } finally {
      if (reqId === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [page, sortBy, sortOrder, search, companyId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchContacts();
    }, 0);
    return () => {
      clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
  }, [fetchContacts]);

  const handleDebouncedSearch = useCallback((value) => {
    setSearch((prev) => {
      if (prev === value) return prev;
      setPage(1);
      return value;
    });
  }, []);

  const handleResetFilters = () => {
    setSearch('');
    setCompanyId('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteContact(deleteTarget.id);
      addToast({
        title: 'Contact deleted',
        description: `${deleteTarget.fullName} has been removed.`,
        tone: 'success',
      });
      setDeleteTarget(null);
      fetchContacts();
    } catch (err) {
      addToast({
        title: 'Cannot delete contact',
        description: extractApiError(err, 'Unable to delete contact.').message,
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Contact',
      render: (row) => (
        <div className="min-w-[160px]">
          <p className="font-medium text-[var(--mp-text-primary)]">{row.fullName}</p>
          <p className="text-xs text-[var(--mp-text-secondary)]">{row.designation}</p>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email & Phone',
      render: (row) => (
        <div className="min-w-[180px]">
          <p className="text-sm text-[var(--mp-text-primary)]">{row.email}</p>
          <p className="text-xs text-[var(--mp-text-secondary)] tabular-nums">{row.phone}</p>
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
            className="text-sm font-medium text-[var(--mp-text-primary)] hover:underline"
          >
            {row.company.name}
          </Link>
        ) : (
          <span className="text-xs text-[var(--mp-text-secondary)]">—</span>
        ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (row) => (
        <span className="text-xs text-[var(--mp-text-secondary)] tabular-nums">
          {formatISTDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {canCreateEdit && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditingContact(row);
                setFormOpen(true);
              }}
              aria-label={`Edit ${row.fullName}`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
          {canDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(row)}
              aria-label={`Delete ${row.fullName}`}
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
            Workspace / Contacts
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--mp-text-primary)]">
            Contacts
          </h1>
          <p className="mt-1 text-sm text-[var(--mp-text-secondary)]">
            Stakeholders and decision-makers associated with authorized companies.
          </p>
        </div>

        {canCreateEdit && (
          <Button
            onClick={() => {
              setEditingContact(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Contact</span>
          </Button>
        )}
      </div>

      <div className="grid gap-3 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput
          label="Search contacts"
          value={search}
          onDebouncedChange={handleDebouncedSearch}
          placeholder="Search by name or email..."
        />

        <Select
          label="Company"
          value={companyId}
          onChange={(e) => {
            setCompanyId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All authorized companies</option>
          {companies.map((c) => (
            <option key={c._id || c.id} value={c._id || c.id}>
              {c.name}
            </option>
          ))}
        </Select>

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
          <option value="createdAt:asc">Oldest first</option>
          <option value="firstName:asc">Name (A–Z)</option>
          <option value="firstName:desc">Name (Z–A)</option>
          <option value="email:asc">Email (A–Z)</option>
        </Select>

        <div className="flex items-end">
          <Button variant="secondary" onClick={handleResetFilters} className="w-full sm:w-auto">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {error && <ErrorAlert title="Unable to load contacts" message={error} />}

      <DataTable
        columns={columns}
        rows={contacts}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        emptyState={
          <EmptyState
            icon={Users}
            title="No contacts found"
            description={
              search || companyId
                ? 'Try adjusting your search or company filter.'
                : 'Add your first stakeholder contact to begin tracking opportunities.'
            }
            action={
              canCreateEdit && !search && !companyId ? (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingContact(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Contact</span>
                </Button>
              ) : undefined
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

      <ContactFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingContact(null);
        }}
        contact={editingContact}
        onSaved={fetchContacts}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
        title="Delete Contact"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.fullName}" (${deleteTarget.email})? Contacts referenced by existing leads cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Contact"
        tone="danger"
      />
    </div>
  );
}

export default ContactsPage;
