import { describe, expect, it } from 'vitest';

import {
  expectedEgp,
  groupRenewals,
  parseRenewalTab,
  renewalTabOf,
  splitEndingSoon,
} from '@/features/renewals/groups';

const today = '2026-12-20';

describe('renewals', () => {
  it('puts members in the right list', () => {
    expect(renewalTabOf('2027-03-01', today)).toBeNull();
    expect(renewalTabOf(null, today)).toBeNull();
    expect(renewalTabOf('2026-12-25', today)).toBe('soon');
    expect(renewalTabOf('2026-12-18', today)).toBe('expired');
    expect(renewalTabOf('2026-12-10', today)).toBe('recover');
  });

  it('sorts: soonest first, recent expiries first', () => {
    const groups = groupRenewals(
      [
        { id: 'a', end_date: '2027-01-10' },
        { id: 'b', end_date: '2026-12-22' },
        { id: 'c', end_date: '2026-12-15' },
        { id: 'd', end_date: '2026-12-19' },
        { id: 'e', end_date: '2026-06-01' },
        { id: 'f', end_date: '2026-11-01' },
        { id: 'g', end_date: null },
      ],
      today,
    );
    expect(groups.soon.map((m) => m.id)).toEqual(['b', 'a']);
    expect(groups.expired.map((m) => m.id)).toEqual(['d', 'c']);
    expect(groups.recover.map((m) => m.id)).toEqual(['f', 'e']);
  });

  it('reads the tab from the address', () => {
    expect(parseRenewalTab('recover')).toBe('recover');
    expect(parseRenewalTab(['expired'])).toBe('expired');
    expect(parseRenewalTab('nonsense')).toBe('soon');
    expect(parseRenewalTab(undefined)).toBe('soon');
  });
});

describe('splitEndingSoon and expectedEgp', () => {
  const members = [
    { id: 'a', end_date: '2026-12-22', package_name: '1 month' },
    { id: 'b', end_date: '2026-12-27', package_name: '3 months' },
    { id: 'c', end_date: '2027-01-05', package_name: '1 month' },
    { id: 'd', end_date: '2027-01-10', package_name: 'Old package' },
  ];

  it('puts 7 days or less in this week', () => {
    const split = splitEndingSoon(members, today);
    expect(split.thisWeek.map((m) => m.id)).toEqual(['a', 'b']);
    expect(split.later.map((m) => m.id)).toEqual(['c', 'd']);
  });

  it('adds package prices and counts an unknown package as 0', () => {
    const prices = new Map([
      ['1 month', 1500],
      ['3 months', 4000],
    ]);
    expect(expectedEgp(members, prices)).toBe(7000);
    expect(expectedEgp([], prices)).toBe(0);
  });
});
