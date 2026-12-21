import Link from 'next/link';

import { chipClassName } from '@/components/ui/chip';
import { leadsHref, type LeadFilter, type LeadFilters } from '@/features/leads/filters';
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
    <nav aria-label="Filter leads by status" className="flex gap-2 overflow-x-auto pb-1">
      {CHIPS.map(({ filter, label }) => (
        <Link
          key={filter}
          href={leadsHref(filters, { status: filter })}
          aria-current={filters.status === filter ? 'page' : undefined}
          className={chipClassName(filters.status === filter, 'shrink-0')}
        >
          {label}
          <span className="text-xs font-bold tabular-nums opacity-90">{counts[filter]}</span>
        </Link>
      ))}
    </nav>
  );
}
