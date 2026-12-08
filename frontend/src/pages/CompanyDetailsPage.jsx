import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  Archive,
  ArrowLeft,
  Briefcase,
  ExternalLink,
  Pencil,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Skeleton } from '@/components/common/Skeleton';
import { AssignRepDialog } from '@/features/companies/AssignRepDialog';
import { CompanyStatusBadge, IntentScoreBadge } from '@/features/companies/CompanyBadges';
import { CompanyFormModal } from '@/features/companies/CompanyFormModal';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { archiveCompany, getCompanyById, getCompanyIntent } from '@/services/companyService';
import { extractApiError } from '@/utils/apiError';
import { formatINR, formatISTDateTime } from '@/utils/formatters';

const INTENT_RULES = [
  { key: 'homepageVisits', label: 'Homepage Visit', weight: 5 },
  { key: 'productVisits', label: 'Product Page Visit', weight: 10 },
  { key: 'pricingVisits', label: 'Pricing Page Visit', weight: 20 },
  { key: 'brochureDownloads', label: 'Brochure Download', weight: 15 },
  { key: 'contactSubmissions', label: 'Contact Form Submission', weight: 30 },
  { key: 'repeatedVisits', label: 'Repeated Website Visit', weight: 10 },
];

export function CompanyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();

  const isAdmin = user?.role === 'Admin';
  const isSalesManager = user?.role === 'Sales Manager';
  const canEditOrAssign = isAdmin || isSalesManager;

  const [company, setCompany] = useState(null);
  const [intentBreakdown, setIntentBreakdown] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [leads, setLeads] = useState([]);
  const [activities, setActivities] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [refreshingIntent, setRefreshingIntent] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('timeline');

  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const loadDetails = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getCompanyById(id);
      setCompany(data.company);
      setIntentBreakdown(data.intentBreakdown || data.company?.intentBreakdown || null);
      setContacts(data.contacts || []);
      setLeads(data.leads || []);
      setActivities(data.activities || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load company details.').message);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDetails();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDetails]);

  async function handleRefreshIntent() {
    setRefreshingIntent(true);
    try {
      const data = await getCompanyIntent(id);
      setIntentBreakdown(data.intentBreakdown);
      setCompany((prev) =>
        prev
          ? { ...prev, intentScore: data.intentScore, intentLevel: data.intentLevel }
          : prev,
      );
      addToast({ title: 'Intent refreshed', description: 'Latest backend intent score loaded.', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Refresh failed',
        description: extractApiError(err, 'Unable to refresh intent breakdown.').message,
        variant: 'error',
      });
    } finally {
      setRefreshingIntent(false);
    }
  }

  async function handleConfirmArchive() {
    if (!company) return;
    setArchiving(true);
    try {
      await archiveCompany(company._id);
      addToast({
        title: 'Company archived',
        description: `${company.name} has been archived and marked Inactive.`,
        variant: 'success',
      });
      setArchiveOpen(false);
      if (isAdmin) {
        loadDetails();
      } else {
        navigate('/companies');
      }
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

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-12 w-full" />
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="space-y-4">
        <Link
          to="/companies"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--mp-text-secondary)] hover:text-[var(--mp-text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Companies</span>
        </Link>
        <ErrorAlert message={error || 'Company not found.'} />
      </div>
    );
  }

  const breakdown = intentBreakdown || company.intentBreakdown || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/companies"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--mp-text-secondary)] hover:text-[var(--mp-text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Companies / {company.name}</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--mp-text-primary)]">
              {company.name}
            </h1>
            <CompanyStatusBadge status={company.status} isArchived={company.isArchived} />
            <IntentScoreBadge score={company.intentScore} level={company.intentLevel} />
          </div>
          <p className="mt-1 text-sm text-[var(--mp-text-secondary)]">
            Assigned Representative:{' '}
            <span className="font-medium text-[var(--mp-text-primary)]">
              {company.assignedTo ? `${company.assignedTo.name} (${company.assignedTo.email})` : 'Unassigned'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEditOrAssign && !company.isArchived && (
            <>
              <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setAssignOpen(true)}>
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Assign Rep</span>
              </Button>
            </>
          )}
          {isAdmin && !company.isArchived && (
            <Button variant="danger" size="sm" onClick={() => setArchiveOpen(true)}>
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Archive</span>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Account Summary" description="Core company profile and commercial attributes.">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[var(--mp-text-secondary)]">Website</dt>
              <dd className="mt-0.5 font-medium text-[var(--mp-text-primary)]">
                {company.website ? (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    <span className="truncate">{company.website}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--mp-text-secondary)]">Industry</dt>
              <dd className="mt-0.5 font-medium text-[var(--mp-text-primary)]">{company.industry}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--mp-text-secondary)]">Location</dt>
              <dd className="mt-0.5 font-medium text-[var(--mp-text-primary)]">{company.location}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--mp-text-secondary)]">Company Size & Headcount</dt>
              <dd className="mt-0.5 font-medium text-[var(--mp-text-primary)] tabular-nums">
                {company.size} ({company.employeeCount} employees)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--mp-text-secondary)]">Annual Revenue (INR)</dt>
              <dd className="mt-0.5 font-semibold text-[var(--mp-text-primary)] tabular-nums">
                {formatINR(company.annualRevenue)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--mp-text-secondary)]">Created</dt>
              <dd className="mt-0.5 text-xs text-[var(--mp-text-primary)] tabular-nums">
                {formatISTDateTime(company.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--mp-text-secondary)]">Last Updated</dt>
              <dd className="mt-0.5 text-xs text-[var(--mp-text-primary)] tabular-nums">
                {formatISTDateTime(company.updatedAt)}
              </dd>
            </div>
            {company.isArchived && (
              <div>
                <dt className="text-xs text-[var(--mp-text-secondary)]">Archived At</dt>
                <dd className="mt-0.5 text-xs text-[var(--mp-text-primary)] tabular-nums">
                  {formatISTDateTime(company.archivedAt)}
                </dd>
              </div>
            )}
          </dl>
        </Card>

        <Card
          title={`Buying Intent Breakdown (${company.intentScore ?? 0}/100)`}
          description="Rule-based scoring summary computed exclusively by the backend."
          action={
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefreshIntent}
              loading={refreshingIntent}
              aria-label="Refresh intent breakdown"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          }
        >
          <div className="space-y-2 text-sm">
            {INTENT_RULES.map((rule) => {
              const count = Number(breakdown[rule.key] || 0);
              const pts = count * rule.weight;
              return (
                <div
                  key={rule.key}
                  className="flex items-center justify-between border-b border-[var(--mp-border)] py-1.5 last:border-none"
                >
                  <span className="text-[var(--mp-text-secondary)]">
                    {rule.label} (+{rule.weight})
                  </span>
                  <span className="tabular-nums font-medium text-[var(--mp-text-primary)]">
                    ×{count} = {pts} pts
                  </span>
                </div>
              );
            })}
            <div className="mt-3 flex items-center justify-between rounded-[6px] bg-[var(--mp-bg-elevated)] px-3 py-2 text-xs">
              <span className="text-[var(--mp-text-secondary)]">
                Raw: <strong className="text-[var(--mp-text-primary)] tabular-nums">{breakdown.rawPoints ?? 0}</strong> ·
                Capped: <strong className="text-[var(--mp-text-primary)] tabular-nums">{breakdown.cappedPoints ?? company.intentScore ?? 0}/100</strong>
              </span>
              <span className="text-[var(--mp-text-secondary)] tabular-nums">
                {breakdown.lastCalculatedAt ? formatISTDateTime(breakdown.lastCalculatedAt) : 'Awaiting activity'}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 border-b border-[var(--mp-border)] pb-2" role="tablist">
          <Button
            variant={activeTab === 'timeline' ? 'primary' : 'ghost'}
            size="sm"
            role="tab"
            aria-selected={activeTab === 'timeline'}
            onClick={() => setActiveTab('timeline')}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Activity Timeline ({activities.length})</span>
          </Button>
          <Button
            variant={activeTab === 'contacts' ? 'primary' : 'ghost'}
            size="sm"
            role="tab"
            aria-selected={activeTab === 'contacts'}
            onClick={() => setActiveTab('contacts')}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Contacts ({contacts.length})</span>
          </Button>
          <Button
            variant={activeTab === 'leads' ? 'primary' : 'ghost'}
            size="sm"
            role="tab"
            aria-selected={activeTab === 'leads'}
            onClick={() => setActiveTab('leads')}
          >
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Leads ({leads.length})</span>
          </Button>
        </div>

        {activeTab === 'timeline' && (
          <EmptyState
            icon={Activity}
            title="No recorded website activities yet"
            description="Public ERP demo website tracking and company activity timelines are scheduled for Phase 08 (MP-034–MP-036) and Phase 09 (MP-037)."
          />
        )}

        {activeTab === 'contacts' && (
          <EmptyState
            icon={Users}
            title="Contacts module pending Phase 07"
            description="Company contact management and directory linking will be connected in Phase 07 (MP-027–MP-028)."
          />
        )}

        {activeTab === 'leads' && (
          <EmptyState
            icon={Briefcase}
            title="Leads module pending Phase 07"
            description="Sales pipeline opportunities and lead conversion tracking will be connected in Phase 07 (MP-029–MP-030)."
          />
        )}
      </div>

      <CompanyFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        company={company}
        onSaved={loadDetails}
      />

      <AssignRepDialog
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        company={company}
        onAssigned={loadDetails}
      />

      <ConfirmDialog
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onConfirm={handleConfirmArchive}
        loading={archiving}
        title="Archive Company"
        description={`Archive "${company.name}"? Its status will be set to Inactive while preserving historical relationships and analytics.`}
        confirmLabel="Archive Company"
      />
    </div>
  );
}

export default CompanyDetailsPage;
