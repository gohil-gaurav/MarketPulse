import { cn } from '@/utils/cn';

export function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-[6px] bg-[var(--mp-bg-selected)]',
        className,
      )}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-5">
      <Skeleton className="mb-3 h-3 w-24" />
      <Skeleton className="mb-2 h-7 w-28" />
      <Skeleton className="h-3 w-36" />
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <div className="overflow-hidden rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)]">
      <div className="border-b border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] px-4 py-3">
        <Skeleton className="h-3.5 w-48" />
      </div>
      <div className="divide-y divide-[var(--mp-border)]">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} className="grid gap-4 px-4 py-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {Array.from({ length: columns }).map((__, colIdx) => (
              <Skeleton key={colIdx} className="h-4 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
