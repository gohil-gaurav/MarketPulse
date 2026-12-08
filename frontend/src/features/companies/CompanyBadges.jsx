import { Badge } from '@/components/common/Badge';

export function CompanyStatusBadge({ status, isArchived = false }) {
  if (isArchived) {
    return <Badge variant="muted">Archived</Badge>;
  }
  const variant =
    status === 'Customer' ? 'primary' : status === 'Prospect' ? 'neutral' : 'muted';
  return <Badge variant={variant}>{status || 'Prospect'}</Badge>;
}

export function IntentScoreBadge({ score = 0, level = 'Low Intent' }) {
  const variant =
    level === 'High Intent' ? 'primary' : level === 'Medium Intent' ? 'neutral' : 'muted';
  return (
    <Badge variant={variant} className="tabular-nums">
      {score} · {level}
    </Badge>
  );
}
