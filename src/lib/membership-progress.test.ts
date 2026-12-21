import { describe, expect, it } from 'vitest';

import { membershipProgress } from './membership-progress';

const TODAY = '2026-12-21';

describe('membershipProgress', () => {
  it('fills the share of the period still to run', () => {
    const result = membershipProgress('2026-11-06', '2027-02-04', TODAY);
    expect(result).toEqual({ percent: 50, tone: 'brand', label: '45 days left' });
  });

  it('turns orange when the membership is expiring soon', () => {
    const result = membershipProgress('2026-11-25', '2026-12-24', TODAY);
    expect(result.tone).toBe('warning');
    expect(result.label).toBe('3 days left');
    expect(result.percent).toBe(10);
  });

  it('says "Ends today" on the last day and uses the singular for one day', () => {
    expect(membershipProgress('2026-11-22', '2026-12-21', TODAY).label).toBe('Ends today');
    expect(membershipProgress('2026-11-22', '2026-12-22', TODAY).label).toBe('1 day left');
  });

  it('shows a full red bar for a membership that ended this week', () => {
    expect(membershipProgress('2026-11-19', '2026-12-19', TODAY)).toEqual({
      percent: 100,
      tone: 'danger',
      label: 'Ended 2 days ago',
    });
  });

  it('shows no bar once the member is inactive', () => {
    expect(membershipProgress('2023-01-24', '2023-02-24', TODAY)).toEqual({
      percent: null,
      tone: 'brand',
      label: 'Ended 24 Feb 2023',
    });
  });

  it('shows no bar when there is no membership', () => {
    expect(membershipProgress(null, null, TODAY)).toEqual({
      percent: null,
      tone: 'brand',
      label: 'Not started yet',
    });
  });

  it('never leaves the 0 to 100 range, even without a start date', () => {
    expect(membershipProgress(null, '2027-01-20', TODAY).percent).toBe(100);
    expect(membershipProgress('2026-12-30', '2027-01-20', TODAY).percent).toBe(100);
  });
});
