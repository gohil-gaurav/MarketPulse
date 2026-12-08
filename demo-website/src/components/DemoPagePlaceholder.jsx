export function DemoPagePlaceholder({ eyebrow, title, description, trackingNote }) {
  return (
    <section className="je-reveal flex flex-col gap-6">
      <div className="border-b border-[var(--je-stone)] pb-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--je-muted)]">
          {eyebrow}
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-semibold text-[var(--je-obsidian)] sm:text-5xl">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-[var(--je-muted)]">{description}</p>
      </div>

      <div className="rounded-[8px] border border-[var(--je-stone)] bg-[var(--je-surface-tint)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-[var(--je-obsidian)]">
            Phase 04 Structural Route Placeholder
          </h2>
          <span className="rounded-[4px] border border-[var(--je-champagne)] bg-[var(--je-obsidian)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--je-champagne)]">
            Phase 08 (MP-032 / MP-035)
          </span>
        </div>
        <p className="mt-2 text-sm text-[var(--je-muted)]">{trackingNote}</p>
      </div>
    </section>
  );
}

export default DemoPagePlaceholder;
