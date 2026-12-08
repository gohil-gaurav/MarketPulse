import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import BrochureDownloadButton from '@/components/BrochureDownloadButton';
import { usePageTracking } from '@/hooks/usePageTracking';
import { cn } from '@/utils/cn';

const TIERS = [
  {
    name: 'Atelier',
    target: 'Small Workshops & Single Showrooms',
    price: '₹14,999',
    cadence: '/ month (illustrative)',
    highlighted: false,
    features: [
      'Up to 10 staff users',
      'Single showroom or workshop ledger',
      'BIS HUID & GST retail billing',
      'Basic karigar issue & return tracking',
    ],
    ctaLabel: 'Request Atelier Demo',
  },
  {
    name: 'Bullion Pro',
    target: 'Medium Multi-Branch Jewellers',
    price: '₹34,999',
    cadence: '/ month (illustrative)',
    highlighted: true,
    features: [
      'Up to 50 staff users across 5 branches',
      'Full karigar melting-loss & dust ledger',
      'B2B wholesale rate locking & memos',
      'RFID / barcode stock reconciliation',
    ],
    ctaLabel: 'Request Bullion Pro Demo',
  },
  {
    name: 'Enterprise Foundry',
    target: 'Large Manufacturers & Chains',
    price: 'Custom INR',
    cadence: 'Annual enterprise quote',
    highlighted: false,
    features: [
      'Unlimited branches & factory benches',
      'Multi-entity consolidation & audit logs',
      'Dedicated casting MES & RFID integration',
      'Priority onboarding & custom workflows',
    ],
    ctaLabel: 'Request Custom Quote',
  },
];

const COMPARISON_ROWS = [
  { feature: 'GST & BIS HUID Billing', atelier: 'Included', pro: 'Included', enterprise: 'Included' },
  { feature: 'Karigar Melting Loss Ledger', atelier: 'Basic', pro: 'Full Reconciliation', enterprise: 'Multi-Factory' },
  { feature: 'Branch Stock Transfers', atelier: 'Single Location', pro: 'Up to 5 Branches', enterprise: 'Unlimited' },
  { feature: 'B2B Rate Locking & Memos', atelier: '—', pro: 'Included', enterprise: 'Included' },
  { feature: 'RFID Stocktake Integration', atelier: '—', pro: 'Supported', enterprise: 'Dedicated API' },
];

export function PricingPage() {
  usePageTracking('Pricing Page Visit', '/pricing');

  return (
    <div className="space-y-16">
      <section className="je-reveal max-w-3xl space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--je-muted)]">
          Illustrative INR Licensing
        </p>
        <h1 className="font-editorial text-4xl font-semibold leading-tight text-[var(--je-obsidian)] sm:text-5xl">
          Transparent licensing in INR (₹) for every workshop scale.
        </h1>
        <p className="text-sm leading-relaxed text-[var(--je-muted)]">
          Educational Notice: All INR pricing figures below are illustrative demonstration values for
          the fictional JewelERP product within MarketPulse.
        </p>
      </section>

      {/* Pricing Cards */}
      <section className="grid gap-6 lg:grid-cols-3">
        {TIERS.map((tier) => (
          <div
            key={tier.name}
            className={cn(
              'flex flex-col justify-between rounded-[8px] border p-7 transition-colors',
              tier.highlighted
                ? 'border-[var(--je-champagne)] bg-[var(--je-obsidian)] text-[var(--je-ivory)]'
                : 'border-[var(--je-stone)] bg-[var(--je-ivory)] text-[var(--je-obsidian)] hover:border-[var(--je-champagne)]',
            )}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-editorial text-2xl font-semibold">{tier.name}</h2>
                {tier.highlighted && (
                  <span className="rounded-[4px] border border-[var(--je-champagne)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--je-champagne)]">
                    Recommended
                  </span>
                )}
              </div>
              <p
                className={cn(
                  'mt-1 text-xs',
                  tier.highlighted ? 'text-[var(--je-stone)]' : 'text-[var(--je-muted)]',
                )}
              >
                {tier.target}
              </p>

              <div className="mt-6 border-y border-current/15 py-4">
                <span className="font-editorial text-4xl font-semibold tabular-nums">
                  {tier.price}
                </span>
                <span
                  className={cn(
                    'ml-2 text-xs',
                    tier.highlighted ? 'text-[var(--je-stone)]' : 'text-[var(--je-muted)]',
                  )}
                >
                  {tier.cadence}
                </span>
              </div>

              <ul className="mt-6 space-y-3">
                {tier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--je-champagne)]"
                      aria-hidden="true"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to="/contact"
              className={cn(
                'mt-8 inline-flex w-full items-center justify-center rounded-[6px] px-4 py-2.5 text-sm font-medium transition-opacity hover:opacity-90',
                tier.highlighted
                  ? 'bg-[var(--je-champagne)] text-[var(--je-obsidian)]'
                  : 'bg-[var(--je-obsidian)] text-[var(--je-ivory)]',
              )}
            >
              {tier.ctaLabel}
            </Link>
          </div>
        ))}
      </section>

      {/* Comparison Table */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-[var(--je-obsidian)]">
          Capability Comparison
        </h2>
        <div className="overflow-x-auto rounded-[8px] border border-[var(--je-stone)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[var(--je-stone)] bg-[var(--je-surface-tint)] text-xs uppercase tracking-wider text-[var(--je-muted)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Capability</th>
                <th className="px-4 py-3 font-semibold">Atelier</th>
                <th className="px-4 py-3 font-semibold">Bullion Pro</th>
                <th className="px-4 py-3 font-semibold">Enterprise Foundry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--je-stone)] bg-[var(--je-ivory)]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="px-4 py-3 font-medium text-[var(--je-obsidian)]">{row.feature}</td>
                  <td className="px-4 py-3 text-[var(--je-muted)]">{row.atelier}</td>
                  <td className="px-4 py-3 font-medium text-[var(--je-obsidian)]">{row.pro}</td>
                  <td className="px-4 py-3 text-[var(--je-muted)]">{row.enterprise}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Brochure & Quote CTA */}
      <section className="flex flex-col justify-between gap-4 rounded-[8px] border border-[var(--je-stone)] bg-[var(--je-surface-tint)] p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-editorial text-2xl font-semibold text-[var(--je-obsidian)]">
            Need a custom branch or karigar seat quote?
          </h3>
          <p className="text-sm text-[var(--je-muted)]">
            Download the brochure or submit an enquiry on our Contact page.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <BrochureDownloadButton visitedPage="/pricing" label="Download Brochure" />
          <Link
            to="/contact"
            className="inline-flex items-center rounded-[6px] bg-[var(--je-obsidian)] px-4 py-2.5 text-sm font-medium text-[var(--je-ivory)] hover:opacity-90"
          >
            Request Custom Quote
          </Link>
        </div>
      </section>
    </div>
  );
}

export default PricingPage;
