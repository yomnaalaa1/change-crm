import { describe, expect, it } from 'vitest';

import {
  callsDue,
  endingThisWeekMembers,
  newLeadCount,
  newLeads,
  recoverMembers,
  renewalCounts,
} from '@/features/today/stats';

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

describe('lane previews', () => {
  it('lists new leads in order, optionally limited', () => {
    const leads = [
      { id: 1, status: 'New' },
      { id: 2, status: 'Paid' },
      { id: 3, status: 'New' },
      { id: 4, status: 'New' },
    ] as const;
    expect(newLeads(leads).map((lead) => lead.id)).toEqual([1, 3, 4]);
    expect(newLeads(leads, 2).map((lead) => lead.id)).toEqual([1, 3]);
  });

  it('lists members ending this week, soonest first', () => {
    const members = [
      { id: 1, end_date: '2026-12-25' },
      { id: 2, end_date: '2026-12-27' },
      { id: 3, end_date: '2026-12-28' },
      { id: 4, end_date: '2026-12-15' },
      { id: 5, end_date: null },
    ] as const;
    expect(endingThisWeekMembers(members, today).map((member) => member.id)).toEqual([1, 2]);
  });

  it('lists inactive members, most recently ended first', () => {
    const members = [
      { id: 1, end_date: '2026-12-10' },
      { id: 2, end_date: '2026-12-01' },
      { id: 3, end_date: '2026-12-19' },
      { id: 4, end_date: null },
    ] as const;
    expect(recoverMembers(members, today).map((member) => member.id)).toEqual([1, 2]);
  });
});
