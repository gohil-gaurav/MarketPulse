import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowLeft,
  Briefcase,
  Building2,
  CircleDot,
  ExternalLink,
  Flame,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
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
import { CompanyActivityTimeline } from '@/features/activities/CompanyActivityTimeline';
import { ConvertEnquiryModal } from '@/features/activities/ConvertEnquiryModal';
import { CompanyStatusBadge } from '@/features/companies/CompanyBadges';
import { CompanyFormModal } from '@/features/companies/CompanyFormModal';
import { ContactFormModal } from '@/features/contacts/ContactFormModal';
import { LeadDetailsModal } from '@/features/leads/LeadDetailsModal';
import { LeadFormModal } from '@/features/leads/LeadFormModal';
import { LeadStageBadge } from '@/features/leads/LeadStageBadge';
import { TaskFormModal } from '@/features/tasks/TaskFormModal';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { listActivities } from '@/services/activityService';
import { archiveCompany, getCompanyById, getCompanyIntent } from '@/services/companyService';
import { deleteContact, listContacts } from '@/services/contactService';
import { listLeads } from '@/services/leadService';
import { extractApiError } from '@/utils/apiError';
import { formatINR, formatISTDate, formatISTDateTime } from '@/utils/formatters';

const INTENT_RULES = [
  { key: 'homepageVisits', label: 'Homepage Visit', weight: 5 },
  { key: 'productVisits', label: 'Product Page Visit', weight: 10 },
  { key: 'pricingVisits', label: 'Pricing Page Visit', weight: 20 },
  { key: 'brochureDownloads', label: 'Brochure Download', weight: 15 },
  { key: 'contactSubmissions', label: 'Contact Form Submission', weight: 30 },
  { key: 'repeatedVisits', label: 'Repeated Website Visit', weight: 10 },
];

function getWebsiteDisplay(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return {
      href: parsed.href,
      host: parsed.hostname.replace(/^www\./, ''),
    };
  } catch {
    return null;
  }
}

function getIntentVisual(level) {
  if (level === 'High Intent') {
    return {
      label: 'High Intent',
      strokeClass: 'stroke-emerald-600 dark:stroke-emerald-400',
      badgeClass:
        'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      Icon: Flame,
    };
  }
  if (level === 'Medium Intent') {
    return {
      label: 'Medium Intent',
      strokeClass: 'stroke-amber-500 dark:stroke-amber-400',
      badgeClass:
        'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
      Icon: AlertTriangle,
    };
  }
  return {
    label: 'Low Intent',
    strokeClass: 'stroke-slate-400 dark:stroke-slate-500',
    badgeClass:
      'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300',
    Icon: CircleDot,
  };
}

