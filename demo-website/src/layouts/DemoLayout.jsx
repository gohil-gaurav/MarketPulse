import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { cn } from '@/utils/cn';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Product', to: '/product' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function DemoLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--je-ivory)] text-[var(--je-obsidian)]">
      {/* Persistent Educational Demonstration Notice Strip */}
      <div className="bg-[var(--je-obsidian)] px-4 py-2 text-xs text-[var(--je-ivory)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-[4px] border border-[var(--je-champagne)] px-2 py-0.5 text-[11px] font-medium tracking-wide text-[var(--je-champagne)]">
            EDUCATIONAL DEMO · SIMULATED IDENTITY
          </span>
          <span className="text-[11px] text-[var(--je-stone)]">
            Fictional Jewellery ERP showcase for MarketPulse intent-scoring evaluation (Phase 08 integrates tracking)
          </span>
        </div>
      </div>

      {/* Editorial Header */}
      <header className="border-b border-[var(--je-stone)] bg-[var(--je-ivory)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-baseline gap-2">
            <span className="font-editorial text-2xl font-semibold tracking-tight text-[var(--je-obsidian)]">
              JewelERP
            </span>
            <span className="hidden text-[11px] uppercase tracking-[0.14em] text-[var(--je-muted)] sm:inline">
              Atelier Suite
            </span>
          </Link>

          <nav aria-label="Primary website navigation" className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'text-[var(--je-obsidian)] underline decoration-[var(--je-champagne)] decoration-2 underline-offset-8'
                      : 'text-[var(--je-muted)] hover:text-[var(--je-obsidian)]',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/contact"
              className="hidden rounded-[6px] border border-[var(--je-obsidian)] bg-[var(--je-obsidian)] px-3.5 py-2 text-xs font-medium text-[var(--je-ivory)] transition-colors hover:opacity-90 sm:inline-flex"
            >
              Request Demo
            </Link>
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--je-stone)] text-[var(--je-obsidian)] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile website navigation"
            className="border-t border-[var(--je-stone)] bg-[var(--je-surface-tint)] px-4 py-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-[6px] px-3 py-2 text-sm font-medium',
                      isActive
                        ? 'bg-[var(--je-obsidian)] text-[var(--je-ivory)]'
                        : 'text-[var(--je-obsidian)] hover:bg-[var(--je-ivory)]',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <Outlet />
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-[var(--je-stone)] bg-[var(--je-surface-tint)] px-4 py-8 text-xs text-[var(--je-muted)] sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-editorial text-lg font-semibold text-[var(--je-obsidian)]">
              JewelERP
            </p>
            <p className="mt-1 max-w-xl">
              MarketPulse Educational B2B Demonstration — JewelERP is a fictional ERP vendor.
              Simulated company switching is for ABM intent-scoring evaluation only; no commercial
              IP enrichment is performed.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 font-medium text-[var(--je-obsidian)]">
            {NAV_LINKS.map((item) => (
              <Link key={item.to} to={item.to} className="hover:underline underline-offset-4">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default DemoLayout;
