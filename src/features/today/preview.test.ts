import { describe, expect, it } from 'vitest';

import { callRows, endingRows, newLeadRows, recoverRows } from '@/features/today/preview';

const today = '2026-12-21';

function lead(overrides: Partial<Parameters<typeof newLeadRows>[0][number]> = {}) {
  return {
    id: 'lead-1',
    name: 'Reem S.',
    phone: '201015336450',
    phone_valid: true,
    status: 'New' as const,
    source: 'Meta ad' as const,
    program: 'Ladies' as const,
    package_name: null,
    next_follow_up: null,
    ...overrides,
  };
}

function member(overrides: Partial<Parameters<typeof endingRows>[0][number]> = {}) {
  return {
    id: 'member-1',
    name: 'Laila M.',
    phone: '201015336450',
    phone_valid: true,
    package_name: 'Gold',
    end_date: '2026-12-23',
    ...overrides,
  };
}

const prices = new Map([['Gold', 4000]]);

describe('newLeadRows', () => {
  it('lists new leads with source and program', () => {
    const rows = newLeadRows([lead(), lead({ id: 'lead-2', status: 'Paid' })]);
    expect(rows).toEqual([
      {
        id: 'lead-1',
        href: '/leads/lead-1',
        name: 'Reem S.',
        phone: '201015336450',
        phoneValid: true,
        detail: 'Meta ad, Ladies',
      },
    ]);
  });
});

describe('callRows', () => {
  it('describes when the call is due and which program', () => {
    const rows = callRows(
      [
        lead({ status: 'Interested', next_follow_up: '2026-12-21' }),
        lead({ id: 'lead-2', status: 'Interested', next_follow_up: '2026-12-18' }),
        lead({ id: 'lead-3', status: 'Trial booked', package_name: '3 months', program: null }),
      ],
      today,
    );
    expect(rows.map((row) => row.detail)).toEqual([
      'Follow-up due today, Ladies',
      'Follow-up overdue, Ladies',
      'Trial booked, 3 months',
    ]);
  });
});

describe('endingRows', () => {
  it('shows the renewal price and days left', () => {
    const rows = endingRows(
      [member(), member({ id: 'm2', end_date: '2026-12-21' })],
      today,
      prices,
    );
    expect(rows.map((row) => [row.id, row.detail, row.badge])).toEqual([
      ['m2', 'Renews at 4,000 EGP', 'Today'],
      ['member-1', 'Renews at 4,000 EGP', '2 days'],
    ]);
  });

  it('falls back to the package name when there is no price', () => {
    const rows = endingRows([member({ package_name: 'Unknown' })], today, prices);
    expect(rows[0]?.detail).toBe('Unknown ending');
  });
});

describe('recoverRows', () => {
  it('shows how long ago the membership ended and its price', () => {
    const rows = recoverRows(
      [member({ end_date: '2026-12-12' }), member({ id: 'm2', end_date: '2026-12-01' })],
      today,
      prices,
    );
    expect(rows.map((row) => [row.id, row.detail])).toEqual([
      ['member-1', 'Ended 9 days ago, 4,000 EGP'],
      ['m2', 'Ended 20 days ago, 4,000 EGP'],
    ]);
  });
});
