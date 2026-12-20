import { describe, expect, it } from 'vitest';

import { targetProgress } from './money';

describe('targetProgress', () => {
  it('calculates the gap and the percents', () => {
    const result = targetProgress(150000, 62000, 48000);
    expect(result.gap).toBe(40000);
    expect(result.achievedPercent).toBe(41);
    expect(result.expectedPercent).toBe(32);
  });

  it('gap is negative when ahead of the target', () => {
    expect(targetProgress(100000, 80000, 30000).gap).toBe(-10000);
  });

  it('never lets the bar go above 100%', () => {
    const result = targetProgress(100000, 80000, 50000);
    expect(result.barAchievedPercent).toBe(80);
    expect(result.barExpectedPercent).toBe(20);
    const over = targetProgress(100000, 130000, 10000);
    expect(over.barAchievedPercent).toBe(100);
    expect(over.barExpectedPercent).toBe(0);
  });

  it('handles an empty month', () => {
    const result = targetProgress(150000, 0, 0);
    expect(result.gap).toBe(150000);
    expect(result.achievedPercent).toBe(0);
    expect(result.barAchievedPercent).toBe(0);
  });

  it('handles a target of 0 without dividing by zero', () => {
    const result = targetProgress(0, 0, 0);
    expect(result.gap).toBe(0);
    expect(result.achievedPercent).toBe(0);
    expect(Number.isNaN(result.barAchievedPercent)).toBe(false);
  });

  it('rejects decimals and negative money', () => {
    expect(() => targetProgress(100.5, 0, 0)).toThrow(RangeError);
    expect(() => targetProgress(100, -1, 0)).toThrow(RangeError);
    expect(() => targetProgress(100, 0, Number.NaN)).toThrow(RangeError);
  });
});
