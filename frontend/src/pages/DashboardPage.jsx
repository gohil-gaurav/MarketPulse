import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Select } from '@/components/common/Select';
import { DashboardKpiGrid } from '@/features/dashboard/DashboardKpiGrid';
import { useAuth } from '@/hooks/useAuth';
import { getDashboardAnalytics } from '@/services/analyticsService';
import { formatISTDateTime } from '@/utils/formatters';

const DashboardCharts = lazy(() =>
  import('@/features/dashboard/DashboardCharts').then((m) => ({ default: m.DashboardCharts })),
);

const PERIOD_OPTIONS = [
  { value: '3', label: 'Last 3 Months' },
  { value: '6', label: 'Last 6 Months' },
  { value: '12', label: 'Last 12 Months' },
];

function getRoleSubtitle(role) {
  switch (role) {
    case 'Admin':
      return 'Organization-wide accounts, sales pipeline, and campaign analytics.';
    case 'Sales Manager':
      return 'Team-scoped accounts, leads, and sales representative performance.';
    case 'Sales Representative':
      return 'Your assigned accounts, lead pipeline, and conversion progress.';
    case 'Marketing Manager':
      return 'Targeting-safe account intelligence and campaign performance.';
    default:
      return 'Database-driven account and pipeline intelligence.';
  }
}

export function DashboardPage() {
  const { user } = useAuth();
  const [months, setMonths] = useState('6');
  const [analytics, setAnalytics] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const loadDashboard = useCallback(async (selectedMonths) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    try {
      const res = await getDashboardAnalytics(
        { months: Number(selectedMonths) },
        { signal: controller.signal },
      );
      if (!controller.signal.aborted) {
        setAnalytics(res.data);
        setMeta(res.meta);
      }
    } catch (err) {
      if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') {
        return;
      }
      setError(err?.response?.data?.error?.message || 'Failed to load dashboard analytics.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        loadDashboard(months);
      }
    });
    return () => {
      cancelled = true;
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [months, loadDashboard]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--mp-text-muted-canvas)]">
            Workspace / Overview
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--mp-text-primary)]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--mp-text-secondary)]">
            {getRoleSubtitle(user?.role)}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2.5">
          <div className="w-48">
            <Select
              label="Trend Period (Monthly Chart)"
              value={months}
              onValueChange={setMonths}
              options={PERIOD_OPTIONS}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => loadDashboard(months)}
            isLoading={loading}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      {meta?.generatedAt ? (
        <p className="text-xs text-[var(--mp-text-muted-canvas)]">
          Last updated: {formatISTDateTime(meta.generatedAt)} · Currency: {meta.currency} · Scope:{' '}
          <span className="capitalize">{meta.scope}</span>
        </p>
      ) : null}

      {error ? <ErrorAlert message={error} onRetry={() => loadDashboard(months)} /> : null}

      <DashboardKpiGrid kpis={analytics?.kpis} loading={loading} />

      <Suspense
        fallback={
          <div className="rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-6 text-sm text-[var(--mp-text-secondary)]">
            Loading charts...
          </div>
        }
      >
        <DashboardCharts
          charts={analytics?.charts}
          permissions={analytics?.permissions}
          loading={loading}
        />
      </Suspense>
    </div>
  );
}

export default DashboardPage;
