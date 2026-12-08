import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="rounded-[8px] border border-[var(--je-stone)] bg-[var(--je-surface-tint)] p-8 text-center">
      <h1 className="font-editorial text-3xl font-semibold text-[var(--je-obsidian)]">
        404 — Page not found
      </h1>
      <p className="mt-2 text-sm text-[var(--je-muted)]">
        The requested JewelERP page could not be found.
      </p>
      <Link
        to="/"
        className="mt-4 inline-flex rounded-[6px] bg-[var(--je-obsidian)] px-4 py-2 text-xs font-medium text-[var(--je-ivory)]"
      >
        Return Home
      </Link>
    </section>
  );
}

export default NotFoundPage;
