import {
  Activity,
  Briefcase,
  Download,
  Globe,
  Mail,
  Package,
  RefreshCw,
  Tag,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Skeleton } from '@/components/common/Skeleton';
import { formatISTDateTime } from '@/utils/formatters';

const EVENT_ICON_MAP = {
  'Homepage Visit': Globe,
  'Product Page Visit': Package,
  'Pricing Page Visit': Tag,
  'Brochure Download': Download,
  'Contact Form Submission': Mail,
  'Repeated Visit': RefreshCw,
};

const PROCESSING_STATUS_LABELS = {
  completed: 'Completed',
  pending_processing: 'Pending Processing',
  failed_retryable: 'Retryable Failure',
  unlinked: 'Unlinked',
};

export function CompanyActivityTimeline({
  activities = [],
  meta = { total: 0, page: 1, totalPages: 1 },
  isLoading = false,
  isLoadingMore = false,
  error = '',
  canConvert = false,
  isArchived = false,
  onLoadMore,
  onConvertEnquiry,
}) {
  if (isLoading) {
    return (
      <Card title="Activity Timeline">
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </Card>
    );
  }

  if (error) {
    return <ErrorAlert title="Activity timeline unavailable" message={error} />;
  }

  if (activities.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title="No recorded website activities yet"
        description="Interactions recorded on the JewelERP demonstration website for this company will appear here chronologically."
      />
    );
  }

  // Group consecutive/related items visually with session labels
  return (
    <Card
      title={`Activity Timeline (${meta.total || activities.length})`}
      description="Chronological JewelERP demonstration interactions (IST) with backend-verified intent points."
    >
      <div className="space-y-4">
        <div className="divide-y divide-[var(--mp-border)]">
          {activities.map((item) => {
            const Icon = EVENT_ICON_MAP[item.eventType] || Activity;
            const isEnquiry = item.eventType === 'Contact Form Submission';
            const convertedLeadId = item.metadata?.convertedLeadId;

            return (
              <div key={item.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] text-[var(--mp-text-primary)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--mp-text-primary)]">
                          {item.eventType}
                        </span>
                        <Badge tone="neutral">{item.visitedPage}</Badge>
                        {item.isSimulatedIdentity && (
                          <Badge tone="warning">Simulated Demo Identity</Badge>
                        )}
                        <Badge
                          variant={
                            item.processingStatus === 'completed'
                              ? 'primary'
                              : item.processingStatus === 'failed_retryable'
                                ? 'neutral'
                                : 'muted'
                          }
                        >
                          {PROCESSING_STATUS_LABELS[item.processingStatus] || item.processingStatus}
                        </Badge>
                        {item.processingStatus === 'completed' ? (
                          <Badge variant="neutral" className="tabular-nums">
                            +{item.scoredPoints ?? 0} pts
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-[var(--mp-text-secondary)] tabular-nums">
                        {formatISTDateTime(item.timestamp)}
                        {item.processedAt ? ` · Scored ${formatISTDateTime(item.processedAt)}` : ''} · Session{' '}
                        <code className="rounded bg-[var(--mp-bg-elevated)] px-1 py-0.5 text-[11px]">
                          {String(item.sessionId || '').slice(0, 8)}
                        </code>
                      </p>
                      {item.processingStatus === 'failed_retryable' && item.lastProcessingError ? (
                        <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                          Recovery pending: {item.lastProcessingError}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {isEnquiry && (
                    <div className="flex items-center gap-2">
                      {convertedLeadId ? (
                        <Badge tone="success">
                          <Briefcase className="mr-1 inline h-3 w-3" aria-hidden="true" />
                          Converted to Lead
                        </Badge>
                      ) : (
                        canConvert &&
                        !isArchived && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => onConvertEnquiry?.(item)}
                          >
                            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Convert to Lead</span>
                          </Button>
                        )
                      )}
                    </div>
                  )}
                </div>

                {item.metadata?.brochureName && (
                  <p className="ml-11 text-xs text-[var(--mp-text-secondary)]">
                    Brochure: <span className="font-medium">{item.metadata.brochureName}</span>
                  </p>
                )}

                {isEnquiry && item.metadata?.enquiryMessage && (
                  <div className="ml-11 rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] p-3 text-xs">
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[var(--mp-text-secondary)]">
                      <span>
                        <strong className="text-[var(--mp-text-primary)]">Enquirer:</strong>{' '}
                        {item.metadata.enquiryName}
                      </span>
                      <span>
                        <strong className="text-[var(--mp-text-primary)]">Email:</strong>{' '}
                        {item.metadata.enquiryEmail}
                      </span>
                      {item.metadata.enquiryPhone && (
                        <span>
                          <strong className="text-[var(--mp-text-primary)]">Phone:</strong>{' '}
                          {item.metadata.enquiryPhone}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[var(--mp-text-primary)]">
                      {item.metadata.enquiryMessage}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {(meta.hasNextPage || activities.length < (meta.total || 0)) && (
          <div className="flex items-center justify-between border-t border-[var(--mp-border)] pt-3 text-xs">
            <span className="text-[var(--mp-text-secondary)]">
              Showing {activities.length} of {meta.total} activities
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={onLoadMore}
              isLoading={isLoadingMore}
            >
              Load more activities
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

export default CompanyActivityTimeline;
