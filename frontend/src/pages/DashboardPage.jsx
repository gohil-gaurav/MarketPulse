import PagePlaceholder from '@/components/common/PagePlaceholder';

export function DashboardPage() {
  return (
    <PagePlaceholder
      breadcrumb="Workspace / Overview"
      title="Account overview"
      description="Monitor buying signals, pipeline velocity, and campaign performance."
      plannedPhase="Phase 11 (MP-046)"
      routeNote="No fabricated KPIs or chart numbers are rendered in Phase 04. Live MongoDB aggregations (8 KPIs & 6 Recharts visualizations) connect in Phase 11."
    />
  );
}

export default DashboardPage;
