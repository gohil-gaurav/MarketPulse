import { RotateCcw } from 'lucide-react';
import { useVisitor } from '@/hooks/useVisitor';

export function DemoIdentityBar() {
  const {
    visitor,
    demoCompanies,
    companiesLoading,
    trackingStatus,
    selectDemoCompany,
    resetVisitorSession,
  } = useVisitor();

  return (
    <div className="bg-[var(--je-obsidian)] px-4 py-2.5 text-xs text-[var(--je-ivory)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-[4px] border border-[var(--je-champagne)] px-2 py-0.5 text-[11px] font-medium tracking-wide text-[var(--je-champagne)]">
            EDUCATIONAL DEMO · SIMULATED IDENTITY
          </span>
          <span className="hidden text-[11px] text-[var(--je-stone)] lg:inline">
            Simulated company selector for MarketPulse intent-scoring evaluation (no real IP identification).
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="demo-company-selector"
            className="text-[11px] font-medium text-[var(--je-stone)]"
          >
            Simulated Company:
          </label>
          <select
            id="demo-company-selector"
            value={visitor?.publicCompanyKey || ''}
            disabled={companiesLoading || trackingStatus.isSyncing}
            onChange={(e) => selectDemoCompany(e.target.value)}
            className="rounded-[4px] border border-[var(--je-champagne)]/40 bg-[#23241f] px-2.5 py-1 text-[11px] text-[var(--je-ivory)] focus:outline-none focus:ring-1 focus:ring-[var(--je-champagne)] disabled:opacity-60"
          >
            <option value="">Anonymous Visitor (Unlinked)</option>
            {demoCompanies.map((company) => (
              <option key={company.publicCompanyKey} value={company.publicCompanyKey}>
                {company.displayName} — {company.industry}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={resetVisitorSession}
            disabled={trackingStatus.isSyncing}
            className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--je-stone)]/30 px-2 py-1 text-[11px] text-[var(--je-stone)] transition-colors hover:border-[var(--je-champagne)] hover:text-[var(--je-ivory)] disabled:opacity-50"
            title="Start a fresh simulated visitor session"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset Session</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default DemoIdentityBar;
