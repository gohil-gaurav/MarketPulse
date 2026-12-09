import {
  Building2,
  CheckCircle2,
  Flame,
  IndianRupee,
  Megaphone,
  Percent,
  Target,
  Users,
} from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Skeleton } from '@/components/common/Skeleton';
import { formatINR } from '@/utils/formatters';

const KPI_DEFINITIONS = [
  {
    key: 'totalCompanies',
    label: 'Total Companies',
    icon: Building2,
    format: (v) => Number(v).toLocaleString('en-IN'),
    subtitle: 'Active CRM accounts in scope',
  },
  {
    key: 'totalContacts',
    label: 'Total Contacts',
    icon: Users,
    format: (v) => Number(v).toLocaleString('en-IN'),
    subtitle: 'Contacts in active accounts',
  },
  {
    key: 'totalLeads',
    label: 'Total Leads',
    icon: Target,
    format: (v) => Number(v).toLocaleString('en-IN'),
    subtitle: 'All 7 pipeline stages',
  },
  {
    key: 'highIntentAccounts',
    label: 'High-Intent Companies',
    icon: Flame,
    format: (v) => Number(v).toLocaleString('en-IN'),
    subtitle: 'Intent score 70 or above',
  },
  {
    key: 'activeCampaigns',
    label: 'Active Campaigns',
    icon: Megaphone,
    format: (v) => Number(v).toLocaleString('en-IN'),
    subtitle: 'Currently running outreach',
  },
  {
    key: 'convertedLeads',
    label: 'Converted Leads',
    icon: CheckCircle2,
    format: (v) => Number(v).toLocaleString('en-IN'),
    subtitle: 'Closed-won opportunities',
  },
  {
    key: 'conversionRate',
    label: 'Conversion Rate',
    icon: Percent,
    format: (v) => `${Number(v).toFixed(2)}%`,
    subtitle: 'Converted / total leads',
  },
  {
    key: 'revenuePipeline',
    label: 'Open Revenue Pipeline',
    icon: IndianRupee,
    format: (v) => formatINR(v),
    subtitle: 'Estimated value of open stages',
  },
];

export function DashboardKpiGrid({ kpis, loading }) {
  if (loading && !kpis) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-[118px] w-full rounded-[8px]" />
        ))}
      </div>
    );
  }

  if (!kpis) return null;

  const authorizedKpis = KPI_DEFINITIONS.filter(
    (def) => kpis[def.key] !== null && kpis[def.key] !== undefined,
  );

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {authorizedKpis.map((def) => {
        const Icon = def.icon;
        const value = kpis[def.key];
        const formatted = def.format(value);
        const isLongValue = String(formatted).length > 12;

        return (
          <Card key={def.key} className="flex h-full min-h-[118px] flex-col justify-between p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--mp-text-secondary)]">
                {def.label}
              </p>
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] text-[var(--mp-text-secondary)]">
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <div className="mt-2 min-w-0">
              <p
                className={`font-bold tabular-nums leading-tight tracking-tight text-[var(--mp-text-primary)] ${
                  isLongValue ? 'text-xl sm:text-[22px] break-words' : 'text-2xl sm:text-[26px]'
                }`}
                title={String(formatted)}
              >
                {formatted}
              </p>
              <p className="mt-1 text-xs text-[var(--mp-text-muted)]">{def.subtitle}</p>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export default DashboardKpiGrid;
