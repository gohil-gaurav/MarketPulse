import { Badge } from '@/components/common/Badge';

export function CompanyStatusBadge({ status, isArchived = false }) {
  if (isArchived) {
    return <Badge variant="muted">Archived</Badge>;
  }
  const variant =
    status === 'Customer' ? 'primary' : status === 'Prospect' ? 'neutral' : 'muted';
  return <Badge variant={variant}>{status || 'Prospect'}</Badge>;
}

export function IntentProgressBar({ score = 0, level = 'Low Intent', compact = false }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const barTone =
    level === 'High Intent'
      ? 'bg-emerald-600 dark:bg-emerald-400'
      : level === 'Medium Intent'
        ? 'bg-amber-600 dark:bg-amber-400'
        : 'bg-[var(--mp-text-secondary)]';

  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-[var(--mp-bg-elevated)] border border-[var(--mp-border)] ${
        compact ? 'h-1.5' : 'h-2'
      }`}
      role="progressbar"
      aria-valuenow={safeScore}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Buying intent score ${safeScore} out of 100 (${level})`}
    >
      <div
        className={`h-full transition-all duration-300 ${barTone}`}
        style={{ width: `${safeScore}%` }}
      />
    </div>
  );
}

export function IntentScoreBadge({ score = 0, level = 'Low Intent', showBar = false }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const variant =
    level === 'High Intent' ? 'primary' : level === 'Medium Intent' ? 'neutral' : 'muted';
  return (
    <div className="inline-flex min-w-[132px] flex-col gap-1">
      <Badge variant={variant} className="tabular-nums w-fit">
        {safeScore}/100 · {level}
      </Badge>
      {showBar ? <IntentProgressBar score={safeScore} level={level} compact /> : null}
    </div>
  );
}
