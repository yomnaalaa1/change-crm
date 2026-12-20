import { daysBetween } from '@/lib/dates';
import { memberStatus } from '@/lib/member-status';

export type RenewalTab = 'soon' | 'expired' | 'recover';

export interface RenewalMember {
  id: string;
  end_date: string | null;
}

export function parseRenewalTab(value: string | string[] | undefined): RenewalTab {
  const text = Array.isArray(value) ? value[0] : value;
  return text === 'expired' || text === 'recover' ? text : 'soon';
}

/** Which renewals tab a member belongs to, or null (active, or no membership). */
export function renewalTabOf(endDate: string | null, today: string): RenewalTab | null {
  if (endDate === null) return null;
  const status = memberStatus(endDate, today);
  if (status === 'expiring_soon') return 'soon';
  if (status === 'expired') return 'expired';
  if (status === 'inactive') return 'recover';
  return null;
}

/** Splits members into the three lists. "Soon" ends first soonest; the others most recent first. */
export function groupRenewals<T extends RenewalMember>(
  members: readonly T[],
  today: string,
): Record<RenewalTab, T[]> {
  const groups: Record<RenewalTab, T[]> = { soon: [], expired: [], recover: [] };
  for (const member of members) {
    const tab = renewalTabOf(member.end_date, today);
    if (tab !== null) groups[tab].push(member);
  }
  const days = (member: T) => daysBetween(today, member.end_date ?? today);
  groups.soon.sort((a, b) => days(a) - days(b));
  groups.expired.sort((a, b) => days(b) - days(a));
  groups.recover.sort((a, b) => days(b) - days(a));
  return groups;
}
