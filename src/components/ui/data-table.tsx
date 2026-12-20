import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface DataTableColumn<Row> {
  key: string;
  header: string;
  cell: (row: Row) => ReactNode;
  align?: 'left' | 'right';
}

interface DataTableProps<Row> {
  /** Read by screen readers. Not shown. */
  caption: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  getRowKey: (row: Row) => string;
  /** For example "max-h-96" to make the header stick while the rows scroll. */
  maxHeightClassName?: string;
}

/** A real table for the desktop screens. Scrolls sideways on small screens. */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  maxHeightClassName,
}: DataTableProps<Row>) {
  return (
    <div
      className={cn(
        'overflow-auto rounded-card border border-line bg-surface shadow-card',
        maxHeightClassName,
      )}
    >
      <table className="w-full text-left text-sm tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-surface">
          <tr className="border-b border-line">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  'px-3.5 py-3 text-xs font-semibold whitespace-nowrap text-ink-muted',
                  column.align === 'right' && 'text-right',
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getRowKey(row)} className="border-b border-divider last:border-b-0">
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cn(
                    'px-3.5 py-3 font-medium whitespace-nowrap text-ink',
                    column.align === 'right' && 'text-right',
                  )}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
