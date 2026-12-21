import { daysBetween } from '@/lib/dates';
import { needsFollowUp, type LeadStatus } from '@/lib/lead-statuses';
import { memberStatus } from '@/lib/member-status';

export interface DueLead {
  status: LeadStatus;
  next_follow_up: string | null;
}

/** Leads to call today: still open, and the next call date is today or already passed. */
export function callsDue<T extends DueLead>(leads: readonly T[], today: string): T[] {
  return leads
    .filter(
      (lead) =>
        needsFollowUp(lead.status) && lead.next_follow_up !== null && lead.next_follow_up <= today,
    )
    .sort((a, b) => (a.next_follow_up ?? '').localeCompare(b.next_follow_up ?? ''));
}

/** Brand-new leads nobody has called yet. */
export function newLeadCount(leads: readonly { status: LeadStatus }[]): number {
  return leads.filter((lead) => lead.status === 'New').length;
}

/** New leads for a preview list, keeping the order they came in (newest first). */
export function newLeads<T extends { status: LeadStatus }>(
  leads: readonly T[],
  limit?: number,
): T[] {
  const fresh = leads.filter((lead) => lead.status === 'New');
  return limit === undefined ? fresh : fresh.slice(0, limit);
}

export const ENDING_THIS_WEEK_DAYS = 7;

export interface MembershipEnd {
  end_date: string | null;
}

function hasEndDate<T extends MembershipEnd>(member: T): member is T & { end_date: string } {
  return member.end_date !== null;
}

/** Memberships ending in the next 7 days (today included), soonest first. */
export function endingThisWeekMembers<T extends MembershipEnd>(
  members: readonly T[],
  today: string,
): (T & { end_date: string })[] {
  return members
    .filter(hasEndDate)
    .filter((member) => {
      const status = memberStatus(member.end_date, today);
      const days = daysBetween(today, member.end_date);
      return status === 'expiring_soon' && days <= ENDING_THIS_WEEK_DAYS;
    })
    .sort((a, b) => a.end_date.localeCompare(b.end_date));
}

/** Inactive members (ended more than a week ago), most recently ended first. */
export function recoverMembers<T extends MembershipEnd>(
  members: readonly T[],
  today: string,
): (T & { end_date: string })[] {
  return members
    .filter(hasEndDate)
    .filter((member) => memberStatus(member.end_date, today) === 'inactive')
    .sort((a, b) => b.end_date.localeCompare(a.end_date));
}

export function renewalCounts(
  members: readonly MembershipEnd[],
  today: string,
): { endingThisWeek: number; recover: number } {
  let endingThisWeek = 0;
  let recover = 0;
  for (const member of members) {
    if (member.end_date === null) continue;
    const status = memberStatus(member.end_date, today);
    const days = daysBetween(today, member.end_date);
    if (status === 'expiring_soon' && days <= ENDING_THIS_WEEK_DAYS) endingThisWeek += 1;
    if (status === 'inactive') recover += 1;
  }
  return { endingThisWeek, recover };
}
