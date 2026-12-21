import Link from 'next/link';

import { leadsHref, type LeadFilter, type LeadFilters } from '@/features/leads/filters';
import { cn } from '@/lib/cn';
import { LEAD_STATUSES, isClosedStatus } from '@/lib/lead-statuses';

const CHIPS: readonly { filter: LeadFilter; label: string }[] = [
  { filter: 'open', label: 'Open' },
  ...LEAD_STATUSES.filter((status) => !isClosedStatus(status) && status !== 'Paid').map(
    (status) => ({ filter: status as LeadFilter, label: status }),
  ),
  { filter: 'closed', label: 'Closed' },
];

interface StatusChipsProps {
  filters: LeadFilters;
  counts: Record<LeadFilter, number>;
}

/** Filter chips. They are links, so the page works without scripts and can be bookmarked. */
export function StatusChips({ filters, counts }: StatusChipsProps) {
  return (
    <nav
      aria-label="Filter leads by status"
      className="-mr-4 flex gap-2 overflow-x-auto pr-4 pb-1 lg:mr-0 lg:pr-0"
    >
      {CHIPS.map(({ filter, label }) => {
        const active = filters.status === filter;
        return (
          <Link
            key={filter}
            href={leadsHref(filters, { status: filter })}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] px-4 py-2.5 text-[14px] font-bold whitespace-nowrap transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              active
                ? 'border-hero bg-hero text-hero-ink'
                : 'border-line bg-surface text-ink hover:bg-row',
            )}
          >
            {label}
            <span
              className={cn(
                'font-display text-[14px] font-extrabold tabular-nums',
                active ? 'text-hero-ink' : 'text-ink-muted',
              )}
            >
              {counts[filter]}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
