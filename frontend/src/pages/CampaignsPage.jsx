import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Calendar, Edit2, Eye, Megaphone, Plus, Target } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Select } from '@/components/common/Select';
import { Skeleton } from '@/components/common/Skeleton';
import { Pagination } from '@/components/data/Pagination';
import { SearchInput } from '@/components/data/SearchInput';
import { useToast } from '@/hooks/useToast';
import { CampaignFormModal } from '@/features/campaigns/CampaignFormModal';
import {
  createCampaign,
  deleteCampaign,
  listCampaigns,
  updateCampaign,
} from '@/services/campaignService';

function getStatusVariant(status) {
  if (status === 'Active') return 'success';
  if (status === 'Completed') return 'info';
  return 'neutral';
}

function formatDate(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

export function CampaignsPage() {
  const { addToast } = useToast();

  const [campaigns, setCampaigns] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await listCampaigns({
        page,
        limit: 10,
        status: statusFilter || undefined,
        search: search || undefined,
      });
      setCampaigns(result.campaigns);
      setMeta(result.meta);
    } catch (err) {
      setError(
        err?.response?.data?.error?.message || 'Failed to load marketing campaigns.',
      );
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchCampaigns();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchCampaigns]);

  async function handleSaveCampaign(payload) {
    if (editingCampaign) {
      await updateCampaign(editingCampaign.id, payload);
      addToast({ title: 'Campaign updated', variant: 'success' });
    } else {
      await createCampaign(payload);
      addToast({ title: 'Campaign created', variant: 'success' });
    }
    setEditingCampaign(null);
    await fetchCampaigns();
  }

  async function handleConfirmArchive() {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const res = await deleteCampaign(archiveTarget.id);
      addToast({
        title: res.deleted ? 'Draft campaign deleted' : 'Campaign archived',
        variant: 'success',
      });
      setArchiveTarget(null);
      await fetchCampaigns();
    } catch (err) {
      addToast({
        title: 'Action failed',
        description: err?.response?.data?.error?.message || 'Could not archive campaign.',
        variant: 'error',
      });
    } finally {
      setArchiving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Workspace / Campaigns
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Marketing Campaigns
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Define target audience criteria, snapshot campaign accounts, and track attributed conversion performance.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingCampaign(null);
            setFormOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Campaign
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <SearchInput
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search campaigns by name, industry, or location..."
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'Draft', label: 'Draft' },
              { value: 'Active', label: 'Active' },
              { value: 'Completed', label: 'Completed' },
            ]}
          />
        </div>
      </Card>

      {error ? <ErrorAlert message={error} onRetry={fetchCampaigns} /> : null}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : campaigns.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No campaigns found"
          description={
            search || statusFilter
              ? 'Try adjusting your search or status filter.'
              : 'Create your first marketing campaign to target high-intent jewellery accounts.'
          }
          action={
            !search && !statusFilter ? (
              <Button
                onClick={() => {
                  setEditingCampaign(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Create Campaign
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-3">
          {campaigns.map((campaign) => (
            <Card key={campaign.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/campaigns/${campaign.id}`}
                      className="text-base font-semibold text-neutral-900 hover:underline dark:text-neutral-100"
                    >
                      {campaign.name}
                    </Link>
                    <Badge variant={getStatusVariant(campaign.status)}>{campaign.status}</Badge>
                    {campaign.targetReachedAt ? (
                      <Badge variant="success">Target Reached</Badge>
                    ) : null}
                  </div>

                  <p className="line-clamp-2 text-sm text-neutral-600 dark:text-neutral-400">
                    {campaign.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="inline-flex items-center gap-1">
                      <Target className="h-3.5 w-3.5" />
                      {campaign.targetIndustry} · {campaign.targetLocation} · Intent ≥{' '}
                      {campaign.minIntentScore}
                      {campaign.targetCompanySizes?.length > 0
                        ? ` · ${campaign.targetCompanySizes.join(', ')}`
                        : ''}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(campaign.startDate)} – {formatDate(campaign.endDate)}
                    </span>
                    <span className="font-medium text-neutral-700 dark:text-neutral-300">
                      {campaign.targetedCompaniesCount ?? 0} targeted accounts
                    </span>
                    <span>
                      Goal: {campaign.targetGoal}{' '}
                      {campaign.targetMetric === 'enquiries' ? 'enquiries' : 'converted leads'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link to={`/campaigns/${campaign.id}`}>
                    <Button variant="secondary" size="sm">
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Analytics
                    </Button>
                  </Link>
                  {campaign.status !== 'Completed' && !campaign.isArchived ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditingCampaign(campaign);
                        setFormOpen(true);
                      }}
                    >
                      <Edit2 className="mr-1.5 h-3.5 w-3.5" />
                      Edit
                    </Button>
                  ) : null}
                  {!campaign.isArchived ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setArchiveTarget(campaign)}
                      aria-label={`Archive ${campaign.name}`}
                    >
                      <Archive className="h-4 w-4 text-neutral-500" />
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        </div>
      )}

      <CampaignFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingCampaign(null);
        }}
        initialCampaign={editingCampaign}
        onSubmit={handleSaveCampaign}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        loading={archiving}
        title={archiveTarget?.status === 'Draft' ? 'Delete or Archive Draft Campaign' : 'Archive Campaign'}
        description={`Are you sure you want to ${
          archiveTarget?.status === 'Draft' ? 'delete/archive' : 'archive'
        } "${archiveTarget?.name}"? Historical attribution records are preserved when archived.`}
        confirmLabel="Confirm"
        variant="danger"
      />
    </div>
  );
}

export default CampaignsPage;
