import { cairoDateString, daysBetween } from '@/lib/dates';

/** `2026-12-20` -> `2026-12`. */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** `2026-12` -> `2026-12-01` (how a target month is stored). */
export function monthStart(month: string): string {
  return `${month}-01`;
}

/** First day of the next month, as YYYY-MM-DD. */
export function nextMonthStart(month: string): string {
  const [yearText, monthText] = month.split('-');
  const year = Number(yearText);
  const number = Number(monthText);
  return number === 12
    ? `${String(year + 1)}-01-01`
    : `${String(year)}-${String(number + 1).padStart(2, '0')}-01`;
}

export interface PaymentLike {
  amount_egp: number;
  /** ISO timestamp (UTC). */
  paid_at: string;
}

/** Sum of the payments that fall in a Cairo calendar month. A payment at 1 am Cairo on the 1st counts for that month. */
export function sumPaymentsInMonth(payments: readonly PaymentLike[], month: string): number {
  return payments
    .filter((payment) => monthOf(cairoDateString(new Date(payment.paid_at))) === month)
    .reduce((total, payment) => total + payment.amount_egp, 0);
}

/** Leads that count as expected money (docs/DOMAIN.md). */
export const EXPECTED_LEAD_STATUSES = [
  'Interested',
  'Invited',
  'Trial booked',
  'Came',
  'Thinking',
] as const;

export function sumExpectedFromLeads(
  leads: readonly { status: string; expected_egp: number }[],
): number {
  return leads
    .filter((lead) => (EXPECTED_LEAD_STATUSES as readonly string[]).includes(lead.status))
    .reduce((total, lead) => total + lead.expected_egp, 0);
}

/** Memberships that end in this month and are not renewed: money we still expect. */
export function isRenewalDueInMonth(endDate: string, month: string, today: string): boolean {
  return monthOf(endDate) === month && daysBetween(today, endDate) >= -6;
}
