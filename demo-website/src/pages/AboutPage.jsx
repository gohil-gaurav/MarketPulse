import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileCheck2, Lock, Scale } from 'lucide-react';
import { useVisitor } from '@/hooks/useVisitor';

const PRINCIPLES = [
  {
    title: 'Gram-Level Accuracy',
    icon: Scale,
    detail:
      'Jewellery operations fail when spreadsheets lose track of fractional bullion weights, stone deductions, and karigar dust recovery.',
  },
  {
    title: 'Immutable Auditability',
    icon: FileCheck2,
    detail:
      'Every branch transfer, rate lock, and hallmark assignment maintains a clear timestamped operational trail.',
  },
  {
    title: 'Role-Scoped Security',
    icon: Lock,
    detail:
      'Separate boundaries ensure public product evaluation never exposes private customer ledgers or internal sales workspaces.',
  },
  {
    title: 'Indian Jewellery Compliance',
    icon: BookOpen,
    detail:
      'Workflows are structured around BIS HUID hallmarking, old-gold exchange valuation, and GST tax reporting.',
  },
];

export function AboutPage() {
  const { touchActivityTimestamp } = useVisitor();

  useEffect(() => {
    touchActivityTimestamp().catch(() => {});
  }, [touchActivityTimestamp]);

  return (
    <div className="space-y-16">
      <section className="je-reveal max-w-3xl space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--je-muted)]">
          About JewelERP
        </p>
        <h1 className="font-editorial text-4xl font-semibold leading-tight text-[var(--je-obsidian)] sm:text-5xl">
          Why a fictional Jewellery ERP powers MarketPulse.
        </h1>
        <p className="text-base leading-relaxed text-[var(--je-muted)]">
          Jewellery manufacturers, wholesalers, and multi-store retailers manage high-value inventory
          where manual ledgers cause unmonitored metal loss and disconnected showroom stock.
          JewelERP models that B2B SaaS domain as an interactive demonstration storefront for the
          MarketPulse intelligence platform.
        </p>
      </section>

      {/* 2x2 Engineering Principles */}
      <section className="grid gap-6 md:grid-cols-2">
        {PRINCIPLES.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-[8px] border border-[var(--je-stone)] bg-[var(--je-surface-tint)]/60 p-6"
            >
              <Icon className="h-5 w-5 text-[var(--je-champagne)]" aria-hidden="true" />
              <h2 className="mt-3 font-editorial text-2xl font-semibold text-[var(--je-obsidian)]">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--je-muted)]">{item.detail}</p>
            </div>
          );
        })}
      </section>

      {/* Honest Educational Disclosure */}
      <section className="rounded-[8px] border border-[var(--je-champagne)] bg-[var(--je-obsidian)] p-6 text-[var(--je-ivory)] sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--je-champagne)]">
          Educational Demonstration Disclosure
        </p>
        <h2 className="mt-2 font-editorial text-2xl font-semibold text-[var(--je-ivory)]">
          No fabricated testimonials, partner logos, or adoption claims.
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--je-stone)]">
          JewelERP is an educational demonstration companion application built for the MarketPulse
          project. Simulated company switching in the top bar uses designated demo accounts strictly
          to demonstrate B2B buying-intent activity tracking without commercial IP enrichment.
        </p>
        <div className="mt-5">
          <Link
            to="/contact"
            className="inline-flex items-center rounded-[6px] bg-[var(--je-champagne)] px-4 py-2 text-xs font-semibold text-[var(--je-obsidian)] hover:opacity-90"
          >
            Test Contact Enquiry Tracking →
          </Link>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
