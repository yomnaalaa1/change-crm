import {
  STORED_LEAD_SOURCES,
  PROGRAMS,
  type StoredLeadSource,
  type Program,
} from '@/features/leads/schema';
import { addDays } from '@/lib/dates';
import { LEAD_STATUSES, isClosedStatus, type LeadStatus } from '@/lib/lead-statuses';

/** "open" = every lead still being worked. "closed" = Not interested and Far. */
export type LeadFilter = 'open' | 'closed' | LeadStatus;

/** "auto" = cards on the phone, board on the laptop. */
export const LEAD_VIEWS = ['list', 'cards', 'board'] as const;
export type LeadView = (typeof LEAD_VIEWS)[number] | 'auto';

export const FOLLOW_UPS = ['overdue', 'today', 'week', 'none'] as const;
/** "overdue" = next call date has passed. "week" = today up to 7 days ahead. "none" = no date set. */
export type FollowUpFilter = (typeof FOLLOW_UPS)[number] | 'any';

export const LEAD_SORTS = ['newest', 'call', 'money', 'name'] as const;
export type LeadSort = (typeof LEAD_SORTS)[number];

export interface LeadFilters {
  status: LeadFilter;
  q: string;
  view: LeadView;
  program: Program | null;
  source: StoredLeadSource | null;
  followUp: FollowUpFilter;
  sort: LeadSort;
  page: number;
}

/** Leads per page in the list and card views. */
export const PAGE_SIZE = 25;

type Param = string | string[] | undefined;

export interface LeadParams {
  status?: Param;
  q?: Param;
  view?: Param;
  program?: Param;
  source?: Param;
  followUp?: Param;
  sort?: Param;
  page?: Param;
}

function first(value: Param): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

function pick<T extends string>(options: readonly T[], value: string): T | null {
  return options.find((item) => item === value) ?? null;
}

/** Reads the address (?status=, ?q=, ?view= …). Anything unknown means the default. */
export function parseLeadFilters(params: LeadParams): LeadFilters {
  const rawStatus = first(params.status);
  const status: LeadFilter =
    rawStatus === 'closed'
      ? 'closed'
      : (LEAD_STATUSES.find((item) => item === rawStatus && !isClosedStatus(item)) ?? 'open');
  return {
    status,
    q: first(params.q).trim().slice(0, 80),
    view: pick(LEAD_VIEWS, first(params.view)) ?? 'auto',
    program: pick(PROGRAMS, first(params.program)),
    source: pick(STORED_LEAD_SOURCES, first(params.source)),
    followUp: pick(FOLLOW_UPS, first(params.followUp)) ?? 'any',
    sort: pick(LEAD_SORTS, first(params.sort)) ?? 'newest',
    page: Math.min(Math.max(Math.trunc(Number(first(params.page))) || 1, 1), 10_000),
  };
}

export function matchesStatusFilter(status: LeadStatus, filter: LeadFilter): boolean {
  if (filter === 'open') return !isClosedStatus(status) && status !== 'Paid';
  if (filter === 'closed') return isClosedStatus(status);
  return status === filter;
}

/** Search by name, or by any part of the phone number. */
export function matchesSearch(
  lead: { name: string; phone: string | null },
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (q === '') return true;
  if (lead.name.toLowerCase().includes(q)) return true;
  const digits = q.replace(/\D/g, '');
  return digits.length >= 3 && (lead.phone ?? '').includes(digits);
}

/** Next-call filter. `today` is the Cairo date (YYYY-MM-DD). */
export function matchesFollowUp(
  lead: { next_follow_up: string | null },
  filter: FollowUpFilter,
  today: string,
): boolean {
  const date = lead.next_follow_up;
  switch (filter) {
    case 'any':
      return true;
    case 'none':
      return date === null;
    case 'overdue':
      return date !== null && date < today;
    case 'today':
      return date === today;
    case 'week':
      return date !== null && date >= today && date <= addDays(today, 7);
  }
}

interface Narrowable {
  name: string;
  phone: string | null;
  program: Program | null;
  source: StoredLeadSource;
  next_follow_up: string | null;
}

/** Everything except the status chip: search, program, source and next call. */
export function applyLeadFilters<T extends Narrowable>(
  leads: readonly T[],
  filters: Pick<LeadFilters, 'q' | 'program' | 'source' | 'followUp'>,
  today: string,
): T[] {
  return leads.filter(
    (lead) =>
      matchesSearch(lead, filters.q) &&
      (filters.program === null || lead.program === filters.program) &&
      (filters.source === null || lead.source === filters.source) &&
      matchesFollowUp(lead, filters.followUp, today),
  );
}

/** A sorted copy. "newest" keeps the order from the database (newest first). */
export function sortLeads<
  T extends { name: string; expected_egp: number; next_follow_up: string | null },
>(leads: readonly T[], sort: LeadSort): T[] {
  const copy = [...leads];
  switch (sort) {
    case 'newest':
      return copy;
    case 'name':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
    case 'money':
      return copy.sort((a, b) => b.expected_egp - a.expected_egp);
    case 'call':
      // Soonest call first. Leads with no date go last.
      return copy.sort((a, b) => {
        if (a.next_follow_up === b.next_follow_up) return 0;
        if (a.next_follow_up === null) return 1;
        if (b.next_follow_up === null) return -1;
        return a.next_follow_up < b.next_follow_up ? -1 : 1;
      });
  }
}

/** How many leads per status chip. */
export function countByFilter(
  leads: readonly { status: LeadStatus }[],
): Record<LeadFilter, number> {
  const counts = { open: 0, closed: 0 } as Record<string, number>;
  for (const status of LEAD_STATUSES) counts[status] = 0;
  for (const lead of leads) {
    counts[lead.status] = (counts[lead.status] ?? 0) + 1;
    if (matchesStatusFilter(lead.status, 'open')) counts.open = (counts.open ?? 0) + 1;
    if (isClosedStatus(lead.status)) counts.closed = (counts.closed ?? 0) + 1;
  }
  return counts as Record<LeadFilter, number>;
}

/** True when anything other than the defaults is chosen (shows "Clear filters"). */
export function hasActiveFilters(filters: LeadFilters): boolean {
  return (
    filters.q !== '' ||
    filters.program !== null ||
    filters.source !== null ||
    filters.followUp !== 'any' ||
    filters.sort !== 'newest'
  );
}

/** The address for the current choices, with some of them changed. Defaults are left out. */
export function leadsHref(filters: LeadFilters, change: Partial<LeadFilters> = {}): string {
  const next = { ...filters, ...change };
  const params = new URLSearchParams();
  if (next.status !== 'open') params.set('status', next.status);
  if (next.q !== '') params.set('q', next.q);
  if (next.view !== 'auto') params.set('view', next.view);
  if (next.program !== null) params.set('program', next.program);
  if (next.source !== null) params.set('source', next.source);
  if (next.followUp !== 'any') params.set('followUp', next.followUp);
  if (next.sort !== 'newest') params.set('sort', next.sort);
  // Any other change goes back to page 1; only a page change keeps the number.
  if (change.page !== undefined && next.page > 1) params.set('page', String(next.page));
  const text = params.toString();
  return text === '' ? '/leads' : `/leads?${text}`;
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
  size: number = PAGE_SIZE,
): PageResult<T> {
  const pageCount = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(Math.max(page, 1), pageCount);
  const start = (current - 1) * size;
  const items = list.slice(start, start + size);
  return {
    items,
    page: current,
    pageCount,
    from: items.length === 0 ? 0 : start + 1,
    to: start + items.length,
  };
}
