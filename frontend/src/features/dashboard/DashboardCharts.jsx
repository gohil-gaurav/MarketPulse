import { Link } from 'react-router-dom';
import { ArrowUpRight, Flame } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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

const LEAD_STAGE_COLORS = {
  New: '#3B82F6',
  Contacted: '#06B6D4',
  Qualified: '#8B5CF6',
  Proposal: '#F59E0B',
  Negotiation: '#F97316',
  Converted: '#10B981',
  Lost: '#EF4444',
};

const INDUSTRY_PALETTE = [
  '#3B82F6', // Blue
  '#8B5CF6', // Purple
  '#14B8A6', // Teal
  '#F59E0B', // Amber
  '#EC4899', // Pink
];

function getIndustryColor(label = '', fallbackIndex = 0) {
  const text = String(label || '');
  if (!text) return INDUSTRY_PALETTE[fallbackIndex % INDUSTRY_PALETTE.length];
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return INDUSTRY_PALETTE[hash % INDUSTRY_PALETTE.length];
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'var(--mp-chart-tooltip-bg)',
  borderColor: 'var(--mp-chart-tooltip-border)',
  color: 'var(--mp-chart-tooltip-text)',
  borderRadius: '6px',
  fontSize: '12px',
  boxShadow: 'var(--mp-shadow-pop)',
};

const CHART_TOOLTIP_LABEL_STYLE = {
  color: 'var(--mp-chart-tooltip-text)',
  fontWeight: 600,
  marginBottom: '2px',
};

const CHART_AXIS_TICK = {
  fontSize: 11,
  fill: 'var(--mp-chart-axis)',
};

function ChartCard({ title, subtitle, className = '', children }) {
  return (
    <Card className={`flex h-full flex-col justify-between p-5 ${className}`}>
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-[var(--mp-text-primary)]">{title}</h2>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-[var(--mp-text-secondary)]">{subtitle}</p>
        ) : null}
      </div>
      <div className="flex-1">{children}</div>
    </Card>
  );
}

