import { describe, expect, it } from 'vitest';

import { callsDue, newLeadCount, renewalCounts } from '@/features/today/stats';

const today = '2026-12-20';

describe('callsDue', () => {
  it('lists open leads due today or late, oldest first', () => {
    const due = callsDue(
      [
        { id: 1, status: 'Interested', next_follow_up: '2026-12-20' },
        { id: 2, status: 'Thinking', next_follow_up: '2026-12-18' },
        { id: 3, status: 'Interested', next_follow_up: '2026-12-21' },
        { id: 4, status: 'Not interested', next_follow_up: '2026-12-10' },
        { id: 5, status: 'Far', next_follow_up: '2026-12-10' },
        { id: 6, status: 'Paid', next_follow_up: '2026-12-10' },
        { id: 7, status: 'New', next_follow_up: null },
      ] as const,
      today,
    );
    expect(due.map((lead) => lead.id)).toEqual([2, 1]);
  });
});

describe('counts', () => {
  it('counts new leads', () => {
    expect(newLeadCount([{ status: 'New' }, { status: 'New' }, { status: 'Paid' }])).toBe(2);
  });

  it('counts renewals this week and the recover list', () => {
    expect(
      renewalCounts(
        [
          { end_date: '2026-12-20' },
          { end_date: '2026-12-27' },
          { end_date: '2026-12-28' }, // 8 days: not this week
          { end_date: '2026-12-10' }, // recover
          { end_date: '2026-12-19' }, // just expired
          { end_date: null },
        ],
        today,
      ),
    ).toEqual({ endingThisWeek: 2, recover: 1 });
  });
});
