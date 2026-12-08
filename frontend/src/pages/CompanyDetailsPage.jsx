import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  Archive,
  ArrowLeft,
  Briefcase,
  ExternalLink,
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
import { CompanyStatusBadge, IntentProgressBar, IntentScoreBadge } from '@/features/companies/CompanyBadges';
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

  const [company, setCompany] = useState(null);
  const [intentBreakdown, setIntentBreakdown] = useState(null);
  const [processingSummary, setProcessingSummary] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [leads, setLeads] = useState([]);
  const [activities, setActivities] = useState([]);
  const [activitiesMeta, setActivitiesMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1, hasNextPage: false });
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
        listContacts({ companyId: id, limit: 50 }).catch(() => ({ contacts: [] })),
        listLeads({ companyId: id, limit: 50 }).catch(() => ({ leads: [] })),
        isMarketingManager
          ? Promise.resolve({ activities: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1, hasNextPage: false } })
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
      setLeads(leadsRes.leads || []);
      if (activitiesRes.error) {
        setActivitiesError(activitiesRes.error);
        setActivities([]);
      } else {
        setActivities(activitiesRes.activities || []);
        setActivitiesMeta(activitiesRes.meta || { page: 1, limit: 10, total: 0, totalPages: 1, hasNextPage: false });
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load company details.').message);
    } finally {
      setIsLoading(false);
    }
  }, [id, isMarketingManager]);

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
        variant: 'error',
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
          title={`Buying Intent Score (${company.intentScore ?? 0}/100)`}
          description={`Classification: ${company.intentLevel || 'Low Intent'} · Database-derived from completed activities.`}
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
          <div className="space-y-3 text-sm">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--mp-text-primary)]">
                  {company.intentLevel || 'Low Intent'}
                </span>
                <span className="tabular-nums font-semibold text-[var(--mp-text-primary)]">
                  {company.intentScore ?? 0} / 100
                </span>
              </div>
              <IntentProgressBar
                score={company.intentScore ?? 0}
                level={company.intentLevel || 'Low Intent'}
              />
            </div>

            <div>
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
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] bg-[var(--mp-bg-elevated)] px-3 py-2 text-xs">
              <span className="text-[var(--mp-text-secondary)]">
                Raw: <strong className="text-[var(--mp-text-primary)] tabular-nums">{breakdown.rawPoints ?? 0}</strong> ·
                Capped: <strong className="text-[var(--mp-text-primary)] tabular-nums">{breakdown.cappedPoints ?? company.intentScore ?? 0}/100</strong>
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
            <span>Activity Timeline ({activitiesMeta.total || activities.length})</span>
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
          isMarketingManager ? (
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
          )
        )}

        {activeTab === 'contacts' && (
          <Card
            title={`Company Contacts (${contacts.length})`}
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
                    <div>
                      <p className="text-sm font-medium text-[var(--mp-text-primary)]">{c.fullName}</p>
                      <p className="text-xs text-[var(--mp-text-secondary)]">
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

        {activeTab === 'leads' && (
          <Card
            title={`Company Leads (${leads.length})`}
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
                    <div>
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
        loading={archiving}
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
            ? `Delete "${deleteContactTarget.fullName}"? Contacts referenced by existing leads cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Contact"
        tone="danger"
      />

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

      <ConvertEnquiryModal
        key={convertingActivity?.id || 'closed'}
        open={Boolean(convertingActivity)}
        onClose={() => setConvertingActivity(null)}
        activity={convertingActivity}
        company={company}
        contacts={contacts}
        onConverted={(lead, activityId) => {
          setLeads((prev) => [lead, ...prev]);
          setActivities((prev) =>
            prev.map((a) =>
              a.id === activityId
                ? { ...a, metadata: { ...a.metadata, convertedLeadId: lead.id } }
                : a,
            ),
          );
        }}
      />
      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        initialCompanyId={company._id}
        onSaved={() => {
          addToast({
            title: 'Task created',
            description: `Follow-up task linked to ${company.name}.`,
            variant: 'success',
          });
        }}
      />
    </div>
  );
}

export default CompanyDetailsPage;
