import { describe, expect, it } from 'vitest';

import {
  isRenewalDueInMonth,
  monthOf,
  nextMonthStart,
  sumExpectedFromLeads,
  sumPaymentsInMonth,
} from '@/lib/month';

describe('months', () => {
  it('finds the month and the next month start', () => {
    expect(monthOf('2026-12-20')).toBe('2026-12');
    expect(nextMonthStart('2026-12')).toBe('2027-01-01');
    expect(nextMonthStart('2026-02')).toBe('2026-03-01');
  });

  it('counts payments by Cairo month, not UTC', () => {
    const payments = [
      { amount_egp: 1000, paid_at: '2026-11-30T22:30:00Z' }, // 00:30 on 1 Dec in Cairo
      { amount_egp: 500, paid_at: '2026-12-15T10:00:00Z' },
      { amount_egp: 700, paid_at: '2026-12-31T22:30:00Z' }, // 00:30 on 1 Jan in Cairo
    ];
    expect(sumPaymentsInMonth(payments, '2026-12')).toBe(1500);
    expect(sumPaymentsInMonth(payments, '2027-01')).toBe(700);
    expect(sumPaymentsInMonth([], '2026-12')).toBe(0);
  });

  it('expects money only from open leads', () => {
    expect(
      sumExpectedFromLeads([
        { status: 'Interested', expected_egp: 4000 },
        { status: 'Thinking', expected_egp: 7000 },
        { status: 'New', expected_egp: 999 },
        { status: 'Not interested', expected_egp: 500 },
        { status: 'Paid', expected_egp: 4000 },
      ]),
    ).toBe(11000);
  });

  it('counts renewals due this month, not ones lost long ago', () => {
    expect(isRenewalDueInMonth('2026-12-28', '2026-12', '2026-12-20')).toBe(true);
    expect(isRenewalDueInMonth('2026-12-18', '2026-12', '2026-12-20')).toBe(true);
    expect(isRenewalDueInMonth('2026-12-01', '2026-12', '2026-12-20')).toBe(false);
    expect(isRenewalDueInMonth('2027-01-02', '2026-12', '2026-12-20')).toBe(false);
  });
});
