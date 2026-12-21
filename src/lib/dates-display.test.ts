import { describe, expect, it } from 'vitest';

import { addDays, formatDateHeading, formatDateLong, formatMonthName } from './dates';

describe('formatDateLong', () => {
  it('writes the month as a short name', () => {
    expect(formatDateLong('2026-12-20')).toBe('20 Dec 2026');
    expect(formatDateLong('2026-01-05')).toBe('5 Jan 2026');
  });

  it('rejects a bad date', () => {
    expect(() => formatDateLong('2026-02-30')).toThrow(RangeError);
  });
});

describe('formatDateHeading', () => {
  it('writes the weekday, day and full month', () => {
    expect(formatDateHeading('2026-12-21')).toBe('Monday 21 December');
  });

  it('rejects a bad date', () => {
    expect(() => formatDateHeading('2026-02-30')).toThrow(RangeError);
  });
});

describe('formatMonthName', () => {
  it('writes the full month name', () => {
    expect(formatMonthName('2026-12-21')).toBe('December');
  });
});

describe('addDays', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-02-27', 2)).toBe('2026-03-01');
  });

  it('can go backwards', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});
