import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/common/Button';

export function Pagination({
  page = 1,
  totalPages = 1,
  total = 0,
  limit = 10,
  onPageChange,
}) {
  const safeTotalPages = Math.max(1, totalPages);
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] px-4 py-2.5 text-xs text-[var(--mp-text-secondary)]"
    >
      <p className="tabular-nums">
        Showing <span className="font-medium text-[var(--mp-text-primary)]">{startItem}</span>–
        <span className="font-medium text-[var(--mp-text-primary)]">{endItem}</span> of{' '}
        <span className="font-medium text-[var(--mp-text-primary)]">{total}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Prev</span>
        </Button>
        <span className="px-2 tabular-nums text-[var(--mp-text-primary)]">
          Page {page} of {safeTotalPages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}

export default Pagination;
