import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Skeleton } from './skeleton';
import { STAGGER_CLASS, staggerStyle } from '@/lib/design/motion';

/**
 * Lists of records (feature 012, FR-004, research R5, contracts/design-guide.md §3). One table, one DOM:
 * from 768 px it is a table that scrolls inside its own box with the first column kept in view; below
 * 768 px each row restyles into a card (title, status in the corner, labelled details, actions), so the
 * page never scrolls sideways and test ids are never doubled. The table roles are explicit, because some
 * browsers drop table semantics when the cells are restyled as a card.
 */
export type ColumnRole = 'primary' | 'secondary' | 'meta' | 'status' | 'actions';

export interface Column<T> {
  id: string;
  header: ReactNode;
  /** Plain-text label used on phone cards (defaults to `header` when it is a string). */
  label?: string;
  cell: (row: T) => ReactNode;
  role?: ColumnRole;
  align?: 'left' | 'right';
  className?: string;
}

const CARD_CELL: Record<ColumnRole, string> = {
  primary: 'max-md:col-start-1 max-md:row-start-1 max-md:min-w-0 max-md:font-medium',
  secondary: 'max-md:col-span-2 max-md:min-w-0 max-md:text-sm max-md:text-muted-foreground',
  status: 'max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end',
  meta: 'max-md:col-span-2 max-md:flex max-md:items-center max-md:justify-between max-md:gap-3 max-md:text-sm max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]',
  actions: 'max-md:col-span-2 max-md:flex max-md:flex-wrap max-md:gap-2 max-md:pt-2 max-md:[&>*]:flex-1',
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  rowProps,
  loading = false,
  empty,
  caption,
  className,
  testId,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  /** Extra attributes per row, e.g. `data-testid` used by tests. */
  rowProps?: (row: T) => HTMLAttributes<HTMLTableRowElement> & Record<`data-${string}`, string | undefined>;
  loading?: boolean;
  /** Shown instead of the table when there are no rows (an EmptyState). */
  empty?: ReactNode;
  caption?: string;
  className?: string;
  /** `data-testid` of the table element itself. */
  testId?: string;
}) {
  if (!loading && rows && rows.length === 0 && empty) return <>{empty}</>;
  return (
    <div
      tabIndex={0}
      className={cn(
        'w-full min-w-0 max-w-full rounded-lg border bg-card shadow-soft [contain:inline-size] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:border-0 max-md:bg-transparent max-md:shadow-none md:overflow-x-auto',
        className,
      )}
    >
      <table role="table" data-testid={testId} className="w-full caption-bottom text-sm max-md:block">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead role="rowgroup" className="bg-muted/60 max-md:sr-only">
          <tr role="row" className="border-b">
            {columns.map((column, i) => (
              <th
                key={column.id}
                role="columnheader"
                scope="col"
                className={cn(
                  'h-10 whitespace-nowrap px-3 text-left align-middle text-xs font-semibold text-muted-foreground',
                  column.align === 'right' && 'text-right',
                  i === 0 && 'md:sticky md:left-0 md:z-10 md:bg-muted',
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-md:grid max-md:gap-3">
          {loading
            ? Array.from({ length: 5 }, (_, r) => (
                <tr key={`skeleton-${r}`} role="row" className="border-b max-md:block max-md:rounded-lg max-md:border max-md:bg-card max-md:p-4">
                  {columns.map((column) => (
                    <td key={column.id} role="cell" className="p-3 max-md:block max-md:p-1">
                      <Skeleton className="h-4 w-full max-w-40" />
                    </td>
                  ))}
                </tr>
              ))
            : (rows ?? []).map((row, index) => (
                <tr
                  key={rowKey(row)}
                  role="row"
                  {...rowProps?.(row)}
                  style={{ ...staggerStyle(index), ...rowProps?.(row)?.style }}
                  className={cn(
                    'border-b transition-colors duration-(--dur-fast) hover:bg-mist/45 last:border-0',
                    STAGGER_CLASS,
                    'max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-start max-md:gap-x-3 max-md:gap-y-1.5 max-md:rounded-xl max-md:border max-md:bg-card max-md:p-4 max-md:shadow-soft max-md:last:border',
                    rowProps?.(row)?.className,
                  )}
                >
                  {columns.map((column, i) => {
                    const role = column.role ?? (i === 0 ? 'primary' : 'meta');
                    const label = column.label ?? (typeof column.header === 'string' ? column.header : undefined);
                    return (
                      <td
                        key={column.id}
                        role="cell"
                        data-label={role === 'meta' ? label : undefined}
                        className={cn(
                          'p-3 align-middle max-md:p-0',
                          column.align === 'right' && 'md:text-right',
                          i === 0 && 'md:sticky md:left-0 md:z-10 md:bg-card',
                          CARD_CELL[role],
                          column.className,
                        )}
                      >
                        {column.cell(row)}
                      </td>
                    );
                  })}
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
