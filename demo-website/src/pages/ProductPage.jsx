import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Factory, Gem, Handshake, Store } from 'lucide-react';
import BrochureDownloadButton from '@/components/BrochureDownloadButton';
import { usePageTracking } from '@/hooks/usePageTracking';
import { cn } from '@/utils/cn';

const MODULES = [
  {
    id: 'manufacturing',
    label: 'Manufacturing & Karigar Bench',
    icon: Factory,
    headline: 'Control artisan job cards, melting loss, and stone tolerances.',
    description:
      'Every gram of gold, platinum, or silver issued to a bench is tracked against expected wastage allowances, recoverable dust, and finished piece weights.',
    capabilities: [
      'Job-card metal issue and return weighing (0.001g precision)',
      'Configurable melting loss & polish wastage thresholds by category',
      'Loose diamond & gemstone packet issue/return reconciliation',
      'Casting tree batch tracking from CAD order to QC clearance',
    ],
  },
  {
    id: 'inventory',
    label: 'Bullion & Diamond Inventory',
    icon: Gem,
    headline: 'Lot-level visibility across vaults, branches, and exhibitions.',
    description:
      'Unify raw bullion, loose certified stones, and finished tagged ornaments with barcode/RFID stocktakes and inter-branch transfer vouchers.',
    capabilities: [
      '24K, 22K, 18K, and 14K purity-wise fine weight valuation',
      'GIA/IGI certificate & 4C diamond parcel tracking',
      'RFID & barcode tray scanning for rapid daily stock verification',
      'Approval memo & exhibition stock movement audit trail',
    ],
  },
  {
    id: 'wholesale',
    label: 'Wholesale & B2B Orders',
    icon: Handshake,
    headline: 'Streamline B2B rate locking, job-work billing, and dealer credit.',
    description:
      'Manage bulk orders from retail partners with metal-rate booking contracts, making-charge slabs, and sales agent commission ledgers.',
    capabilities: [
      'Customer metal-rate locking and unfixed metal balance ledgers',
      'Tiered making-charge and wastage rules per wholesale partner',
      'Approval memo ageing alerts and partial-return invoicing',
      'B2B order portal status tracking from casting to dispatch',
    ],
  },
  {
    id: 'retail',
    label: 'Retail POS & Compliance',
    icon: Store,
    headline: 'Fast showroom billing with BIS HUID and old-gold exchange.',
    description:
      'Empower showroom counters with instant tag scanning, transparent old-gold purity deduction, and compliant GST invoicing.',
    capabilities: [
      'BIS HUID 6-digit hallmark code capture on every retail bill',
      'Old-gold exchange melting/karatmeter valuation calculator',
      'Advance gold booking & monthly savings scheme ledgers',
      'GST GSTR-1 / HSN-ready export and multi-tender settlement',
    ],
  },
];

export function ProductPage() {
  usePageTracking('Product Page Visit', '/product');
  const [activeId, setActiveId] = useState(MODULES[0].id);

  const activeModule = MODULES.find((m) => m.id === activeId) || MODULES[0];
  const ActiveIcon = activeModule.icon;

  return (
    <div className="space-y-16">
      <section className="je-reveal max-w-3xl space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--je-muted)]">
          Product Architecture
        </p>
        <h1 className="font-editorial text-4xl font-semibold leading-tight text-[var(--je-obsidian)] sm:text-5xl">
          Built for manufacturers, wholesalers, and multi-store jewellers.
        </h1>
        <p className="text-base leading-relaxed text-[var(--je-muted)]">
          Explore the four integrated modules of JewelERP. Select a module below to inspect its
          operational controls and compliance workflows.
        </p>
      </section>

      {/* Interactive 4-Tab Module Explorer */}
      <section className="space-y-6">
        <div
          role="tablist"
          aria-label="JewelERP product modules"
          className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
        >
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            const isActive = mod.id === activeId;
            return (
              <button
                key={mod.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveId(mod.id)}
                className={cn(
                  'flex items-center gap-2.5 rounded-[6px] border px-4 py-3 text-left text-sm font-medium transition-colors',
                  isActive
                    ? 'border-[var(--je-obsidian)] bg-[var(--je-obsidian)] text-[var(--je-ivory)]'
                    : 'border-[var(--je-stone)] bg-[var(--je-surface-tint)]/60 text-[var(--je-obsidian)] hover:border-[var(--je-champagne)]',
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    isActive ? 'text-[var(--je-champagne)]' : 'text-[var(--je-muted)]',
                  )}
                  aria-hidden="true"
                />
                <span>{mod.label}</span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          className="grid gap-8 rounded-[8px] border border-[var(--je-stone)] bg-[var(--je-surface-tint)]/50 p-6 sm:p-8 lg:grid-cols-12"
        >
          <div className="space-y-4 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-[4px] border border-[var(--je-champagne)] bg-[var(--je-ivory)] px-2.5 py-1 text-xs font-medium text-[var(--je-obsidian)]">
              <ActiveIcon className="h-3.5 w-3.5 text-[var(--je-champagne)]" aria-hidden="true" />
              <span>{activeModule.label}</span>
            </div>
            <h2 className="font-editorial text-3xl font-semibold text-[var(--je-obsidian)]">
              {activeModule.headline}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--je-muted)]">
              {activeModule.description}
            </p>
            <div className="pt-2">
              <Link
                to="/contact"
                className="inline-flex items-center rounded-[6px] border border-[var(--je-obsidian)] bg-[var(--je-obsidian)] px-4 py-2 text-xs font-medium text-[var(--je-ivory)] hover:opacity-90"
              >
                Schedule Module Walkthrough
              </Link>
            </div>
          </div>

          <div className="rounded-[6px] border border-[var(--je-stone)] bg-[var(--je-ivory)] p-5 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--je-muted)]">
              Included Controls
            </p>
            <ul className="mt-4 space-y-3">
              {activeModule.capabilities.map((cap) => (
                <li key={cap} className="flex items-start gap-2.5 text-sm text-[var(--je-obsidian)]">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--je-champagne)]"
                    aria-hidden="true"
                  />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Mid-Page Brochure Strip */}
      <section className="flex flex-col justify-between gap-6 rounded-[8px] border border-[var(--je-stone)] bg-[var(--je-surface-tint)] p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-1">
          <h3 className="font-editorial text-2xl font-semibold text-[var(--je-obsidian)]">
            Need the complete module specification sheet?
          </h3>
          <p className="text-sm text-[var(--je-muted)]">
            Download the JewelERP educational brochure PDF for offline review.
          </p>
        </div>
        <BrochureDownloadButton
          visitedPage="/product"
          variant="dark"
          label="Download Brochure (PDF)"
        />
      </section>
    </div>
  );
}

export default ProductPage;
