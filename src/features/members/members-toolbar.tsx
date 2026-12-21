import { LayoutGrid, List, Columns3 } from 'lucide-react';
import Link from 'next/link';

import { buttonClassName } from '@/components/ui/button';
import { chipClassName } from '@/components/ui/chip';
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

/** The same filters as the page, so the file holds what Yomna sees (all pages). */
function exportHref(filters: MemberFilters): string {
  return membersHref({ ...filters, view: 'list' }, { view: null, page: null, size: null }).replace(
    '/members',
    '/members/export',
  );
}

const VIEW_OPTIONS: readonly { view: MemberView; label: string; Icon: typeof List }[] = [
  { view: 'list', label: 'List', Icon: List },
  { view: 'cards', label: 'Cards', Icon: LayoutGrid },
  { view: 'board', label: 'Board', Icon: Columns3 },
];

const SELECT =
  'min-h-11 w-full rounded-button border border-line bg-surface px-3 text-sm font-semibold text-ink';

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
      <div className="flex flex-wrap items-center gap-2">
        <form action="/members" method="get" role="search" className="flex min-w-60 flex-1 gap-2">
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
          <label htmlFor="member-search" className="sr-only">
            Search by name, phone or ID
          </label>
          <input
            id="member-search"
            name="q"
            defaultValue={filters.q}
            placeholder="Search name, phone or ID"
            className="min-h-11 min-w-0 flex-1 rounded-button border border-line bg-surface px-3 text-base font-medium text-ink"
          />
          <button type="submit" className={buttonClassName('secondary')}>
            Search
          </button>
        </form>

        <nav
          aria-label="Choose view"
          className="flex gap-1 rounded-button border border-line bg-surface p-1"
        >
          {VIEW_OPTIONS.map(({ view, label, Icon }) => (
            <Link
              key={view}
              href={membersHref(filters, { view })}
              aria-current={filters.view === view ? 'page' : undefined}
              aria-label={`${label} view`}
              className={chipClassName(filters.view === view, 'rounded-button px-3')}
            >
              <Icon aria-hidden size={18} strokeWidth={2} />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          ))}
        </nav>
      </div>

      <nav aria-label="Filter members by status" className="flex gap-2 overflow-x-auto pb-1">
        <Link
          href={membersHref(filters, { status: null })}
          aria-current={filters.status === null ? 'page' : undefined}
          className={chipClassName(filters.status === null, 'shrink-0')}
        >
          All
          <span className="text-xs font-bold tabular-nums opacity-90">{total}</span>
        </Link>
        {STATUS_FILTERS.map((status) => (
          <Link
            key={status}
            href={membersHref(filters, { status })}
            aria-current={filters.status === status ? 'page' : undefined}
            className={chipClassName(filters.status === status, 'shrink-0')}
          >
            {STATUS_LABELS[status]}
            <span className="text-xs font-bold tabular-nums opacity-90">
              {statusCounts[status] ?? 0}
            </span>
          </Link>
        ))}
      </nav>

      <form
        action="/members"
        method="get"
        aria-label="More filters"
        className="grid grid-cols-2 items-end gap-2 sm:grid-cols-3 lg:grid-cols-7"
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
          <select id="f-package" name="package" defaultValue={filters.pkg ?? ''} className={SELECT}>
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
        <DateField id="f-startto" name="startto" label="Started until" value={filters.startTo} />
        <DateField id="f-endfrom" name="endfrom" label="Ends from" value={filters.endFrom} />
        <DateField id="f-endto" name="endto" label="Ends until" value={filters.endTo} />
        <button type="submit" className={buttonClassName('primary')}>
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
            className={buttonClassName('secondary')}
          >
            Clear filters
          </Link>
        )}
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-ink-muted" aria-live="polite">
          Showing {shown} of {total} members
        </p>
        <div className="flex gap-2">
          <Link
            href={membersHref(filters, {
              archived: filters.archived ? null : '1',
              status: null,
              page: null,
            })}
            className={buttonClassName('ghost')}
          >
            {filters.archived ? 'Back to members' : 'Archived members'}
          </Link>
          <a href={exportHref(filters)} className={buttonClassName('secondary')}>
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
        <Link
          href={membersHref(filters, { page: page - 1 })}
          rel="prev"
          className={buttonClassName('secondary')}
        >
          Previous
        </Link>
      ) : (
        <span
          aria-disabled
          className={buttonClassName('secondary', 'pointer-events-none opacity-50')}
        >
          Previous
        </span>
      )}
      <span className="text-sm font-semibold text-ink tabular-nums">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link
          href={membersHref(filters, { page: page + 1 })}
          rel="next"
          className={buttonClassName('secondary')}
        >
          Next
        </Link>
      ) : (
        <span
          aria-disabled
          className={buttonClassName('secondary', 'pointer-events-none opacity-50')}
        >
          Next
        </span>
      )}
    </nav>
  );
}
