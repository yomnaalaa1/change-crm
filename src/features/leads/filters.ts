import { LEAD_STATUSES, isClosedStatus, type LeadStatus } from '@/lib/lead-statuses';

/** "open" = every lead still being worked. "closed" = Not interested and Far. */
export type LeadFilter = 'open' | 'closed' | LeadStatus;

export interface LeadFilters {
  status: LeadFilter;
  q: string;
}

type Param = string | string[] | undefined;

function first(value: Param): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

/** Reads the ?status= and ?q= parts of the address. Anything unknown means the default. */
export function parseLeadFilters(params: { status?: Param; q?: Param }): LeadFilters {
  const rawStatus = first(params.status);
  const status: LeadFilter =
    rawStatus === 'closed'
      ? 'closed'
      : (LEAD_STATUSES.find((item) => item === rawStatus && !isClosedStatus(item)) ?? 'open');
  return { status, q: first(params.q).trim().slice(0, 80) };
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

/** The address for a chip, keeping the search text. */
export function leadsHref(filter: LeadFilter, q: string): string {
  const params = new URLSearchParams();
  if (filter !== 'open') params.set('status', filter);
  if (q !== '') params.set('q', q);
  const text = params.toString();
  return text === '' ? '/leads' : `/leads?${text}`;
}
