import Link from 'next/link';

import { leadsHref, type LeadFilters, type LeadView } from '@/features/leads/filters';
import { cn } from '@/lib/cn';

type ShownView = Exclude<LeadView, 'auto'>;

const VIEWS: readonly { view: ShownView; label: string }[] = [
  { view: 'list', label: 'List' },
  { view: 'cards', label: 'Cards' },
  { view: 'board', label: 'Board' },
];

/** List / Cards / Board switch. Links, so it works without scripts. Hidden on the phone. */
export function ViewToggle({
  filters,
  activeView,
}: {
  filters: LeadFilters;
  /** What is on screen now when the address has no view yet. */
  activeView?: ShownView;
}) {
  const current = activeView ?? (filters.view === 'auto' ? undefined : filters.view);
  return (
    <nav
      aria-label="Choose how to see the leads"
      className="hidden items-center rounded-full border-[1.5px] border-line bg-surface p-[3px] lg:inline-flex"
    >
      {VIEWS.map(({ view, label }) => {
        const selected = current === view;
        return (
          <Link
            key={view}
            href={leadsHref(filters, { view })}
            aria-current={selected ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 items-center justify-center rounded-full px-[18px] text-[14px] font-bold transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              selected ? 'bg-hero text-hero-ink' : 'text-ink-muted hover:text-ink',
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
