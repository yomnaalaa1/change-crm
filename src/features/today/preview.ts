import type { LeadOverview } from '@/features/leads/schema';
import type { MemberOverview } from '@/features/members/schema';
import { endingThisWeekMembers, newLeads, recoverMembers } from '@/features/today/stats';
import { daysBetween, formatDateLong } from '@/lib/dates';
import { formatEGP } from '@/lib/money';

/** One person shown in a Today lane or in the phone call list. */
export interface PreviewRow {
  id: string;
  href: string;
  name: string;
  phone: string | null;
  phoneValid: boolean;
  /** Small second line, for example "Meta ad, Ladies". */
  detail: string;
  /** Right-side pill, used for days left on "Ending this week". */
  badge?: string;
}

type LeadPreviewInput = Pick<
  LeadOverview,
  | 'id'
  | 'name'
  | 'phone'
  | 'phone_valid'
  | 'status'
  | 'source'
  | 'program'
  | 'package_name'
  | 'next_follow_up'
>;

type MemberPreviewInput = Pick<
  MemberOverview,
  'id' | 'name' | 'phone' | 'phone_valid' | 'package_name' | 'end_date'
>;

function limitRows<T>(rows: T[], limit: number | undefined): T[] {
  return limit === undefined ? rows : rows.slice(0, limit);
}

function joinDetail(first: string, second: string | null): string {
  return second === null || second === '' ? first : `${first}, ${second}`;
}

function programOrPackage(lead: LeadPreviewInput): string | null {
  return lead.program ?? lead.package_name;
}

/** Brand-new leads: source and program/package, keeping the newest-first order. */
export function newLeadRows(leads: readonly LeadPreviewInput[], limit?: number): PreviewRow[] {
  return limitRows(
    newLeads(leads).map((lead) => ({
      id: lead.id,
      href: `/leads/${lead.id}`,
      name: lead.name,
      phone: lead.phone,
      phoneValid: lead.phone_valid,
      detail: joinDetail(lead.source, programOrPackage(lead)),
    })),
    limit,
  );
}

const STATUS_DETAIL: Partial<Record<LeadPreviewInput['status'], string>> = {
  'Trial booked': 'Trial booked',
  Came: 'Came',
  'No answer': 'No answer',
};

function callPrimary(lead: LeadPreviewInput, today: string | undefined): string {
  if (lead.next_follow_up === null || today === undefined) return 'Follow-up';
  if (lead.next_follow_up < today) return 'Follow-up overdue';
  if (lead.next_follow_up === today) return 'Follow-up due today';
  return `Follow-up ${formatDateLong(lead.next_follow_up)}`;
}

/** Leads due for a call (already filtered and sorted, oldest first). */
export function callRows(
  calls: readonly LeadPreviewInput[],
  today?: string,
  limit?: number,
): PreviewRow[] {
  return limitRows(
    calls.map((lead) => ({
      id: lead.id,
      href: `/leads/${lead.id}`,
      name: lead.name,
      phone: lead.phone,
      phoneValid: lead.phone_valid,
      detail: joinDetail(
        STATUS_DETAIL[lead.status] ?? callPrimary(lead, today),
        programOrPackage(lead),
      ),
    })),
    limit,
  );
}

/** Memberships ending in the next 7 days, with the price to renew and days left. */
export function endingRows(
  members: readonly MemberPreviewInput[],
  today: string,
  priceByName: ReadonlyMap<string, number>,
  limit?: number,
): PreviewRow[] {
  return limitRows(
    endingThisWeekMembers(members, today).map((member) => {
      const price = member.package_name === null ? undefined : priceByName.get(member.package_name);
      const days = daysBetween(today, member.end_date);
      const detail =
        price !== undefined
          ? `Renews at ${formatEGP(price)} EGP`
          : member.package_name !== null
            ? `${member.package_name} ending`
            : 'Membership ending';
      return {
        id: member.id,
        href: `/members/${member.id}`,
        name: member.name,
        phone: member.phone,
        phoneValid: member.phone_valid,
        detail,
        badge: days === 0 ? 'Today' : `${String(days)} ${days === 1 ? 'day' : 'days'}`,
      };
    }),
    limit,
  );
}

/** Inactive members (ended more than a week ago), most recently ended first. */
export function recoverRows(
  members: readonly MemberPreviewInput[],
  today: string,
  priceByName: ReadonlyMap<string, number>,
  limit?: number,
): PreviewRow[] {
  return limitRows(
    recoverMembers(members, today).map((member) => {
      const price = member.package_name === null ? undefined : priceByName.get(member.package_name);
      const days = daysBetween(member.end_date, today);
      const ended = `Ended ${String(days)} ${days === 1 ? 'day' : 'days'} ago`;
      return {
        id: member.id,
        href: `/members/${member.id}`,
        name: member.name,
        phone: member.phone,
        phoneValid: member.phone_valid,
        detail: price === undefined ? ended : `${ended}, ${formatEGP(price)} EGP`,
      };
    }),
    limit,
  );
}
