import { Search, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import {
  hasActiveFilters,
  leadsHref,
  type FollowUpFilter,
  type LeadFilters,
  type LeadSort,
} from '@/features/leads/filters';
import { LEAD_SOURCES, PROGRAMS } from '@/features/leads/schema';
import type { Academy } from '@/lib/ids';

const FOLLOW_UP_LABELS: Record<FollowUpFilter, string> = {
  any: 'Any time',
  overdue: 'Overdue',
  today: 'Today',
  week: 'Next 7 days',
  none: 'No date set',
};

const SORT_LABELS: Record<LeadSort, string> = {
  newest: 'Newest first',
  call: 'Next call, soonest',
  money: 'Expected money, highest',
  name: 'Name, A to Z',
};

const SELECT_CLASS =
  'min-h-11 w-full rounded-[16px] border-[1.5px] border-line bg-surface px-3.5 text-[14px] font-semibold text-ink';

const FOCUS_CLASS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-xs font-bold text-ink-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

/**
 * Search and filters. A plain form (GET), so it works without scripts and the address can be
 * bookmarked. The status chip and the view stay as they are when it is sent.
 */
export function FilterBar({
  filters,
  academy,
  trailing,
}: {
  filters: LeadFilters;
  academy: Academy;
  /** Extra control at the end of the toolbar (for example the view switch). */
  trailing?: ReactNode;
}) {
  // "Guest/Tour" only exists at X Fit (same rule as the Add lead form).
  const sources = LEAD_SOURCES.filter((item) => academy === 'xfit' || item !== 'Guest/Tour');
  const active = hasActiveFilters(filters);

  return (
    <form action="/leads" method="get" role="search">
      {filters.status !== 'open' && <input type="hidden" name="status" value={filters.status} />}
      {filters.view !== 'auto' && <input type="hidden" name="view" value={filters.view} />}

      <div className="flex items-center gap-2 lg:gap-3">
        <div className="flex h-12 min-w-0 flex-1 items-center rounded-full border-[1.5px] border-line bg-surface pl-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand lg:h-[50px] lg:pl-2">
          <button
            type="submit"
            aria-label="Search"
            className={`flex size-11 flex-none items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink ${FOCUS_CLASS}`}
          >
            <Search aria-hidden size={19} strokeWidth={2} />
          </button>
          <label htmlFor="lead-search" className="sr-only">
            Search by name or phone
          </label>
          <input
            id="lead-search"
            name="q"
            defaultValue={filters.q}
            placeholder="Search name or phone"
            className="h-full min-w-0 flex-1 bg-transparent pr-3 text-[15px] font-semibold text-ink outline-none placeholder:text-ink-muted lg:pr-4 lg:text-[16px]"
          />
        </div>

        <details open={active} className="group relative">
          <summary
            aria-label="Filters and sorting"
            className={`inline-flex size-12 cursor-pointer list-none items-center justify-center gap-2 rounded-full border-[1.5px] border-line bg-surface text-[15px] font-bold text-ink transition-colors hover:bg-row lg:h-[50px] lg:w-auto lg:px-5 [&::-webkit-details-marker]:hidden ${FOCUS_CLASS}`}
          >
            <SlidersHorizontal aria-hidden size={19} strokeWidth={2} />
            <span aria-hidden className="hidden lg:inline">
              Filters and sorting
            </span>
            {active && <span aria-hidden className="size-2 rounded-full bg-accent" />}
          </summary>

          <div className="absolute top-[calc(100%+10px)] right-0 z-30 w-[min(calc(100vw-32px),680px)] rounded-[24px] border border-line bg-surface p-4 shadow-card">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {academy === 'change' && (
                <Field id="lead-program" label="Program">
                  <select
                    id="lead-program"
                    name="program"
                    defaultValue={filters.program ?? ''}
                    className={SELECT_CLASS}
                  >
                    <option value="">All programs</option>
                    {PROGRAMS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <Field id="lead-source" label="Where the lead came from">
                <select
                  id="lead-source"
                  name="source"
                  defaultValue={filters.source ?? ''}
                  className={SELECT_CLASS}
                >
                  <option value="">All sources</option>
                  {sources.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="lead-follow-up" label="Next call">
                <select
                  id="lead-follow-up"
                  name="followUp"
                  defaultValue={filters.followUp}
                  className={SELECT_CLASS}
                >
                  {(Object.keys(FOLLOW_UP_LABELS) as FollowUpFilter[]).map((key) => (
                    <option key={key} value={key}>
                      {FOLLOW_UP_LABELS[key]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="lead-sort" label="Sort by">
                <select
                  id="lead-sort"
                  name="sort"
                  defaultValue={filters.sort}
                  className={SELECT_CLASS}
                >
                  {(Object.keys(SORT_LABELS) as LeadSort[]).map((key) => (
                    <option key={key} value={key}>
                      {SORT_LABELS[key]}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="flex items-center gap-2 pt-1 sm:col-span-2">
                <button
                  type="submit"
                  className={`inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 text-[14px] font-bold text-accent-ink transition-colors ${FOCUS_CLASS}`}
                >
                  Apply
                </button>
                {active && (
                  <Link
                    href={leadsHref(filters, {
                      q: '',
                      program: null,
                      source: null,
                      followUp: 'any',
                      sort: 'newest',
                    })}
                    className={`inline-flex min-h-11 items-center justify-center rounded-full border border-line px-5 text-[14px] font-bold text-ink transition-colors hover:bg-row ${FOCUS_CLASS}`}
                  >
                    Clear filters
                  </Link>
                )}
              </div>
            </div>
          </div>
        </details>

        {trailing}
      </div>
    </form>
  );
}
