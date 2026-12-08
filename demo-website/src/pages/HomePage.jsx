import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Layers, Scale, ShieldCheck } from 'lucide-react';
import BrochureDownloadButton from '@/components/BrochureDownloadButton';
import { usePageTracking } from '@/hooks/usePageTracking';

const PILLARS = [
  {
    index: '01',
    title: 'Karigar & Melting Loss Ledger',
    icon: Scale,
    summary:
      'Track gram-level bullion issue, stone setting tolerances, recoverable dust, and bench returns across every artisan job card.',
  },
  {
    index: '02',
    title: 'Multi-Branch Bullion & Stone Stock',
    icon: Layers,
    summary:
      'Maintain lot-wise 24K/22K/18K purity ledgers, diamond 4C grading, RFID/barcode tagging, and inter-showroom vault transfers.',
  },
  {
    index: '03',
    title: 'GST, HUID & Hallmark Compliance',
    icon: ShieldCheck,
    summary:
      'Enforce BIS HUID verification at billing, automate old-gold exchange valuation, and generate audit-ready GST tax invoices.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    stage: 'Design & CAD',
    detail: 'Estimate metal weights, stone counts, and BOM tolerances before casting begins.',
  },
  {
    step: '02',
    stage: 'Casting & Bench',
    detail: 'Issue bullion to karigars, record melting loss, and reconcile scrap recovery.',
  },
  {
    step: '03',
    stage: 'QC & Hallmarking',
    detail: 'Log purity assay results, BIS HUID codes, and barcode/RFID tag assignments.',
  },
  {
    step: '04',
    stage: 'B2B & Retail Billing',
    detail: 'Lock wholesale metal rates, issue approval memos, and settle retail POS invoices.',
  },
];

