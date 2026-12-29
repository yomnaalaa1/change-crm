import { describe, expect, it } from 'vitest';

import {
  CLOSED_FOR_QUEUE,
  olderThanFilter,
  parseQueueParams,
  queueHref,
  queuePosition,
} from '@/features/leads/queue';

const ID = '3f1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d';
const PREV = '9a1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d';

describe('lead queue', () => {
  it('leaves out Paid, Not interested and Far', () => {
    expect([...CLOSED_FOR_QUEUE].sort()).toEqual(['Far', 'Not interested', 'Paid']);
  });

  it('continues with older leads, using the id when two were created together', () => {
    expect(olderThanFilter({ id: ID, createdAt: '2026-12-20T10:00:00.5+00:00' })).toBe(
      `created_at.lt."2026-12-20T10:00:00.5+00:00",and(created_at.eq."2026-12-20T10:00:00.5+00:00",id.lt.${ID})`,
    );
  });

  it('reads the counts and the saved lead from the address', () => {
    expect(parseQueueParams({ called: '2', skipped: '1', saved: PREV })).toEqual({
      called: 2,
      skipped: 1,
      saved: PREV,
    });
  });

  it('ignores values that make no sense', () => {
    expect(parseQueueParams({ called: '-3', skipped: 'abc', saved: 'nope' })).toEqual({
      called: 0,
      skipped: 0,
      saved: null,
    });
  });

  it('builds the address of the next lead, or of the finished screen', () => {
    expect(queueHref(ID, { called: 1, skipped: 0, saved: PREV })).toBe(
      `/leads/${ID}?called=1&skipped=0&saved=${PREV}`,
    );
    expect(queueHref(null, { called: 3, skipped: 1, saved: null })).toBe(
      '/leads/queue-done?called=3&skipped=1',
    );
  });

  it('counts where Yomna is in the queue', () => {
    expect(queuePosition({ called: 0, skipped: 0 }, 3)).toEqual({ position: 1, total: 4, done: 0 });
    expect(queuePosition({ called: 1, skipped: 1 }, 0)).toEqual({ position: 3, total: 3, done: 2 });
  });
});
