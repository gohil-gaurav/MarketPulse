import { Badge } from '@/components/common/Badge';

const STAGE_TONES = {
  New: 'neutral',
  Contacted: 'neutral',
  Qualified: 'info',
  Proposal: 'info',
  Negotiation: 'warning',
  Converted: 'success',
  Lost: 'danger',
};

export function LeadStageBadge({ status }) {
  return <Badge tone={STAGE_TONES[status] || 'neutral'}>{status}</Badge>;
}
