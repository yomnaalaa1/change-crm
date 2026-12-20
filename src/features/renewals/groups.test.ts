import { describe, expect, it } from 'vitest';

import { groupRenewals, parseRenewalTab, renewalTabOf } from '@/features/renewals/groups';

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
