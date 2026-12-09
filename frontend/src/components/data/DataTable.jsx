import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/Skeleton';
import { cn } from '@/utils/cn';

export function DataTable({
  columns = [],
  data,
  rows,
  isLoading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'No records match your current search or filter criteria.',
  emptyState = null,
  sortBy,
  sortOrder = 'asc',
  onSort,
  rowKey = '_id',
  getRowId,
}) {
  const tableRows = Array.isArray(data) ? data : Array.isArray(rows) ? rows : [];

  if (isLoading) {
    return <TableSkeleton rows={5} columns={Math.max(columns.length, 4)} />;
  }

  if (!tableRows.length) {
    return emptyState || <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="min-w-0 overflow-x-auto rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)]">
      <table className="w-full min-w-[680px] border-collapse text-left text-sm">
        <thead>
          <tr className="h-[38px] border-b border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] text-xs font-medium text-[var(--mp-text-secondary)]">
            {columns.map((col) => {
              const colLabel = col.label ?? col.header ?? '';
              const alignRight = col.align === 'right';
              return (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    'px-4 py-2 whitespace-nowrap',
                    alignRight && 'text-right',
                    col.headerClassName,
                  )}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className={cn(
                        'inline-flex items-center gap-1 hover:text-[var(--mp-text-primary)]',
                        alignRight && 'ml-auto',
                      )}
                    >
                      <span>{colLabel}</span>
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
                    colLabel
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--mp-border)]">
          {tableRows.map((row, idx) => {
            const key =
              typeof getRowId === 'function'
                ? getRowId(row)
                : row?.[rowKey] ?? row?.id ?? idx;
            return (
              <tr
                key={key}
                className="h-[44px] transition-colors duration-150 hover:bg-[var(--mp-bg-hover)]"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'px-4 py-2.5 text-[var(--mp-text-primary)]',
                      col.align === 'right' && 'text-right',
                      col.cellClassName,
                    )}
                  >
                    {typeof col.render === 'function' ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