export function DashboardCharts({ charts, permissions, loading }) {
  if (loading && !charts) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-80 w-full rounded-[8px]" />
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

  // Reflow Campaign Performance to 1-col when Sales charts are hidden (Marketing Manager),
  // so it pairs cleanly beside Companies by Industry without leaving an orphan gap.
  const campaignSpanClass = canViewSales ? 'lg:col-span-2' : '';

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Row 1 (Sales + Admin): Lead Status Distribution (50%) + Companies by Industry (50%) */}
      {canViewSales ? (
        <ChartCard
          title="Lead Status Distribution"
          subtitle="Lead counts across all seven pipeline stages"
        >
          {hasAnyLeads ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leadsByStatus} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--mp-chart-grid)" />
                  <XAxis dataKey="status" tick={CHART_AXIS_TICK} stroke="var(--mp-chart-grid)" />
                  <YAxis
                    allowDecimals={false}
                    tick={CHART_AXIS_TICK}
                    stroke="var(--mp-chart-grid)"
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                    formatter={(value, name) =>
                      name === 'count' || name === 'Leads'
                        ? [value, 'Leads']
                        : [formatINR(value), 'Value']
                    }
                  />
                  <Bar dataKey="count" name="Leads" radius={[4, 4, 0, 0]}>
                    {leadsByStatus.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={LEAD_STAGE_COLORS[entry.status] || '#3B82F6'}
                      />
                    ))}
                  </Bar>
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
                <CartesianGrid strokeDasharray="3 3" stroke="var(--mp-chart-grid)" />
                <XAxis dataKey="industry" tick={CHART_AXIS_TICK} stroke="var(--mp-chart-grid)" />
                <YAxis
                  allowDecimals={false}
                  tick={CHART_AXIS_TICK}
                  stroke="var(--mp-chart-grid)"
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                />
                <Bar dataKey="count" name="Companies" radius={[4, 4, 0, 0]}>
                  {companiesByIndustry.map((entry, idx) => (
                    <Cell
                      key={entry.industry || idx}
                      fill={getIndustryColor(entry.industry, idx)}
                    />
                  ))}
                </Bar>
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

      {/* Row 2 (Admin full-width; Marketing Manager pairs beside Industry): Campaign Performance */}
      {canViewCampaigns ? (
        <ChartCard
          title="Campaign Performance"
          subtitle="Up to 10 most recent active/completed campaigns (DEC-033)"
          className={campaignSpanClass}
        >
          {campaignPerf.length > 0 ? (
            <div className="space-y-3">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={campaignPerf}
                    margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--mp-chart-grid)" />
                    <XAxis dataKey="name" tick={CHART_AXIS_TICK} stroke="var(--mp-chart-grid)" />
                    <YAxis
                      allowDecimals={false}
                      tick={CHART_AXIS_TICK}
                      stroke="var(--mp-chart-grid)"
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, color: 'var(--mp-text-secondary)' }} />
                    <Bar
                      dataKey="targetedCompanies"
                      name="Targeted"
                      fill="#8B5CF6"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="enquiries"
                      name="Enquiries"
                      fill="#06B6D4"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="convertedLeads"
                      name="Converted"
                      fill="#10B981"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {canDrillDownCampaigns ? (
                <div className="flex flex-wrap gap-2 border-t border-[var(--mp-border)] pt-2.5">
                  {campaignPerf.slice(0, 6).map((camp) => (
                    <Link
                      key={camp.campaignId}
                      to={`/campaigns/${camp.campaignId}`}
                      className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--mp-text-primary)] hover:bg-[var(--mp-bg-hover)]"
                    >
                      <span>{camp.name}</span>
                      <span className="tabular-nums text-[var(--mp-text-secondary)]">
                        ({camp.campaignConversionRate}%)
                      </span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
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

      {/* Row 3: Sales Representative Performance (50%) + Monthly Lead Generation (50%) */}
      {canViewSales ? (
        <ChartCard
          title="Sales Representative Performance"
          subtitle="Assigned vs converted leads (top 20 active reps); open INR pipeline listed below"
        >
          {repPerf.length > 0 ? (
            <div className="space-y-3">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={repPerf} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--mp-chart-grid)" />
                    <XAxis dataKey="repName" tick={CHART_AXIS_TICK} stroke="var(--mp-chart-grid)" />
                    <YAxis
                      allowDecimals={false}
                      tick={CHART_AXIS_TICK}
                      stroke="var(--mp-chart-grid)"
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, color: 'var(--mp-text-secondary)' }} />
                    <Bar
                      dataKey="assignedLeads"
                      name="Assigned Leads"
                      fill="#3B82F6"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="convertedLeads"
                      name="Converted Leads"
                      fill="#10B981"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto border-t border-[var(--mp-border)] pt-2">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-[var(--mp-text-secondary)]">
                      <th className="py-1 font-medium">Representative</th>
                      <th className="py-1 text-right font-medium">Assigned</th>
                      <th className="py-1 text-right font-medium">Converted</th>
                      <th className="py-1 text-right font-medium">Rate</th>
                      <th className="py-1 text-right font-medium">Open Pipeline</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--mp-border)]">
                    {repPerf.map((rep) => (
                      <tr key={rep.repId}>
                        <td className="py-1.5 font-medium text-[var(--mp-text-primary)]">
                          {rep.repName}
                        </td>
                        <td className="py-1.5 text-right tabular-nums text-[var(--mp-text-primary)]">
                          {rep.assignedLeads}
                        </td>
                        <td className="py-1.5 text-right tabular-nums text-[var(--mp-text-primary)]">
                          {rep.convertedLeads}
                        </td>
                        <td className="py-1.5 text-right tabular-nums text-[var(--mp-text-secondary)]">
                          {rep.conversionRate}%
                        </td>
                        <td className="py-1.5 text-right tabular-nums font-medium text-[var(--mp-text-primary)]">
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

      {canViewSales ? (
        <ChartCard
          title="Monthly Lead Generation"
          subtitle="IST calendar month lead volume (filtered by Trend Period)"
        >
          {hasMonthlyLeads ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyLeads} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <defs>
                    <linearGradient id="mpMonthlyLeadFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--mp-chart-grid)" />
                  <XAxis dataKey="label" tick={CHART_AXIS_TICK} stroke="var(--mp-chart-grid)" />
                  <YAxis
                    allowDecimals={false}
                    tick={CHART_AXIS_TICK}
                    stroke="var(--mp-chart-grid)"
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Leads"
                    stroke="#3B82F6"
                    fill="url(#mpMonthlyLeadFill)"
                    strokeWidth={2.25}
                    dot={{ r: 3.5, fill: '#3B82F6', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#3B82F6', stroke: 'var(--mp-bg-surface)', strokeWidth: 2 }}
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

      {/* Row 4: High-Intent Companies (full width) */}
      <ChartCard
        title="High-Intent Companies"
        subtitle="Top 10 active accounts with buying intent score ≥ 70"
        className="lg:col-span-2"
      >
        {highIntent.length > 0 ? (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {highIntent.map((comp) => {
              const score = Math.max(0, Math.min(100, Number(comp.intentScore) || 0));
              const isPeak = score >= 90;
              const barColor = isPeak ? '#10B981' : '#14B8A6';

              return (
                <div
                  key={comp.id}
                  className="flex flex-col justify-between gap-2 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] px-3.5 py-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {canDrillDownCompanies ? (
                        <Link
                          to={`/companies/${comp.id}`}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--mp-text-primary)] hover:underline"
                        >
                          <span className="truncate">{comp.name}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                        </Link>
                      ) : (
                        <span className="block truncate text-sm font-semibold text-[var(--mp-text-primary)]">
                          {comp.name}
                        </span>
                      )}
                      <p className="mt-0.5 truncate text-[var(--mp-text-secondary)]">
                        {comp.industry} · {comp.location} · {comp.size}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone="success">
                        <Flame className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>High Intent</span>
                      </Badge>
                      <span className="text-sm font-bold tabular-nums text-[var(--mp-text-primary)]">
                        {score}/100
                      </span>
                    </div>
                  </div>
                  <div
                    className="h-2 w-full overflow-hidden rounded-full border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)]"
                    role="progressbar"
                    aria-valuenow={score}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${comp.name} intent score ${score} out of 100 (High Intent)`}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${score}%`, backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No high-intent companies yet"
            description="Accounts reaching an intent score of 70+ will be prioritized here."
          />
        )}
      </ChartCard>
    </div>
  );
}

export default DashboardCharts;
