import { describe, expect, it } from 'vitest';

import { dateFromString, dateToString } from '@/lib/date-picker-value';

describe('dateFromString', () => {
  it('turns text into the same calendar day', () => {
    const date = dateFromString('2026-12-20');
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(11);
    expect(date?.getDate()).toBe(20);
  });

  it('gives undefined for empty, missing or bad text', () => {
    expect(dateFromString('')).toBeUndefined();
    expect(dateFromString(null)).toBeUndefined();
    expect(dateFromString(undefined)).toBeUndefined();
    expect(dateFromString('2026-02-30')).toBeUndefined();
    expect(dateFromString('20/12/2026')).toBeUndefined();
  });
});

describe('dateToString', () => {
  it('pads month and day', () => {
    expect(dateToString(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('round-trips leap day and year ends', () => {
    for (const value of ['2028-02-29', '2026-12-31', '2027-01-01']) {
      const date = dateFromString(value);
      expect(date).toBeDefined();
      expect(dateToString(date as Date)).toBe(value);
    }
  });
});
