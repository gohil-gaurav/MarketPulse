import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Edit2,
  Info,
  Lock,
  Plus,
  Target,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Dialog } from '@/components/common/Dialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Skeleton } from '@/components/common/Skeleton';
import { useToast } from '@/hooks/useToast';
import { CampaignFormModal } from '@/features/campaigns/CampaignFormModal';
import {
  addCampaignAccounts,
  findTargetCompanies,
  getCampaignById,
  removeCampaignAccount,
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

export function CampaignDetailsPage() {
  const { id } = useParams();
  const { addToast } = useToast();

  const [campaign, setCampaign] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [addAccountsOpen, setAddAccountsOpen] = useState(false);
  const [candidateCompanies, setCandidateCompanies] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [savingAccounts, setSavingAccounts] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getCampaignById(id);
      setCampaign(data.campaign);
      setAccounts(data.accounts || []);
      setMetrics(data.metrics || null);
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to load campaign details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadDetails();
    });
    return () => {
      cancelled = true;
    };
  }, [loadDetails]);

  async function handleUpdateCampaign(payload) {
    await updateCampaign(id, payload);
    addToast({ title: 'Campaign updated', variant: 'success' });
    await loadDetails();
  }

  async function openAddAccountsModal() {
    if (!campaign) return;
    setAddAccountsOpen(true);
    setLoadingCandidates(true);
    try {
      const existingSet = new Set(accounts.map((a) => a.companyId));
      const baseParams = {
        industry: campaign.targetIndustry,
        location: campaign.targetLocation,
        minIntentScore: campaign.minIntentScore,
        sizes:
          campaign.targetCompanySizes?.length > 0
            ? campaign.targetCompanySizes.join(',')
            : undefined,
        limit: 100,
      };
      const firstPage = await findTargetCompanies({ ...baseParams, page: 1 });
      const allMatches = [...firstPage.companies];
      const totalPages = firstPage.meta?.totalPages || 1;
      for (let p = 2; p <= totalPages; p += 1) {
        const nextRes = await findTargetCompanies({ ...baseParams, page: p });
        allMatches.push(...nextRes.companies);
      }
      const available = allMatches.filter((c) => !existingSet.has(c.id));
      setCandidateCompanies(available);
      setSelectedIds(available.map((c) => c.id));
    } catch (err) {
      addToast({
        title: 'Could not query matching companies',
        description: err?.response?.data?.error?.message || err.message,
        variant: 'error',
      });
    } finally {
      setLoadingCandidates(false);
    }
  }

  async function handleAddAccounts() {
    if (selectedIds.length === 0) return;
    setSavingAccounts(true);
    try {
      const res = await addCampaignAccounts(id, selectedIds);
      addToast({
        title: `Added ${res.addedCount} account(s) to campaign snapshot`,
        variant: 'success',
      });
      setAddAccountsOpen(false);
      await loadDetails();
    } catch (err) {
      addToast({
        title: 'Failed to add accounts',
        description: err?.response?.data?.error?.message || err.message,
        variant: 'error',
      });
    } finally {
      setSavingAccounts(false);
    }
  }

  async function handleRemoveAccount(companyId) {
    try {
      await removeCampaignAccount(id, companyId);
      addToast({ title: 'Removed account from draft snapshot', variant: 'success' });
      await loadDetails();
    } catch (err) {
      addToast({
        title: 'Cannot remove account',
        description: err?.response?.data?.error?.message || err.message,
        variant: 'error',
      });
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20 w-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="space-y-4">
        <Link to="/campaigns" className="inline-flex items-center gap-1.5 text-sm text-neutral-600 hover:text-neutral-900">
          <ArrowLeft className="h-4 w-4" /> Back to Campaigns
        </Link>
        <ErrorAlert message={error || 'Campaign not found.'} onRetry={loadDetails} />
      </div>
    );
  }

  const isCompleted = campaign.status === 'Completed' || campaign.isArchived;
  const isDraft = campaign.status === 'Draft' && !campaign.isArchived;

  const funnelData = [
    { stage: 'Targeted', count: metrics?.totalTargetedCompanies ?? 0 },
    { stage: 'Contacts', count: metrics?.totalContactsTargeted ?? 0 },
    { stage: 'Enquiries', count: metrics?.enquiries ?? 0 },
    { stage: 'Attributed Leads', count: metrics?.totalAttributedLeads ?? 0 },
    { stage: 'Converted', count: metrics?.convertedLeads ?? 0 },
  ];

  const currentTargetProgress =
    campaign.targetMetric === 'enquiries'
      ? metrics?.enquiries ?? 0
      : metrics?.convertedLeads ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/campaigns"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Campaigns
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--mp-text-primary)]">
              {campaign.name}
            </h1>
            <Badge variant={getStatusVariant(campaign.status)}>{campaign.status}</Badge>
            {campaign.targetReachedAt ? (
              <Badge variant="success">Target Reached</Badge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-[var(--mp-text-secondary)]">
            {campaign.description}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[var(--mp-text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Target className="h-3.5 w-3.5" />
              {campaign.targetIndustry} · {campaign.targetLocation} · Intent ≥ {campaign.minIntentScore}
              {campaign.targetCompanySizes?.length > 0
                ? ` · ${campaign.targetCompanySizes.join(', ')}`
                : ''}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(campaign.startDate)} – {formatDate(campaign.endDate)}
            </span>
          </div>
        </div>

        {!isCompleted ? (
          <Button variant="secondary" onClick={() => setEditOpen(true)}>
            <Edit2 className="mr-1.5 h-4 w-4" />
            Edit Campaign
          </Button>
        ) : null}
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] px-4 py-3 text-xs text-[var(--mp-text-secondary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mp-text-muted)]" />
        <span>
          Attribution reflects persisted snapshot accounts (CampaignAccounts), JewelERP demo website enquiries, and attributed leads within the campaign date window. External email/ad delivery is simulated and not required.
        </span>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-4">
          <p className="text-xs font-medium text-[var(--mp-text-secondary)]">Targeted Companies</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--mp-text-primary)]">
            {metrics?.totalTargetedCompanies ?? 0}
          </p>
          <p className="mt-1 text-xs text-[var(--mp-text-muted)]">Snapshot membership</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-[var(--mp-text-secondary)]">Contacts Targeted</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--mp-text-primary)]">
            {metrics?.totalContactsTargeted ?? 0}
          </p>
          <p className="mt-1 text-xs text-[var(--mp-text-muted)]">Across targeted accounts</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-[var(--mp-text-secondary)]">Website Enquiries</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--mp-text-primary)]">
            {metrics?.enquiries ?? 0}
          </p>
          <p className="mt-1 text-xs text-[var(--mp-text-muted)]">Contact form submissions</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-[var(--mp-text-secondary)]">Converted Leads</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--mp-text-primary)]">
            {metrics?.convertedLeads ?? 0}
            <span className="ml-1 text-sm font-normal text-[var(--mp-text-muted)]">
              / {metrics?.totalAttributedLeads ?? 0} leads
            </span>
          </p>
          <p className="mt-1 text-xs text-[var(--mp-text-muted)]">
            Goal: {currentTargetProgress}/{campaign.targetGoal}{' '}
            {campaign.targetMetric === 'enquiries' ? 'enquiries' : 'converted'}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-[var(--mp-text-secondary)]">Conversion Rate</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--mp-text-primary)]">
            {metrics?.campaignConversionRate ?? 0}%
          </p>
          <p className="mt-1 text-xs text-[var(--mp-text-muted)]">
            Account rate: {metrics?.accountConversionRate ?? 0}%
          </p>
        </Card>
      </div>

      {/* Funnel Chart */}
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--mp-text-primary)]">
              Campaign Conversion Funnel
            </h2>
            <p className="text-xs text-[var(--mp-text-secondary)]">
              Real-time MongoDB attribution from snapshot accounts to converted leads.
            </p>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnelData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--mp-chart-grid)" />
              <XAxis dataKey="stage" tick={{ fontSize: 12, fill: 'var(--mp-chart-axis)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--mp-chart-axis)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--mp-chart-tooltip-bg)',
                  borderColor: 'var(--mp-chart-tooltip-border)',
                  color: 'var(--mp-chart-tooltip-text)',
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Snapshot Targeted Accounts */}
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--mp-text-primary)]">
              Snapshot Targeted Accounts ({accounts.length})
            </h2>
            <p className="text-xs text-[var(--mp-text-secondary)]">
              {isDraft
                ? 'Add or remove accounts while the campaign is in Draft.'
                : 'Removal is locked once Active to preserve attribution denominators.'}
            </p>
          </div>
          {!isCompleted ? (
            <Button size="sm" onClick={openAddAccountsModal}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Matching Accounts
            </Button>
          ) : null}
        </div>

        {accounts.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No accounts in campaign snapshot"
            description="Add matching companies to track contacts, enquiries, and attributed conversions."
            action={
              !isCompleted ? (
                <Button size="sm" onClick={openAddAccountsModal}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Add Accounts
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--mp-border)] text-xs uppercase text-[var(--mp-text-secondary)]">
                  <th className="py-2.5 pr-4 font-medium">Company</th>
                  <th className="py-2.5 pr-4 font-medium">Industry & Location</th>
                  <th className="py-2.5 pr-4 font-medium">Size</th>
                  <th className="py-2.5 pr-4 font-medium">Intent (At Selection → Now)</th>
                  <th className="py-2.5 pr-4 font-medium">Matched</th>
                  <th className="py-2.5 text-right font-medium">Snapshot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--mp-border)]">
                {accounts.map((acc) => (
                  <tr key={acc.companyId}>
                    <td className="py-3 pr-4 font-medium text-[var(--mp-text-primary)]">
                      {acc.name}
                    </td>
                    <td className="py-3 pr-4 text-[var(--mp-text-secondary)]">
                      {acc.industry} · {acc.location}
                    </td>
                    <td className="py-3 pr-4 text-[var(--mp-text-secondary)]">
                      {acc.size}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={acc.currentIntentScore >= 70 ? 'success' : 'neutral'}>
                        {acc.intentScoreAtSelection} → {acc.currentIntentScore}/100
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-xs text-[var(--mp-text-muted)]">
                      {formatDate(acc.matchedAt)}
                    </td>
                    <td className="py-3 text-right">
                      {isDraft ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveAccount(acc.companyId)}
                          aria-label={`Remove ${acc.name}`}
                        >
                          <Trash2 className="h-4 w-4 text-[var(--mp-text-muted)]" />
                        </Button>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-xs text-[var(--mp-text-muted)]"
                          title="Snapshot removal is locked in Active/Completed campaigns"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Locked
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <CampaignFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initialCampaign={campaign}
        onSubmit={handleUpdateCampaign}
      />

      <Dialog
        open={addAccountsOpen}
        onClose={() => setAddAccountsOpen(false)}
        maxWidth="640px"
        title="Add Matching Companies"
        description="Select additional active companies matching campaign criteria to add to the snapshot."
      >
        {loadingCandidates ? (
          <div className="space-y-2 py-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : candidateCompanies.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No additional matching companies"
            description="All active companies matching this campaign's criteria are already in the snapshot."
          />
        ) : (
          <div className="space-y-4">
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {candidateCompanies.map((comp) => {
                const checked = selectedIds.includes(comp.id);
                return (
                  <label
                    key={comp.id}
                    className="flex cursor-pointer items-center justify-between rounded-md border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800"
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(comp.id)
                              ? prev.filter((item) => item !== comp.id)
                              : [...prev, comp.id],
                          )
                        }
                      />
                      <span>
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">
                          {comp.name}
                        </span>
                        <span className="block text-xs text-neutral-500">
                          {comp.industry} · {comp.location} · {comp.size}
                        </span>
                      </span>
                    </span>
                    <Badge variant={comp.intentScore >= 70 ? 'success' : 'neutral'}>
                      {comp.intentScore}/100
                    </Badge>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setAddAccountsOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleAddAccounts}
                loading={savingAccounts}
                disabled={selectedIds.length === 0}
              >
                Add {selectedIds.length} Selected
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

export default CampaignDetailsPage;
