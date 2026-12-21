import { Search, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';

import { DatePickerField } from '@/components/ui/date-picker';
import { PROGRAMS } from '@/features/leads/schema';
import { ColumnVisibility } from '@/features/members/column-visibility';
import {
  DEFAULT_DIRECTION,
  ENDS_WITHIN,
  EXPIRED_WITHIN,
  hasActiveFilters,
  membersHref,
  PAGE_SIZES,
  SORT_LABELS,
  SORTS,
  STATUS_FILTERS,
  STATUS_LABELS,
  type MemberFilters,
  type MemberView,
} from '@/features/members/filters';
import { TABLE_COLUMNS } from '@/features/members/member-table';
import { cn } from '@/lib/cn';

/** The same filters as the page, so the file holds what Yomna sees (all pages). */
function exportHref(filters: MemberFilters): string {
  return membersHref({ ...filters, view: 'list' }, { view: null, page: null, size: null }).replace(
    '/members',
    '/members/export',
  );
}

const VIEW_OPTIONS: readonly { view: MemberView; label: string }[] = [
  { view: 'list', label: 'List' },
  { view: 'cards', label: 'Cards' },
  { view: 'board', label: 'Board' },
];

function chipClass(active: boolean): string {
  return cn(
    'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] px-4 py-2.5 text-[14px] font-bold whitespace-nowrap transition-colors',
    FOCUS,
    active ? 'border-hero bg-hero text-hero-ink' : 'border-line bg-surface text-ink hover:bg-row',
  );
}

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const PILL_BUTTON = `inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-line bg-surface px-4 text-[14px] font-bold text-ink transition-colors hover:bg-row ${FOCUS}`;

const SELECT =
  'min-h-11 w-full rounded-[16px] border-[1.5px] border-line bg-surface px-3.5 text-[14px] font-semibold text-ink';

interface ToolbarProps {
  filters: MemberFilters;
  packages: readonly string[];
  showProgram: boolean;
  statusCounts: Record<string, number>;
  total: number;
  shown: number;
}

/** Search, view switch and filters. All plain links and a GET form, so it works without scripts. */
export function MembersToolbar({
  filters,
  packages,
  showProgram,
  statusCounts,
  total,
  shown,
}: ToolbarProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 lg:gap-3">
        <form action="/members" method="get" role="search" className="flex min-w-0 flex-1">
          {filters.status && <input type="hidden" name="status" value={filters.status} />}
          {filters.view !== 'list' && <input type="hidden" name="view" value={filters.view} />}
          {filters.program && <input type="hidden" name="program" value={filters.program} />}
          {filters.pkg && <input type="hidden" name="package" value={filters.pkg} />}
          {filters.endsWithin && <input type="hidden" name="ends" value={filters.endsWithin} />}
          {filters.problem && <input type="hidden" name="problem" value={filters.problem} />}
          {filters.sort !== 'name' && <input type="hidden" name="sort" value={filters.sort} />}
          {filters.size !== PAGE_SIZES[0] && (
            <input type="hidden" name="size" value={filters.size} />
          )}
          {filters.archived && <input type="hidden" name="archived" value="1" />}
          {filters.dir && <input type="hidden" name="dir" value={filters.dir} />}
          {filters.expiredWithin && (
            <input type="hidden" name="expired" value={filters.expiredWithin} />
          )}
          {filters.idType && <input type="hidden" name="idtype" value={filters.idType} />}
          {filters.startFrom && <input type="hidden" name="startfrom" value={filters.startFrom} />}
          {filters.startTo && <input type="hidden" name="startto" value={filters.startTo} />}
          {filters.endFrom && <input type="hidden" name="endfrom" value={filters.endFrom} />}
          {filters.endTo && <input type="hidden" name="endto" value={filters.endTo} />}
          <div className="flex h-12 min-w-0 flex-1 items-center rounded-full border-[1.5px] border-line bg-surface pl-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand lg:h-[50px] lg:pl-2">
            <button
              type="submit"
              aria-label="Search"
              className={`flex size-11 flex-none items-center justify-center rounded-full text-ink-muted hover:text-ink ${FOCUS}`}
            >
              <Search aria-hidden size={19} strokeWidth={2} />
            </button>
            <label htmlFor="member-search" className="sr-only">
              Search by name, phone or ID
            </label>
            <input
              id="member-search"
              name="q"
              defaultValue={filters.q}
              placeholder="Search name, phone or ID"
              className="h-full min-w-0 flex-1 bg-transparent pr-4 text-[15px] font-semibold text-ink outline-none placeholder:text-ink-muted lg:text-[16px]"
            />
          </div>
        </form>

        <details className="group relative">
          <summary
            aria-label="Filters and sorting"
            className={`inline-flex size-12 cursor-pointer list-none items-center justify-center gap-2 rounded-full border-[1.5px] border-line bg-surface text-[15px] font-bold text-ink hover:bg-row lg:h-[50px] lg:w-auto lg:px-5 [&::-webkit-details-marker]:hidden ${FOCUS}`}
          >
            <SlidersHorizontal aria-hidden size={19} strokeWidth={2} />
            <span aria-hidden className="hidden lg:inline">
              Filters and sorting
            </span>
            {hasActiveFilters(filters) && (
              <span aria-hidden className="size-2 rounded-full bg-accent" />
            )}
          </summary>
          <div className="absolute top-[calc(100%+10px)] right-0 z-30 w-[min(calc(100vw-32px),760px)] rounded-[24px] border border-line bg-surface p-4 shadow-card">
            <form
              action="/members"
              method="get"
              aria-label="More filters"
              className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              {filters.q && <input type="hidden" name="q" value={filters.q} />}
              {filters.archived && <input type="hidden" name="archived" value="1" />}
              {filters.showInactive && <input type="hidden" name="inactive" value="1" />}
              {filters.status && <input type="hidden" name="status" value={filters.status} />}
              {filters.view !== 'list' && <input type="hidden" name="view" value={filters.view} />}
              {showProgram && (
                <Field id="f-program" label="Program">
                  <select
                    id="f-program"
                    name="program"
                    defaultValue={filters.program ?? ''}
                    className={SELECT}
                  >
                    <option value="">All programs</option>
                    {PROGRAMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <Field id="f-package" label="Package">
                <select
                  id="f-package"
                  name="package"
                  defaultValue={filters.pkg ?? ''}
                  className={SELECT}
                >
                  <option value="">All packages</option>
                  {packages.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="f-ends" label="Ends within">
                <select
                  id="f-ends"
                  name="ends"
                  defaultValue={filters.endsWithin ?? ''}
                  className={SELECT}
                >
                  <option value="">Any time</option>
                  {ENDS_WITHIN.map((d) => (
                    <option key={d} value={d}>
                      {d} days
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="f-expired" label="Expired in the last">
                <select
                  id="f-expired"
                  name="expired"
                  defaultValue={filters.expiredWithin ?? ''}
                  className={SELECT}
                >
                  <option value="">Any time</option>
                  {EXPIRED_WITHIN.map((d) => (
                    <option key={d} value={d}>
                      {d} days
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="f-problem" label="Needs checking">
                <select
                  id="f-problem"
                  name="problem"
                  defaultValue={filters.problem ?? ''}
                  className={SELECT}
                >
                  <option value="">Nothing</option>
                  <option value="bad-phone">Bad phone</option>
                  <option value="no-id">Missing ID</option>
                </select>
              </Field>
              <Field id="f-sort" label="Sort by">
                <select id="f-sort" name="sort" defaultValue={filters.sort} className={SELECT}>
                  {SORTS.map((sort) => (
                    <option key={sort} value={sort}>
                      {SORT_LABELS[sort]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="f-size" label="Records per page">
                <select id="f-size" name="size" defaultValue={filters.size} className={SELECT}>
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size === 'all' ? 'All' : size}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="f-dir" label="Order">
                <select
                  id="f-dir"
                  name="dir"
                  defaultValue={filters.dir ?? DEFAULT_DIRECTION[filters.sort]}
                  className={SELECT}
                >
                  <option value="asc">Ascending (A→Z, oldest first)</option>
                  <option value="desc">Descending (Z→A, newest first)</option>
                </select>
              </Field>
              <Field id="f-idtype" label="ID type">
                <select
                  id="f-idtype"
                  name="idtype"
                  defaultValue={filters.idType ?? ''}
                  className={SELECT}
                >
                  <option value="">Any ID</option>
                  <option value="crm">New (cf / x)</option>
                  <option value="golds">Gold&apos;s (10xxx)</option>
                </select>
              </Field>
              <DateField
                id="f-startfrom"
                name="startfrom"
                label="Started from"
                value={filters.startFrom}
              />
              <DateField
                id="f-startto"
                name="startto"
                label="Started until"
                value={filters.startTo}
              />
              <DateField id="f-endfrom" name="endfrom" label="Ends from" value={filters.endFrom} />
              <DateField id="f-endto" name="endto" label="Ends until" value={filters.endTo} />
              <button
                type="submit"
                className={`inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 text-[14px] font-bold text-accent-ink ${FOCUS}`}
              >
                Apply
              </button>
              {hasActiveFilters(filters) && (
                <Link
                  href={membersHref(
                    {
                      ...filters,
                      q: '',
                      status: null,
                      program: null,
                      pkg: null,
                      endsWithin: null,
                      problem: null,
                      idType: null,
                      expiredWithin: null,
                      startFrom: null,
                      startTo: null,
                      endFrom: null,
                      endTo: null,
                    },
                    {},
                  )}
                  className={PILL_BUTTON}
                >
                  Clear filters
                </Link>
              )}
            </form>
          </div>
        </details>

        <nav
          aria-label="Choose view"
          className="hidden items-center rounded-full border-[1.5px] border-line bg-surface p-[3px] lg:inline-flex"
        >
          {VIEW_OPTIONS.map(({ view, label }) => (
            <Link
              key={view}
              href={membersHref(filters, { view })}
              aria-current={filters.view === view ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 items-center justify-center rounded-full px-[18px] text-[14px] font-bold transition-colors',
                FOCUS,
                filters.view === view ? 'bg-hero text-hero-ink' : 'text-ink-muted hover:text-ink',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <nav
        aria-label="Filter members by status"
        className="-mr-4 flex gap-2 overflow-x-auto pr-4 pb-1 lg:mr-0 lg:pr-0"
      >
        <Link
          href={membersHref(filters, { status: null })}
          aria-current={filters.status === null ? 'page' : undefined}
          className={chipClass(filters.status === null)}
        >
          All
          <span className="font-display text-[14px] font-extrabold tabular-nums">{total}</span>
        </Link>
        {STATUS_FILTERS.map((status) => (
          <Link
            key={status}
            href={membersHref(filters, { status })}
            aria-current={filters.status === status ? 'page' : undefined}
            className={chipClass(filters.status === status)}
          >
            {STATUS_LABELS[status]}
            <span className="font-display text-[14px] font-extrabold tabular-nums">
              {statusCounts[status] ?? 0}
            </span>
          </Link>
        ))}
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14px] font-semibold text-ink-muted" aria-live="polite">
          Showing {shown} of {total} members
        </p>
        <div className="flex gap-2">
          <Link
            href={membersHref(filters, {
              archived: filters.archived ? null : '1',
              status: null,
              page: null,
            })}
            className={PILL_BUTTON}
          >
            {filters.archived ? 'Back to members' : 'Archived members'}
          </Link>
          <a href={exportHref(filters)} className={PILL_BUTTON}>
            Export
          </a>
          {filters.view === 'list' && <ColumnVisibility columns={TABLE_COLUMNS} />}
        </div>
      </div>
    </div>
  );
}

function DateField({
  id,
  name,
  label,
  value,
}: {
  id: string;
  name: string;
  label: string;
  value: string | null;
}) {
  return (
    <Field id={id} label={label}>
      <DatePickerField id={id} name={name} defaultValue={value ?? ''} />
    </Field>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-ink-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

/** Previous / Next with the page number. Plain links, so it keeps all filters. */
export function Pagination({
  filters,
  page,
  pageCount,
}: {
  filters: MemberFilters;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-2">
      {page > 1 ? (
        <Link href={membersHref(filters, { page: page - 1 })} rel="prev" className={PILL_BUTTON}>
          Previous
        </Link>
      ) : (
        <span aria-disabled className={cn(PILL_BUTTON, 'pointer-events-none opacity-50')}>
          Previous
        </span>
      )}
      <span className="text-[14px] font-semibold text-ink-muted tabular-nums">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={membersHref(filters, { page: page + 1 })} rel="next" className={PILL_BUTTON}>
          Next
        </Link>
      ) : (
        <span aria-disabled className={cn(PILL_BUTTON, 'pointer-events-none opacity-50')}>
          Next
        </span>
      )}
    </nav>
  );
}
