import Link from 'next/link';

import { buttonClassName } from '@/components/ui/button';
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
  'min-h-11 w-full rounded-button border border-line bg-surface px-3 text-base font-medium text-ink';

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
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
export function FilterBar({ filters, academy }: { filters: LeadFilters; academy: Academy }) {
  // "Guest/Tour" only exists at X Fit (same rule as the Add lead form).
  const sources = LEAD_SOURCES.filter((item) => academy === 'xfit' || item !== 'Guest/Tour');
  const active = hasActiveFilters(filters);

  return (
    <form action="/leads" method="get" role="search" className="space-y-3">
      {filters.status !== 'open' && <input type="hidden" name="status" value={filters.status} />}
      {filters.view !== 'auto' && <input type="hidden" name="view" value={filters.view} />}

      <div className="flex gap-2">
        <label htmlFor="lead-search" className="sr-only">
          Search by name or phone
        </label>
        <input
          id="lead-search"
          name="q"
          defaultValue={filters.q}
          placeholder="Search name or phone"
          className="min-h-11 min-w-0 flex-1 rounded-button border border-line bg-surface px-3 text-base font-medium text-ink"
        />
        <button type="submit" className={buttonClassName('secondary')}>
          Search
        </button>
      </div>

      <details open={active} className="group rounded-card border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 text-sm font-bold text-ink">
          Filters and sorting
          {active && (
            <span className="rounded-chip bg-brand-soft px-2 py-0.5 text-xs text-brand-soft-ink">
              On
            </span>
          )}
        </summary>
        <div className="grid grid-cols-1 gap-3 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <select id="lead-sort" name="sort" defaultValue={filters.sort} className={SELECT_CLASS}>
              {(Object.keys(SORT_LABELS) as LeadSort[]).map((key) => (
                <option key={key} value={key}>
                  {SORT_LABELS[key]}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
            <button type="submit" className={buttonClassName('primary')}>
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
                className={buttonClassName('ghost')}
              >
                Clear filters
              </Link>
            )}
          </div>
        </div>
      </details>
    </form>
  );
}
