import { describe, expect, it } from 'vitest';

import {
  discountFromPaid,
  paidFromDiscountEgp,
  paidFromDiscountPercent,
  parseMoneyInput,
} from './discount';

describe('discountFromPaid', () => {
  it('works out 17,000 -> 11,900 as 5,100 off (30%)', () => {
    expect(discountFromPaid(17000, 11900)).toEqual({ egp: 5100, percent: 30 });
  });
  it('is zero when the full price was paid', () => {
    expect(discountFromPaid(17000, 17000)).toEqual({ egp: 0, percent: 0 });
  });
  it('is zero when more than the price was paid', () => {
    expect(discountFromPaid(4000, 4500)).toEqual({ egp: 0, percent: 0 });
  });
  it('rounds the percent to one decimal', () => {
    expect(discountFromPaid(4000, 3333)).toEqual({ egp: 667, percent: 16.7 });
  });
  it('handles a free package (list 0)', () => {
    expect(discountFromPaid(0, 0)).toEqual({ egp: 0, percent: 0 });
  });
  it('handles 100% off', () => {
    expect(discountFromPaid(4000, 0)).toEqual({ egp: 4000, percent: 100 });
  });
  it('rejects decimals and negatives', () => {
    expect(() => discountFromPaid(4000, 10.5)).toThrow(RangeError);
    expect(() => discountFromPaid(4000, -1)).toThrow(RangeError);
    expect(() => discountFromPaid(Number.NaN, 1)).toThrow(RangeError);
  });
});

describe('paidFromDiscountPercent', () => {
  it('30% off 17,000 is 11,900', () => {
    expect(paidFromDiscountPercent(17000, 30)).toBe(11900);
  });
  it('rounds to whole EGP', () => {
    expect(paidFromDiscountPercent(4000, 16.7)).toBe(3332);
  });
  it('keeps the percent between 0 and 100', () => {
    expect(paidFromDiscountPercent(4000, 150)).toBe(0);
    expect(paidFromDiscountPercent(4000, -5)).toBe(4000);
  });
  it('rejects NaN', () => {
    expect(() => paidFromDiscountPercent(4000, Number.NaN)).toThrow(RangeError);
  });
});

describe('paidFromDiscountEgp', () => {
  it('5,100 off 17,000 is 11,900', () => {
    expect(paidFromDiscountEgp(17000, 5100)).toBe(11900);
  });
  it('never goes below 0 or above the list price', () => {
    expect(paidFromDiscountEgp(4000, 9000)).toBe(0);
    expect(paidFromDiscountEgp(4000, -100)).toBe(4000);
  });
  it('round-trips with discountFromPaid', () => {
    const paid = paidFromDiscountEgp(27200, 8160);
    expect(discountFromPaid(27200, paid)).toEqual({ egp: 8160, percent: 30 });
  });
});

describe('parseMoneyInput', () => {
  it('reads commas and spaces', () => {
    expect(parseMoneyInput('11,900')).toBe(11900);
    expect(parseMoneyInput(' 5 100 ')).toBe(5100);
  });
  it('returns null for empty, decimals, negatives and text', () => {
    expect(parseMoneyInput('')).toBeNull();
    expect(parseMoneyInput('12.5')).toBeNull();
    expect(parseMoneyInput('-3')).toBeNull();
    expect(parseMoneyInput('abc')).toBeNull();
  });
});
