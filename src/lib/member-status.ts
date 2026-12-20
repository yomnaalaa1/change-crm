import { daysBetween } from '@/lib/dates';

/** Member status rules from docs/DOMAIN.md. The nightly job (Phase 9) uses the same function. */
export type MemberStatus = 'active' | 'expiring_soon' | 'expired' | 'inactive' | 'renewed';

export const EXPIRING_WITHIN_DAYS = 30;
export const INACTIVE_AFTER_DAYS = 7;
/** Days left at which a renewal reminder is due. */
export const REMINDER_DAYS = [30, 14, 7, 3] as const;

export function memberStatus(
  endDate: string,
  today: string,
  hasNewerMembership = false,
): MemberStatus {
  if (hasNewerMembership) return 'renewed';
  const daysLeft = daysBetween(today, endDate);
  if (daysLeft > EXPIRING_WITHIN_DAYS) return 'active';
  if (daysLeft >= 0) return 'expiring_soon';
  if (-daysLeft < INACTIVE_AFTER_DAYS) return 'expired';
  return 'inactive';
}
