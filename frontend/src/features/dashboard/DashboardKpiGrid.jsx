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
          <Skeleton key={idx} className="h-28 w-full rounded-xl" />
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
        return (
          <Card key={def.key} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                {def.label}
              </p>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 bg-neutral-50 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-semibold tabular-nums tracking-tight text-neutral-900 dark:text-neutral-100">
              {def.format(value)}
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {def.subtitle}
            </p>
          </Card>
        );
      })}
    </div>
  );
}

export default DashboardKpiGrid;
