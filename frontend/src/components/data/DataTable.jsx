import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/Skeleton';
import { cn } from '@/utils/cn';

export function DataTable({
  columns = [],
  data = [],
  isLoading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Records matching your criteria will appear here once module integration is active.',
  sortBy,
  sortOrder = 'asc',
  onSort,
  rowKey = '_id',
}) {
  if (isLoading) {
    return <TableSkeleton rows={5} columns={Math.max(columns.length, 4)} />;
  }

  if (!data.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="overflow-x-auto rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)]">
      <table className="w-full min-w-[680px] border-collapse text-left text-sm">
        <thead>
          <tr className="h-[38px] border-b border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] text-xs font-medium text-[var(--mp-text-secondary)]">
            {columns.map((col) => (
              <th key={col.key} scope="col" className={cn('px-4 py-2', col.headerClassName)}>
                {col.sortable && onSort ? (
                  <button
                    type="button"
                    onClick={() => onSort(col.key)}
                    className="inline-flex items-center gap-1 hover:text-[var(--mp-text-primary)]"
                  >
                    <span>{col.label}</span>
                    {sortBy === col.key ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                    )}
                  </button>
                ) : (
                  col.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--mp-border)]">
          {data.map((row, idx) => (
            <tr
              key={row[rowKey] ?? idx}
              className="h-[44px] transition-colors duration-150 hover:bg-[var(--mp-bg-hover)]"
            >
              {columns.map((col) => (
                <td key={col.key} className={cn('px-4 py-2.5 text-[var(--mp-text-primary)]', col.cellClassName)}>
                  {typeof col.render === 'function' ? col.render(row) : row[col.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