export function HomePage() {
  usePageTracking('Homepage Visit', '/');

  return (
    <div className="space-y-20">
      {/* Editorial Hero */}
      <section className="je-reveal grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--je-muted)]">
            Jewellery Manufacturing &amp; Retail ERP · Educational Demo
          </p>
          <h1 className="font-editorial text-4xl font-semibold leading-[1.08] text-[var(--je-obsidian)] sm:text-5xl lg:text-[54px]">
            Precision control from bullion vault to retail showcase.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-[var(--je-muted)]">
            JewelERP unifies karigar job-work reconciliation, multi-branch diamond and gold
            inventory, B2B wholesale rate locking, and BIS HUID retail billing in one structured
            ledger.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/product"
              className="inline-flex items-center gap-2 rounded-[6px] border border-[var(--je-obsidian)] bg-[var(--je-obsidian)] px-5 py-2.5 text-sm font-medium text-[var(--je-ivory)] transition-opacity hover:opacity-90"
            >
              <span>Explore Modules</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <BrochureDownloadButton visitedPage="/" label="Download Brochure (PDF)" />
          </div>
        </div>

        {/* Obsidian Atelier Specification Panel */}
        <div className="rounded-[8px] border border-[var(--je-obsidian)] bg-[var(--je-obsidian)] p-6 text-[var(--je-ivory)] lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[var(--je-champagne)]/30 pb-3">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--je-champagne)]">
              Atelier Ledger Snapshot
            </span>
            <span className="rounded-[4px] border border-[var(--je-stone)]/30 px-2 py-0.5 text-[10px] text-[var(--je-stone)]">
              Illustrative Spec
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <div className="rounded-[6px] border border-[var(--je-stone)]/20 bg-[#1f201c] p-3.5">
              <p className="text-[11px] text-[var(--je-stone)]">Purity Tracking</p>
              <p className="mt-1 font-editorial text-2xl font-semibold text-[var(--je-champagne)] tabular-nums">
                24K · 22K · 18K
              </p>
            </div>
            <div className="rounded-[6px] border border-[var(--je-stone)]/20 bg-[#1f201c] p-3.5">
              <p className="text-[11px] text-[var(--je-stone)]">Hallmark Standard</p>
              <p className="mt-1 font-editorial text-2xl font-semibold text-[var(--je-ivory)] tabular-nums">
                BIS HUID Ready
              </p>
            </div>
            <div className="rounded-[6px] border border-[var(--je-stone)]/20 bg-[#1f201c] p-3.5">
              <p className="text-[11px] text-[var(--je-stone)]">Bench Tolerance</p>
              <p className="mt-1 font-editorial text-2xl font-semibold text-[var(--je-ivory)] tabular-nums">
                0.001 g
              </p>
            </div>
            <div className="rounded-[6px] border border-[var(--je-stone)]/20 bg-[#1f201c] p-3.5">
              <p className="text-[11px] text-[var(--je-stone)]">Billing &amp; Tax</p>
              <p className="mt-1 font-editorial text-2xl font-semibold text-[var(--je-champagne)] tabular-nums">
                GST + Old Gold
              </p>
            </div>
          </div>

          <ul className="mt-5 space-y-2 border-t border-[var(--je-stone)]/20 pt-4 text-xs text-[var(--je-stone)]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--je-champagne)]" aria-hidden="true" />
              <span>Designed for Indian jewellery manufacturers, wholesalers &amp; showrooms</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--je-champagne)]" aria-hidden="true" />
              <span>Fictional educational product powering MarketPulse activity tracking</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Operational Pillars */}
      <section className="space-y-8 border-t border-[var(--je-stone)] pt-14">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--je-muted)]">
            Core Capabilities
          </p>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--je-obsidian)] sm:text-4xl">
            Built for gram-level accountability across every department.
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.index}
                className="flex flex-col justify-between rounded-[8px] border border-[var(--je-stone)] bg-[var(--je-surface-tint)]/60 p-6 transition-colors hover:border-[var(--je-champagne)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-editorial text-2xl font-semibold text-[var(--je-champagne)] tabular-nums">
                      {pillar.index}
                    </span>
                    <Icon className="h-5 w-5 text-[var(--je-obsidian)]" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-editorial text-2xl font-semibold text-[var(--je-obsidian)]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--je-muted)]">
                    {pillar.summary}
                  </p>
                </div>
                <Link
                  to="/product"
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--je-obsidian)] hover:underline underline-offset-4"
                >
                  <span>View module details</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4-Step Manufacturing Workflow */}
      <section className="space-y-8 border-t border-[var(--je-stone)] pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--je-muted)]">
              End-to-End Flow
            </p>
            <h2 className="font-editorial text-3xl font-semibold text-[var(--je-obsidian)]">
              From raw bullion intake to customer invoice.
            </h2>
          </div>
          <Link
            to="/pricing"
            className="text-sm font-medium text-[var(--je-obsidian)] underline decoration-[var(--je-champagne)] underline-offset-4"
          >
            Compare INR Licensing Plans →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-[8px] border border-[var(--je-stone)] bg-[var(--je-ivory)] p-5"
            >
              <span className="text-xs font-semibold tracking-widest text-[var(--je-champagne)] tabular-nums">
                STEP {item.step}
              </span>
              <h3 className="mt-2 font-editorial text-xl font-semibold text-[var(--je-obsidian)]">
                {item.stage}
              </h3>
              <p className="mt-1.5 text-sm text-[var(--je-muted)]">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Obsidian Brochure Callout Band */}
      <section className="rounded-[8px] border border-[var(--je-obsidian)] bg-[var(--je-obsidian)] px-6 py-10 text-[var(--je-ivory)] sm:px-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--je-champagne)]">
              Product Specification Brochure
            </p>
            <h2 className="font-editorial text-3xl font-semibold text-[var(--je-ivory)]">
              Evaluate JewelERP workflows offline with our technical overview PDF.
            </h2>
            <p className="text-sm text-[var(--je-stone)]">
              Includes karigar reconciliation models, RFID stock architecture, and illustrative INR
              tier comparisons for educational demonstration.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <BrochureDownloadButton
              visitedPage="/"
              variant="gold"
              label="Download Brochure (PDF)"
            />
            <Link
              to="/contact"
              className="rounded-[6px] border border-[var(--je-stone)]/40 px-4 py-2.5 text-sm font-medium text-[var(--je-ivory)] transition-colors hover:border-[var(--je-champagne)]"
            >
              Request Demo
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
