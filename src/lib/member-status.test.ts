import { describe, expect, it } from 'vitest';

import { memberStatus } from '@/lib/member-status';

const today = '2026-12-20';

describe('memberStatus', () => {
  it.each([
    ['2027-02-01', 'active'],
    ['2027-01-20', 'active'], // 31 days left is active
    ['2027-01-19', 'expiring_soon'], // 30 days left is the last expiring day
    ['2026-12-20', 'expiring_soon'], // ends today
    ['2026-12-19', 'expired'],
    ['2026-12-14', 'expired'], // 6 days ago
    ['2026-12-13', 'inactive'], // 7 days ago
    ['2026-01-01', 'inactive'],
  ] as const)('end %s is %s', (end, expected) => {
    expect(memberStatus(end, today)).toBe(expected);
  });

  it('is renewed when a newer membership exists', () => {
    expect(memberStatus('2026-01-01', today, true)).toBe('renewed');
  });
});
