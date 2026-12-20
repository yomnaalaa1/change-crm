import { describe, expect, it } from 'vitest';

import { formatEGP } from './money';

describe('formatEGP', () => {
  it('adds a thousands separator', () => {
    expect(formatEGP(62000)).toBe('62,000');
  });

  it('formats small numbers without a separator', () => {
    expect(formatEGP(400)).toBe('400');
    expect(formatEGP(0)).toBe('0');
  });

  it('formats large numbers', () => {
    expect(formatEGP(1234567)).toBe('1,234,567');
    expect(formatEGP(200000)).toBe('200,000');
  });

  it('formats negative numbers (a negative gap means ahead of target)', () => {
    expect(formatEGP(-1500)).toBe('-1,500');
  });

  it('can add the currency name', () => {
    expect(formatEGP(62000, { withCurrency: true })).toBe('62,000 EGP');
  });

  it('refuses numbers with decimals, because money is whole EGP', () => {
    expect(() => formatEGP(10.5)).toThrow(RangeError);
  });

  it('refuses NaN and Infinity', () => {
    expect(() => formatEGP(Number.NaN)).toThrow(RangeError);
    expect(() => formatEGP(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});
