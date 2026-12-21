import Link from 'next/link';

import { leadsHref, type LeadFilters } from '@/features/leads/filters';
import { cn } from '@/lib/cn';

const PILL =
  'inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] px-5 text-[14px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

/** Previous / Next with the page number. Plain links, so it keeps all filters. */
export function Pagination({
  filters,
  page,
  pageCount,
  className,
}: {
  filters: LeadFilters;
  page: number;
  pageCount: number;
  className?: string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pages" className={cn('flex items-center justify-between gap-2', className)}>
      {page > 1 ? (
        <Link
          href={leadsHref(filters, { page: page - 1 })}
          rel="prev"
          className={cn(PILL, 'border-line bg-surface text-ink hover:bg-row')}
        >
          Previous
        </Link>
      ) : (
        <span
          aria-disabled
          className={cn(PILL, 'pointer-events-none border-line bg-surface text-ink opacity-50')}
        >
          Previous
        </span>
      )}
      <span className="text-[14px] font-semibold text-ink-muted tabular-nums">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link
          href={leadsHref(filters, { page: page + 1 })}
          rel="next"
          className={cn(PILL, 'border-line bg-surface text-ink hover:bg-row')}
        >
          Next
        </Link>
      ) : (
        <span
          aria-disabled
          className={cn(PILL, 'pointer-events-none border-line bg-surface text-ink opacity-50')}
        >
          Next
        </span>
      )}
    </nav>
  );
}
