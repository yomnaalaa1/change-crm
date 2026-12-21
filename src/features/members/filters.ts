import { matchesSearch } from '@/features/leads/filters';
import { PROGRAMS } from '@/features/leads/schema';
import type { MemberOverview } from '@/features/members/schema';
import { daysBetween, isValidDateString } from '@/lib/dates';
import { memberStatus, type MemberStatus } from '@/lib/member-status';

export const PAGE_SIZES = [25, 50, 100, 500, 1000, 2000, 5000, 'all'] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const PAGE_SIZE: PageSize = 25;

export const VIEWS = ['list', 'cards', 'board'] as const;
export type MemberView = (typeof VIEWS)[number];

export const STATUS_FILTERS = ['active', 'expiring_soon', 'expired', 'inactive', 'none'] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export const STATUS_LABELS: Record<StatusFilter, string> = {
  active: 'Active',
  expiring_soon: 'Expiring soon',
  expired: 'Expired',
  inactive: 'Inactive',
  none: 'No membership',
};

export const ENDS_WITHIN = [7, 15, 30] as const;
/** "Expired in the last N days" presets. */
export const EXPIRED_WITHIN = [7, 30, 90, 180, 365] as const;
export const SORTS = ['name', 'end', 'start', 'id', 'newest'] as const;
export type MemberSort = (typeof SORTS)[number];

export const DIRECTIONS = ['asc', 'desc'] as const;
export type SortDirection = (typeof DIRECTIONS)[number];

/** The natural direction of each sort, used when none is chosen. */
export const DEFAULT_DIRECTION: Record<MemberSort, SortDirection> = {
  name: 'asc',
  end: 'asc',
  start: 'desc',
  id: 'asc',
  newest: 'desc',
};

export const SORT_LABELS: Record<MemberSort, string> = {
  name: 'Name',
  end: 'End date',
  start: 'Start date',
  id: 'Member ID',
  newest: 'Date added',
};

/** cf / x IDs made by this CRM, or the old Gold's numbers. */
export const ID_TYPES = ['crm', 'golds'] as const;
export type IdType = (typeof ID_TYPES)[number];

export const PROBLEMS = ['bad-phone', 'no-id'] as const;
export type MemberProblem = (typeof PROBLEMS)[number];

export interface MemberFilters {
  q: string;
  view: MemberView;
  status: StatusFilter | null;
  program: (typeof PROGRAMS)[number] | null;
  pkg: string | null;
  endsWithin: (typeof ENDS_WITHIN)[number] | null;
  problem: MemberProblem | null;
  sort: MemberSort;
  /** null = the natural direction of the sort. */
  dir: SortDirection | null;
  idType: IdType | null;
  expiredWithin: (typeof EXPIRED_WITHIN)[number] | null;
  startFrom: string | null;
  startTo: string | null;
  endFrom: string | null;
  endTo: string | null;
  page: number;
  /** Rows per page (list and cards). */
  size: PageSize;
  /** Show deleted (archived) members instead. */
  archived: boolean;
  /** Board only: show the Inactive column. */
  showInactive: boolean;
}

type Param = string | string[] | undefined;
export type MemberParams = Record<string, Param>;

function first(value: Param): string {
  return ((Array.isArray(value) ? value[0] : value) ?? '').trim();
}

function dateOrNull(value: string): string | null {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && isValidDateString(value) ? value : null;
}

function pick<T extends string>(list: readonly T[], value: string): T | null {
  return list.find((item) => item === value) ?? null;
}

/** Reads the address. Anything unknown is ignored (the default is used). */
export function parseMemberFilters(params: MemberParams): MemberFilters {
  const days = Number(first(params.ends));
  return {
    q: first(params.q).slice(0, 80),
    view: pick(VIEWS, first(params.view)) ?? 'list',
    status: pick(STATUS_FILTERS, first(params.status)),
    program: pick(PROGRAMS, first(params.program)),
    pkg: first(params.package).slice(0, 60) || null,
    endsWithin: ENDS_WITHIN.find((item) => item === days) ?? null,
    // The old link ?filter=bad-phone keeps working.
    problem: pick(PROBLEMS, first(params.problem) || first(params.filter)),
    sort: pick(SORTS, first(params.sort)) ?? 'name',
    dir: pick(DIRECTIONS, first(params.dir)),
    idType: pick(ID_TYPES, first(params.idtype)),
    expiredWithin: EXPIRED_WITHIN.find((item) => item === Number(first(params.expired))) ?? null,
    startFrom: dateOrNull(first(params.startfrom)),
    startTo: dateOrNull(first(params.startto)),
    endFrom: dateOrNull(first(params.endfrom)),
    endTo: dateOrNull(first(params.endto)),
    size: PAGE_SIZES.find((item) => String(item) === first(params.size)) ?? PAGE_SIZE,
    archived: first(params.archived) === '1',
    showInactive: first(params.inactive) === '1',
    page: Math.min(Math.max(Math.trunc(Number(first(params.page))) || 1, 1), 10_000),
  };
}

/** The member's status, or "none" when there is no membership. "Renewed" is not stored here. */
export function statusOf(member: Pick<MemberOverview, 'end_date'>, today: string): StatusFilter {
  if (member.end_date === null) return 'none';
  return memberStatus(member.end_date, today) as Exclude<MemberStatus, 'renewed'>;
}

