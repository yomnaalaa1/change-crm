import { describe, expect, it } from 'vitest';

import {
  addPackageDuration,
  cairoDateString,
  daysBetween,
  isValidDateString,
  todayInCairo,
} from './dates';

describe('addPackageDuration', () => {
  it('adds 1 month', () => {
    expect(addPackageDuration('2026-01-10', '1 month')).toBe('2026-02-10');
  });

  it('adds 3, 6 and 12 months', () => {
    expect(addPackageDuration('2026-01-10', '3 months')).toBe('2026-04-10');
    expect(addPackageDuration('2026-01-10', '6 months')).toBe('2026-07-10');
    expect(addPackageDuration('2026-01-10', '12 months')).toBe('2027-01-10');
  });

  it('adds 2 and 5 months (X Fit packs)', () => {
    expect(addPackageDuration('2026-01-10', '2 months')).toBe('2026-03-10');
    expect(addPackageDuration('2026-01-10', '5 months')).toBe('2026-06-10');
  });

  it('adds 6 weeks', () => {
    expect(addPackageDuration('2026-01-01', '6 weeks')).toBe('2026-02-12');
  });

  it('adds 1 week and 1 day (open gym)', () => {
    expect(addPackageDuration('2026-01-01', '1 week')).toBe('2026-01-08');
    expect(addPackageDuration('2026-01-01', '1 day')).toBe('2026-01-02');
  });

  it('adds 1.5 months as 1 month + 15 days', () => {
    expect(addPackageDuration('2026-01-10', '1.5 months')).toBe('2026-02-25');
  });

  it('keeps the last day of a short month (31 Jan + 1 month)', () => {
    expect(addPackageDuration('2026-01-31', '1 month')).toBe('2026-02-28');
    expect(addPackageDuration('2028-01-31', '1 month')).toBe('2028-02-29');
  });

  it('works across a year end', () => {
    expect(addPackageDuration('2026-11-20', '3 months')).toBe('2027-02-20');
    expect(addPackageDuration('2026-12-31', '1 day')).toBe('2027-01-01');
  });

  it('handles a leap day', () => {
    expect(addPackageDuration('2028-02-29', '12 months')).toBe('2029-02-28');
  });

  it('accepts singular, plural and capital letters', () => {
    expect(addPackageDuration('2026-01-10', '1 Months')).toBe('2026-02-10');
    expect(addPackageDuration('2026-01-10', ' 3 month ')).toBe('2026-04-10');
  });

  it('rejects a bad duration', () => {
    expect(() => addPackageDuration('2026-01-10', 'forever')).toThrow(RangeError);
    expect(() => addPackageDuration('2026-01-10', '')).toThrow(RangeError);
    expect(() => addPackageDuration('2026-01-10', '0 months')).toThrow(RangeError);
    expect(() => addPackageDuration('2026-01-10', '1.5 weeks')).toThrow(RangeError);
    expect(() => addPackageDuration('2026-01-10', '1.3 months')).toThrow(RangeError);
  });

  it('rejects a bad start date', () => {
    expect(() => addPackageDuration('2026-02-30', '1 month')).toThrow(RangeError);
    expect(() => addPackageDuration('10/01/2026', '1 month')).toThrow(RangeError);
  });
});

describe('isValidDateString', () => {
  it('accepts real dates and rejects impossible ones', () => {
    expect(isValidDateString('2026-12-20')).toBe(true);
    expect(isValidDateString('2028-02-29')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('2026-1-1')).toBe(false);
    expect(isValidDateString('')).toBe(false);
  });
});

describe('Cairo time', () => {
  it('shows the Cairo date in winter (UTC+2)', () => {
    expect(cairoDateString(new Date('2026-12-20T10:00:00Z'))).toBe('2026-12-20');
  });

  it('moves to the next day after 22:00 UTC in winter', () => {
    expect(cairoDateString(new Date('2026-12-20T21:59:00Z'))).toBe('2026-12-20');
    expect(cairoDateString(new Date('2026-12-20T22:00:00Z'))).toBe('2026-12-21');
  });

  it('uses summer time (UTC+3) in July', () => {
    expect(cairoDateString(new Date('2026-07-01T20:59:00Z'))).toBe('2026-07-01');
    expect(cairoDateString(new Date('2026-07-01T21:00:00Z'))).toBe('2026-07-02');
  });

  it('todayInCairo uses the given time', () => {
    expect(todayInCairo(new Date('2026-12-20T22:30:00Z'))).toBe('2026-12-21');
  });
});

describe('daysBetween', () => {
  it('counts calendar days', () => {
    expect(daysBetween('2026-12-20', '2026-12-21')).toBe(1);
    expect(daysBetween('2026-12-20', '2026-12-20')).toBe(0);
    expect(daysBetween('2026-12-20', '2027-01-19')).toBe(30);
  });

  it('is negative when the second date is earlier', () => {
    expect(daysBetween('2026-12-20', '2026-12-10')).toBe(-10);
  });

  it('is not affected by summer time changes', () => {
    expect(daysBetween('2026-04-01', '2026-05-01')).toBe(30);
  });

  it('rejects bad dates', () => {
    expect(() => daysBetween('nope', '2026-12-20')).toThrow(RangeError);
  });
});