function IntentGauge({ score = 0, level = 'Low Intent' }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeScore / 100) * circumference;
  const visual = getIntentVisual(level);
  const LevelIcon = visual.Icon;

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] p-3.5">
      <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
        <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            strokeWidth="8"
            className="stroke-[var(--mp-border)]"
          />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={`transition-all duration-300 ${visual.strokeClass}`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold leading-none text-[var(--mp-text-primary)] tabular-nums">
            {safeScore}
          </span>
          <span className="mt-0.5 text-[10px] font-medium text-[var(--mp-text-muted)] tabular-nums">
            / 100
          </span>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-xs font-semibold ${visual.badgeClass}`}
        >
          <LevelIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{visual.label}</span>
        </span>
        <p className="text-xs text-[var(--mp-text-secondary)]">
          Rule-based score computed from verified JewelERP activities (0–39 Low, 40–69 Medium, 70–100 High).
        </p>
      </div>
    </div>
  );
}

export function CompanyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();

  const isAdmin = user?.role === 'Admin';
  const isSalesManager = user?.role === 'Sales Manager';
  const isMarketingManager = user?.role === 'Marketing Manager';
  const canEditOrAssign = isAdmin || isSalesManager;
  const canConvertEnquiry = !isMarketingManager;
  const canViewLeads = !isMarketingManager;

  const [company, setCompany] = useState(null);
  const [intentBreakdown, setIntentBreakdown] = useState(null);
  const [processingSummary, setProcessingSummary] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [contactsMeta, setContactsMeta] = useState({ total: 0 });
  const [leads, setLeads] = useState([]);
  const [leadsMeta, setLeadsMeta] = useState({ total: 0 });
  const [activities, setActivities] = useState([]);
  const [activitiesMeta, setActivitiesMeta] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
  });
  const [activitiesError, setActivitiesError] = useState('');
  const [loadingMoreActivities, setLoadingMoreActivities] = useState(false);
  const [convertingActivity, setConvertingActivity] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [refreshingIntent, setRefreshingIntent] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('timeline');

  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [deleteContactTarget, setDeleteContactTarget] = useState(null);
  const [deletingContact, setDeletingContact] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [detailLead, setDetailLead] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const loadDetails = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setActivitiesError('');
    try {
      const [data, contactsRes, leadsRes, activitiesRes] = await Promise.all([
        getCompanyById(id),
        listContacts({ companyId: id, limit: 50 }).catch(() => ({
          contacts: [],
          meta: { total: 0 },
        })),
        canViewLeads
          ? listLeads({ companyId: id, limit: 50 }).catch(() => ({
              leads: [],
              meta: { total: 0 },
            }))
          : Promise.resolve({ leads: [], meta: { total: 0 } }),
        isMarketingManager
          ? Promise.resolve({
              activities: [],
              meta: { page: 1, limit: 10, total: 0, totalPages: 1, hasNextPage: false },
            })
          : listActivities({ companyId: id, page: 1, limit: 10 }).catch((actErr) => ({
              error: extractApiError(actErr, 'Unable to load activities.').message,
              activities: [],
              meta: { page: 1, limit: 10, total: 0, totalPages: 1, hasNextPage: false },
            })),
      ]);
      setCompany(data.company);
      setIntentBreakdown(data.intentBreakdown || data.company?.intentBreakdown || null);
      setProcessingSummary(data.processingSummary || null);
      setContacts(contactsRes.contacts || []);
      setContactsMeta({
        total: contactsRes.meta?.total ?? (contactsRes.contacts || []).length,
      });
      setLeads(leadsRes.leads || []);
      setLeadsMeta({
        total: leadsRes.meta?.total ?? (leadsRes.leads || []).length,
      });
      if (activitiesRes.error) {
        setActivitiesError(activitiesRes.error);
        setActivities([]);
      } else {
        setActivities(activitiesRes.activities || []);
        setActivitiesMeta(
          activitiesRes.meta || {
            page: 1,
            limit: 10,
            total: 0,
            totalPages: 1,
            hasNextPage: false,
          },
        );
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load company details.').message);
    } finally {
      setIsLoading(false);
    }
  }, [id, isMarketingManager, canViewLeads]);

  async function handleLoadMoreActivities() {
    if (loadingMoreActivities || !activitiesMeta.hasNextPage) return;
    const nextPage = (activitiesMeta.page || 1) + 1;
    setLoadingMoreActivities(true);
    try {
      const res = await listActivities({ companyId: id, page: nextPage, limit: 10 });
      setActivities((prev) => {
        const seen = new Set(prev.map((a) => a.id));
        const next = [...prev];
        for (const item of res.activities || []) {
          if (!seen.has(item.id)) next.push(item);
        }
        return next;
      });
      if (res.meta) setActivitiesMeta(res.meta);
    } catch (err) {
      addToast({
        title: 'Unable to load more activities',
        description: extractApiError(err, 'Failed to fetch older activities.').message,
        tone: 'error',
      });
    } finally {
      setLoadingMoreActivities(false);
    }
  }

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
      if (data.processingSummary) setProcessingSummary(data.processingSummary);
      setCompany((prev) =>
        prev
          ? { ...prev, intentScore: data.intentScore, intentLevel: data.intentLevel }
          : prev,
      );
      addToast({
        title: 'Intent refreshed',
        description: 'Latest backend intent score loaded.',
        tone: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Refresh failed',
        description: extractApiError(err, 'Unable to refresh intent breakdown.').message,
        tone: 'error',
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
        tone: 'success',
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
        tone: 'error',
      });
    } finally {
      setArchiving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-20 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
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
  const websiteInfo = getWebsiteDisplay(company.website);
  const intentVisual = getIntentVisual(company.intentLevel);
  const IntentIcon = intentVisual.Icon;

  const summaryCards = [
    {
      label: 'Annual Revenue',
      value: formatINR(company.annualRevenue),
    },
    {
      label: 'Employees',
      value: String(company.employeeCount ?? 0),
    },
    {
      label: 'Contacts',
      value: String(contactsMeta.total),
    },
    ...(canViewLeads
      ? [
          {
            label: 'Leads',
            value: String(leadsMeta.total),
          },
        ]
      : []),
  ];

  return (
    <div className="min-w-0 space-y-5">
      {/* Structured Account Header */}
      <div className="rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-4 sm:p-5">
        <Link
          to="/companies"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--mp-text-secondary)] hover:text-[var(--mp-text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Companies / {company.name}</span>
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] text-[var(--mp-text-primary)]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="break-words text-xl font-semibold tracking-tight text-[var(--mp-text-primary)] sm:text-2xl">
                  {company.name}
                </h1>
                <CompanyStatusBadge status={company.status} isArchived={company.isArchived} />
                <span
                  className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[11px] font-medium tabular-nums ${intentVisual.badgeClass}`}
                >
                  <IntentIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>
                    {company.intentScore ?? 0}/100 · {intentVisual.label}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--mp-text-secondary)]">
                <span>{company.industry}</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {company.location}
                </span>
                <span>
                  Assigned Rep:{' '}
                  <strong className="font-medium text-[var(--mp-text-primary)]">
                    {company.assignedTo ? company.assignedTo.name : 'Unassigned'}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isMarketingManager && !company.isArchived && (
              <Button variant="secondary" size="sm" onClick={() => setTaskModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Task</span>
              </Button>
            )}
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
      </div>

      {/* Compact Summary Cards */}
      <div
        className={`grid gap-3 sm:grid-cols-2 ${
          summaryCards.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        }`}
      >
        {summaryCards.map((item) => (
          <div
            key={item.label}
            className="min-w-0 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] px-4 py-3.5"
          >
            <p className="text-xs font-medium text-[var(--mp-text-secondary)]">{item.label}</p>
            <p className="mt-1 truncate text-xl font-bold tracking-tight text-[var(--mp-text-primary)] tabular-nums">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Two-Column Information & Buying Intent Layout */}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card
          title="Company Information"
          description="Core company profile, commercial attributes, and ownership."
        >
          <dl className="grid gap-x-6 gap-y-3.5 text-sm sm:grid-cols-2">
            <div className="min-w-0">
              <dt className="text-xs text-[var(--mp-text-secondary)]">Industry</dt>
              <dd className="mt-0.5 font-medium text-[var(--mp-text-primary)]">
                {company.industry}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-[var(--mp-text-secondary)]">Location</dt>
              <dd className="mt-0.5 font-medium text-[var(--mp-text-primary)]">
                {company.location}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-[var(--mp-text-secondary)]">Company Size</dt>
              <dd className="mt-0.5 font-medium text-[var(--mp-text-primary)] tabular-nums">
                {company.size} · {company.employeeCount} employees
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-[var(--mp-text-secondary)]">Annual Revenue (INR)</dt>
              <dd className="mt-0.5 font-semibold text-[var(--mp-text-primary)] tabular-nums">
                {formatINR(company.annualRevenue)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-[var(--mp-text-secondary)]">Website</dt>
              <dd className="mt-0.5 font-medium text-[var(--mp-text-primary)]">
                {websiteInfo ? (
                  <a
                    href={websiteInfo.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={websiteInfo.href}
                    className="inline-flex max-w-full items-center gap-1.5 text-[var(--mp-text-primary)] hover:underline"
                  >
                    <span className="truncate">{websiteInfo.host}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-[var(--mp-text-secondary)]">Assigned Representative</dt>
              <dd className="mt-0.5 truncate font-medium text-[var(--mp-text-primary)]">
                {company.assignedTo
                  ? `${company.assignedTo.name} (${company.assignedTo.email})`
                  : 'Unassigned'}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-[var(--mp-text-secondary)]">Created</dt>
              <dd className="mt-0.5 text-xs text-[var(--mp-text-primary)] tabular-nums">
                {formatISTDateTime(company.createdAt)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-[var(--mp-text-secondary)]">Last Updated</dt>
              <dd className="mt-0.5 text-xs text-[var(--mp-text-primary)] tabular-nums">
                {formatISTDateTime(company.updatedAt)}
              </dd>
            </div>
            {company.isArchived && (
              <div className="min-w-0 sm:col-span-2">
                <dt className="text-xs text-[var(--mp-text-secondary)]">Archived At</dt>
                <dd className="mt-0.5 text-xs text-[var(--mp-text-primary)] tabular-nums">
                  {formatISTDateTime(company.archivedAt)}
                </dd>
              </div>
            )}
          </dl>
        </Card>

        <Card
          title="Buying Intent Breakdown"
          description="Database-derived score from completed JewelERP activities."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefreshIntent}
              isLoading={refreshingIntent}
              aria-label="Refresh intent breakdown"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
          }
        >
          <div className="space-y-4 text-sm">
            <IntentGauge
              score={company.intentScore ?? 0}
              level={company.intentLevel || 'Low Intent'}
            />

            <div className="divide-y divide-[var(--mp-border)]">
              {INTENT_RULES.map((rule) => {
                const count = Number(breakdown[rule.key] || 0);
                const pts = count * rule.weight;
                return (
                  <div
                    key={rule.key}
                    className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 text-xs"
                  >
                    <span className="text-[var(--mp-text-secondary)]">
                      {rule.label} (+{rule.weight})
                    </span>
                    <span className="font-medium text-[var(--mp-text-primary)] tabular-nums">
                      ×{count} = {pts} pts
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] px-3 py-2 text-xs">
              <span className="text-[var(--mp-text-secondary)]">
                Raw:{' '}
                <strong className="text-[var(--mp-text-primary)] tabular-nums">
                  {breakdown.rawPoints ?? 0}
                </strong>{' '}
                · Capped:{' '}
                <strong className="text-[var(--mp-text-primary)] tabular-nums">
                  {breakdown.cappedPoints ?? company.intentScore ?? 0}/100
                </strong>
              </span>
              <span className="text-[var(--mp-text-secondary)] tabular-nums">
                {breakdown.lastCalculatedAt
                  ? `Last processed: ${formatISTDateTime(breakdown.lastCalculatedAt)}`
                  : 'No completed activities yet'}
              </span>
            </div>

            {processingSummary &&
              (processingSummary.pendingCount > 0 ||
                processingSummary.failedCount > 0 ||
                processingSummary.unlinkedCount > 0) && (
                <div className="rounded-[6px] border border-[var(--mp-border)] px-3 py-2 text-xs text-[var(--mp-text-secondary)]">
                  Processing queue:{' '}
                  {processingSummary.pendingCount > 0 && (
                    <span className="mr-2 font-medium text-[var(--mp-text-primary)]">
                      {processingSummary.pendingCount} pending
                    </span>
                  )}
                  {processingSummary.failedCount > 0 && (
                    <span className="mr-2 font-medium text-amber-600 dark:text-amber-400">
                      {processingSummary.failedCount} failed (retryable)
                    </span>
                  )}
                  {processingSummary.unlinkedCount > 0 && (
                    <span>{processingSummary.unlinkedCount} unlinked</span>
                  )}
                </div>
              )}
          </div>
        </Card>
      </div>

      {/* Related Data Tabs */}
      <div className="space-y-4">
        <div
          className="flex flex-wrap items-center gap-1 border-b border-[var(--mp-border)]"
          role="tablist"
          aria-label="Company related records"
        >
          {[
            {
              key: 'timeline',
              label: `Activity Timeline (${activitiesMeta.total ?? activities.length})`,
              icon: Activity,
            },
            {
              key: 'contacts',
              label: `Contacts (${contactsMeta.total})`,
              icon: Users,
            },
            ...(canViewLeads
              ? [
                  {
                    key: 'leads',
                    label: `Leads (${leadsMeta.total})`,
                    icon: Briefcase,
                  },
                ]
              : []),
          ].map((tab) => {
            const TabIcon = tab.icon;
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors ${
                  selected
                    ? 'border-[var(--mp-primary)] text-[var(--mp-text-primary)]'
                    : 'border-transparent text-[var(--mp-text-secondary)] hover:text-[var(--mp-text-primary)]'
                }`}
              >
                <TabIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'timeline' &&
          (isMarketingManager ? (
            <EmptyState
              icon={Activity}
              title="Activity timeline restricted"
              description="Marketing Managers view account targeting summaries; detailed visitor timelines are scoped to Sales and Admin roles."
            />
          ) : (
            <CompanyActivityTimeline
              activities={activities}
              meta={activitiesMeta}
              isLoading={isLoading}
              isLoadingMore={loadingMoreActivities}
              error={activitiesError}
              canConvert={canConvertEnquiry}
              isArchived={company.isArchived}
              onLoadMore={handleLoadMoreActivities}
              onConvertEnquiry={(act) => setConvertingActivity(act)}
            />
          ))}

        {activeTab === 'contacts' && (
          <Card
            title={`Company Contacts (${contactsMeta.total})`}
            description="Stakeholders and decision-makers associated with this account."
            action={
              !company.isArchived && (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingContact(null);
                    setContactModalOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Contact</span>
                </Button>
              )
            }
          >
            {contacts.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No contacts linked yet"
                description="Add a decision-maker or stakeholder for this company."
              />
            ) : (
              <div className="divide-y divide-[var(--mp-border)]">
                {contacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--mp-text-primary)]">
                        {c.fullName}
                      </p>
                      <p className="break-words text-xs text-[var(--mp-text-secondary)]">
                        {c.designation} · {c.email} · <span className="tabular-nums">{c.phone}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[var(--mp-text-secondary)] tabular-nums">
                        {formatISTDate(c.createdAt)}
                      </span>
                      {!company.isArchived && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingContact(c);
                            setContactModalOpen(true);
                          }}
                          aria-label={`Edit ${c.fullName}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      )}
                      {canEditOrAssign && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteContactTarget(c)}
                          aria-label={`Delete ${c.fullName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {activeTab === 'leads' && canViewLeads && (
          <Card
            title={`Company Leads (${leadsMeta.total})`}
            description="Sales opportunities and pipeline stages associated with this account."
            action={
              !company.isArchived && (
                <Button size="sm" onClick={() => setLeadModalOpen(true)}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Create Lead</span>
                </Button>
              )
            }
          >
            {leads.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No leads recorded yet"
                description="Create a sales opportunity linked to a contact from this company."
              />
            ) : (
              <div className="divide-y divide-[var(--mp-border)]">
                {leads.map((lead) => (
                  <div
                    key={lead.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setDetailLead(lead)}
                        className="text-left text-sm font-medium text-[var(--mp-text-primary)] hover:underline"
                      >
                        {lead.title}
                      </button>
                      <p className="text-xs text-[var(--mp-text-secondary)]">
                        {lead.contact?.fullName || 'Contact'} · Owner:{' '}
                        {lead.assignedRep?.name || 'Unassigned'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-[var(--mp-text-primary)] tabular-nums">
                        {formatINR(lead.estimatedValue)}
                      </span>
                      <LeadStageBadge status={lead.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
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
        isLoading={archiving}
        title="Archive Company"
        description={`Archive "${company.name}"? Its status will be set to Inactive while preserving historical relationships and analytics.`}
        confirmLabel="Archive Company"
      />

      <ContactFormModal
        open={contactModalOpen}
        onClose={() => {
          setContactModalOpen(false);
          setEditingContact(null);
        }}
        contact={editingContact}
        lockedCompany={{ id: company._id || id, name: company.name }}
        onSaved={loadDetails}
      />

      <ConfirmDialog
        open={Boolean(deleteContactTarget)}
        onClose={() => setDeleteContactTarget(null)}
        onConfirm={async () => {
          if (!deleteContactTarget || deletingContact) return;
          setDeletingContact(true);
          try {
            await deleteContact(deleteContactTarget.id);
            addToast({
              title: 'Contact deleted',
              description: `${deleteContactTarget.fullName} has been removed.`,
              tone: 'success',
            });
            setDeleteContactTarget(null);
            loadDetails();
          } catch (err) {
            addToast({
              title: 'Cannot delete contact',
              description: extractApiError(err, 'Unable to delete contact.').message,
              tone: 'error',
            });
          } finally {
            setDeletingContact(false);
          }
        }}
        isLoading={deletingContact}
        title="Delete Contact"
        description={
          deleteContactTarget
            ? `Delete ${deleteContactTarget.fullName}? Contacts linked to active leads cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Contact"
        tone="danger"
      />

      {canViewLeads && (
        <>
          <LeadFormModal
            open={leadModalOpen}
            onClose={() => setLeadModalOpen(false)}
            lockedCompany={{ id: company._id || id, name: company.name }}
            onSaved={loadDetails}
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
        </>
      )}

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        initialCompanyId={company._id || id}
        onSaved={loadDetails}
      />

      <ConvertEnquiryModal
        key={convertingActivity?.id || 'convert-enquiry'}
        open={Boolean(convertingActivity)}
        onClose={() => setConvertingActivity(null)}
        activity={convertingActivity}
        company={{
          id: company._id || id,
          name: company.name,
          assignedTo: company.assignedTo?._id || '',
        }}
        contacts={contacts}
        onConverted={() => {
          setConvertingActivity(null);
          loadDetails();
        }}
      />
    </div>
  );
}

export default CompanyDetailsPage;
