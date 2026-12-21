import Link from 'next/link';

import { leadsHref, type LeadFilters, type LeadView } from '@/features/leads/filters';
import { cn } from '@/lib/cn';

const VIEWS: readonly { view: Exclude<LeadView, 'auto'>; label: string }[] = [
  { view: 'list', label: 'List' },
  { view: 'cards', label: 'Cards' },
  { view: 'board', label: 'Board' },
];

/** List / Cards / Board switch. Links, so it works without scripts. */
export function ViewToggle({ filters }: { filters: LeadFilters }) {
  return (
    <nav
      aria-label="Choose how to see the leads"
      className="inline-flex rounded-button border border-line bg-surface p-1"
    >
      {VIEWS.map(({ view, label }) => {
        const selected = filters.view === view;
        return (
          <Link
            key={view}
            href={leadsHref(filters, { view })}
            aria-current={selected ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 min-w-16 items-center justify-center rounded-button px-4 text-sm font-bold',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              selected ? 'bg-brand text-brand-ink' : 'text-ink',
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
