import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/Skeleton';
import { formatINR } from '@/utils/formatters';

function ChartCard({ title, subtitle, children }) {
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            {subtitle}
          </p>
        ) : null}
      </div>
      {children}
    </Card>
  );
}

export function DashboardCharts({ charts, permissions, loading }) {
  if (loading && !charts) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-80 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (!charts) return null;

  const canViewSales = Boolean(permissions?.canViewSalesMetrics);
  const canViewCampaigns = Boolean(permissions?.canViewCampaignMetrics);
  const canDrillDownCompanies = Boolean(permissions?.canDrillDownCompanies);
  const canDrillDownCampaigns = Boolean(permissions?.canDrillDownCampaigns);

  const leadsByStatus = charts.leadsByStatus || [];
  const hasAnyLeads = leadsByStatus.some((item) => item.count > 0);
  const companiesByIndustry = charts.companiesByIndustry || [];
  const monthlyLeads = charts.monthlyLeadGeneration || [];
  const hasMonthlyLeads = monthlyLeads.some((item) => item.count > 0);
  const campaignPerf = charts.campaignPerformance || [];
  const highIntent = charts.highIntentCompanies || [];
  const repPerf = charts.salesRepPerformance || [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {canViewSales ? (
        <ChartCard
          title="Lead Status Distribution"
          subtitle="Lead counts across all seven pipeline stages"
        >
          {hasAnyLeads ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leadsByStatus} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d4d4d4" opacity={0.5} />
                  <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#737373' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#737373' }} />
                  <Tooltip
                    formatter={(value, name) =>
                      name === 'count' ? [value, 'Leads'] : [formatINR(value), 'Value']
                    }
                  />
                  <Bar dataKey="count" name="Leads" fill="#404040" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="No leads in scope"
              description="Lead stage distribution will appear once leads are created."
            />
          )}
        </ChartCard>
      ) : null}

      <ChartCard
        title="Companies by Industry"
        subtitle="Top 20 industries by active account count"
      >
        {companiesByIndustry.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={companiesByIndustry}
                margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#d4d4d4" opacity={0.5} />
                <XAxis dataKey="industry" tick={{ fontSize: 11, fill: '#737373' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#737373' }} />
                <Tooltip />
                <Bar dataKey="count" name="Companies" fill="#525252" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState
            title="No companies in scope"
            description="Industry breakdown will populate as active companies are added."
          />
        )}
      </ChartCard>

      {canViewSales ? (
        <ChartCard
          title="Monthly Lead Generation"
          subtitle="IST calendar month lead volume (filtered by Reporting Period)"
        >
          {hasMonthlyLeads ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyLeads} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d4d4d4" opacity={0.5} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#737373' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#737373' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Leads"
                    stroke="#262626"
                    fill="#a3a3a3"
                    fillOpacity={0.35}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="No leads recorded in period"
              description="Monthly trend will populate when leads are created in the selected range."
            />
          )}
        </ChartCard>
      ) : null}

      {canViewCampaigns ? (
        <ChartCard
          title="Campaign Performance"
          subtitle="Up to 10 most recent active/completed campaigns (DEC-033)"
        >
          {campaignPerf.length > 0 ? (
            <div className="space-y-3">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={campaignPerf}
                    margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#d4d4d4" opacity={0.5} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#737373' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#737373' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="targetedCompanies" name="Targeted" fill="#a3a3a3" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="enquiries" name="Enquiries" fill="#525252" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="convertedLeads" name="Converted" fill="#171717" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {canDrillDownCampaigns ? (
                <div className="flex flex-wrap gap-2 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                  {campaignPerf.slice(0, 4).map((camp) => (
                    <Link
                      key={camp.campaignId}
                      to={`/campaigns/${camp.campaignId}`}
                      className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
                    >
                      {camp.name} ({camp.campaignConversionRate}%)
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <EmptyState
              title="No active or completed campaigns"
              description="Campaign attribution metrics appear once a campaign is Active or Completed."
            />
          )}
        </ChartCard>
      ) : null}

      <ChartCard
        title="High-Intent Companies"
        subtitle="Top 10 active accounts with buying intent score ≥ 70"
      >
        {highIntent.length > 0 ? (
          <div className="space-y-2.5">
            {highIntent.map((comp) => (
              <div
                key={comp.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 px-3 py-2 text-xs dark:border-neutral-800"
              >
                <div className="min-w-0">
                  {canDrillDownCompanies ? (
                    <Link
                      to={`/companies/${comp.id}`}
                      className="inline-flex items-center gap-1 font-medium text-neutral-900 hover:underline dark:text-neutral-100"
                    >
                      <span className="truncate">{comp.name}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </Link>
                  ) : (
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {comp.name}
                    </span>
                  )}
                  <p className="truncate text-neutral-500 dark:text-neutral-400">
                    {comp.industry} · {comp.location} · {comp.size}
                  </p>
                </div>
                <Badge variant="success">{comp.intentScore}/100</Badge>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No high-intent companies yet"
            description="Accounts reaching an intent score of 70+ will be prioritized here."
          />
        )}
      </ChartCard>

      {canViewSales ? (
        <ChartCard
          title="Sales Representative Performance"
          subtitle="Top 20 active reps by conversions and open INR pipeline"
        >
          {repPerf.length > 0 ? (
            <div className="space-y-3">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={repPerf} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#d4d4d4" opacity={0.5} />
                    <XAxis dataKey="repName" tick={{ fontSize: 11, fill: '#737373' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#737373' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="assignedLeads" name="Assigned" fill="#a3a3a3" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="convertedLeads" name="Converted" fill="#262626" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto border-t border-neutral-200 pt-2 dark:border-neutral-800">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-neutral-500 dark:text-neutral-400">
                      <th className="py-1 font-medium">Representative</th>
                      <th className="py-1 font-medium text-right">Assigned</th>
                      <th className="py-1 font-medium text-right">Converted</th>
                      <th className="py-1 font-medium text-right">Rate</th>
                      <th className="py-1 font-medium text-right">Open Pipeline</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {repPerf.map((rep) => (
                      <tr key={rep.repId}>
                        <td className="py-1.5 font-medium text-neutral-900 dark:text-neutral-100">
                          {rep.repName}
                        </td>
                        <td className="py-1.5 text-right tabular-nums">{rep.assignedLeads}</td>
                        <td className="py-1.5 text-right tabular-nums">{rep.convertedLeads}</td>
                        <td className="py-1.5 text-right tabular-nums">{rep.conversionRate}%</td>
                        <td className="py-1.5 text-right tabular-nums">
                          {formatINR(rep.openPipeline)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No representative lead metrics"
              description="Performance metrics will appear once leads are assigned to active representatives."
            />
          )}
        </ChartCard>
      ) : null}
    </div>
  );
}

export default DashboardCharts;
