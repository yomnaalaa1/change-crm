import { describe, expect, it } from 'vitest';

import {
  CALL_RESULTS,
  LEAD_STATUSES,
  countsAsExpected,
  isClosedStatus,
  isGoodResult,
  needsFollowUp,
  type LeadStatus,
} from './lead-statuses';

describe('lead statuses', () => {
  it('has the 10 statuses from DOMAIN.md', () => {
    expect(LEAD_STATUSES).toHaveLength(10);
  });

  it('call results leave out New and Paid', () => {
    const results: readonly string[] = CALL_RESULTS;
    expect(results).not.toContain('New');
    expect(results).not.toContain('Paid');
  });

  it('good results are Interested, Invited, Trial booked, Came', () => {
    const good = LEAD_STATUSES.filter((status) => isGoodResult(status));
    expect(good).toEqual(['Interested', 'Invited', 'Trial booked', 'Came']);
  });

  it('closed statuses are Not interested and Far', () => {
    const closed = LEAD_STATUSES.filter((status) => isClosedStatus(status));
    expect(closed).toEqual(['Not interested', 'Far']);
  });

  it('expected money counts good results and Thinking', () => {
    const expected: LeadStatus[] = LEAD_STATUSES.filter((status) => countsAsExpected(status));
    expect(expected).toEqual(['Interested', 'Invited', 'Trial booked', 'Came', 'Thinking']);
  });

  it('needs a next date unless the lead is closed or paid', () => {
    expect(needsFollowUp('No answer')).toBe(true);
    expect(needsFollowUp('Thinking')).toBe(true);
    expect(needsFollowUp('Far')).toBe(false);
    expect(needsFollowUp('Not interested')).toBe(false);
    expect(needsFollowUp('Paid')).toBe(false);
  });
});