export function matchesFilters(
  member: MemberOverview,
  filters: MemberFilters,
  today: string,
): boolean {
  if (filters.status !== null && statusOf(member, today) !== filters.status) return false;
  if (filters.program !== null && member.program !== filters.program) return false;
  if (filters.pkg !== null && member.package_name !== filters.pkg) return false;
  if (filters.endsWithin !== null) {
    if (member.end_date === null) return false;
    const left = daysBetween(today, member.end_date);
    if (left < 0 || left > filters.endsWithin) return false;
  }
  if (filters.expiredWithin !== null) {
    if (member.end_date === null) return false;
    const passed = -daysBetween(today, member.end_date);
    if (passed < 1 || passed > filters.expiredWithin) return false;
  }
  if (filters.idType !== null && member.member_id !== null) {
    const isGolds = /^\d+$/.test(member.member_id);
    if (isGolds !== (filters.idType === 'golds')) return false;
  }
  if (filters.idType !== null && member.member_id === null) return false;
  if (!inRange(member.start_date, filters.startFrom, filters.startTo)) return false;
  if (!inRange(member.end_date, filters.endFrom, filters.endTo)) return false;
  if (filters.problem === 'bad-phone' && member.phone_valid) return false;
  if (filters.problem === 'no-id' && member.member_id !== null) return false;
  return true;
}

/** With no range, anything passes. With a range, a missing date fails. */
function inRange(date: string | null, from: string | null, to: string | null): boolean {
  if (from === null && to === null) return true;
  if (date === null) return false;
  return (from === null || date >= from) && (to === null || date <= to);
}

/** Every filter, the search box and the sort. The page and the export use the same rules. */
export function applyMemberFilters(
  members: readonly MemberOverview[],
  filters: MemberFilters,
  today: string,
): MemberOverview[] {
  const q = filters.q.toLowerCase();
  const found = members
    .filter((member) => matchesFilters(member, filters, today))
    .filter(
      (member) => matchesSearch(member, filters.q) || (member.member_id ?? '').toLowerCase() === q,
    );
  return sortMembers(found, filters.sort, filters.dir ?? undefined);
}

export function sortMembers(
  members: readonly MemberOverview[],
  sort: MemberSort,
  dir: SortDirection = DEFAULT_DIRECTION[sort],
): MemberOverview[] {
  const sign = dir === 'asc' ? 1 : -1;
  const byName = (a: MemberOverview, b: MemberOverview): number =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  /** Empty values always go last, whatever the direction. */
  const text = (x: string | null, y: string | null, compare: (p: string, q: string) => number) => {
    if (x === y) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    return sign * compare(x, y);
  };
  const plain = (p: string, q: string): number => p.localeCompare(q);
  const natural = (p: string, q: string): number =>
    p.localeCompare(q, undefined, { numeric: true, sensitivity: 'base' });
  return [...members].sort((a, b) => {
    let result = 0;
    if (sort === 'name') result = sign * byName(a, b);
    else if (sort === 'end') result = text(a.end_date, b.end_date, plain);
    else if (sort === 'start') result = text(a.start_date, b.start_date, plain);
    else if (sort === 'id') result = text(a.member_id, b.member_id, natural);
    else result = sign * plain(a.created_at, b.created_at);
    return result !== 0 ? result : byName(a, b);
  });
}

/** Builds an address that keeps the other filters and changes some. null removes one. */
export function membersHref(
  filters: MemberFilters,
  change: Partial<Record<keyof MemberFilters, string | number | null>>,
): string {
  const current: Record<string, string | null> = {
    q: filters.q || null,
    view: filters.view === 'list' ? null : filters.view,
    status: filters.status,
    program: filters.program,
    package: filters.pkg,
    ends: filters.endsWithin === null ? null : String(filters.endsWithin),
    problem: filters.problem,
    sort: filters.sort === 'name' ? null : filters.sort,
    dir: filters.dir,
    idtype: filters.idType,
    expired: filters.expiredWithin === null ? null : String(filters.expiredWithin),
    startfrom: filters.startFrom,
    startto: filters.startTo,
    endfrom: filters.endFrom,
    endto: filters.endTo,
    size: filters.size === PAGE_SIZE ? null : String(filters.size),
    archived: filters.archived ? '1' : null,
    inactive: filters.showInactive ? '1' : null,
    // Any other change goes back to page 1.
    page: null,
  };
  const keyOf: Record<string, string> = {
    pkg: 'package',
    endsWithin: 'ends',
    showInactive: 'inactive',
    idType: 'idtype',
    expiredWithin: 'expired',
    startFrom: 'startfrom',
    startTo: 'startto',
    endFrom: 'endfrom',
    endTo: 'endto',
  };
  for (const [key, value] of Object.entries(change)) {
    current[keyOf[key] ?? key] = value === null || value === '' ? null : String(value);
  }
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(current)) {
    if (value !== null) query.set(key, value);
  }
  const text = query.toString();
  return text === '' ? '/members' : `/members?${text}`;
}

export function hasActiveFilters(filters: MemberFilters): boolean {
  return (
    filters.q !== '' ||
    filters.status !== null ||
    filters.program !== null ||
    filters.pkg !== null ||
    filters.endsWithin !== null ||
    filters.problem !== null ||
    filters.idType !== null ||
    filters.expiredWithin !== null ||
    filters.startFrom !== null ||
    filters.startTo !== null ||
    filters.endFrom !== null ||
    filters.endTo !== null
  );
}

export interface PageResult<T> {
  items: T[];
  page: number;
  pageCount: number;
  from: number;
  to: number;
}

/** Cuts a list into pages. A page past the end shows the last page. */
export function paginate<T>(
  list: readonly T[],
  page: number,
  size: number | 'all' = PAGE_SIZE,
): PageResult<T> {
  const per = size === 'all' ? Math.max(list.length, 1) : size;
  const pageCount = Math.max(1, Math.ceil(list.length / per));
  const current = Math.min(Math.max(page, 1), pageCount);
  const start = (current - 1) * per;
  const items = list.slice(start, start + per);
  return {
    items,
    page: current,
    pageCount,
    from: items.length === 0 ? 0 : start + 1,
    to: start + items.length,
  };
}
