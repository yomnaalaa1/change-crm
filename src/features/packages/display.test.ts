import { describe, expect, it } from 'vitest';

import {
  DISCOUNT_PERCENTS,
  DURATION_PRESETS,
  audienceKind,
  audienceLabel,
  buildCustomDuration,
  discountExamples,
  durationPreset,
  filterPackages,
  formatDuration,
  groupPackages,
  packageGroupKey,
  packageStats,
  peopleLabel,
  priceBreakdown,
  splitCustomDuration,
} from './display';
import { isValidDuration } from './schema';

const normal = { name: '1 month', peopleCount: 1, perPerson: false, sold: true, totalEgp: 4000 };
const annual = { name: 'Annual', peopleCount: 1, perPerson: false, sold: true, totalEgp: 17000 };
const couples = {
  name: 'Couples',
  peopleCount: 2,
  perPerson: true,
  sold: true,
  totalEgp: 27200,
};
const group = {
  name: 'Group of 3',
  peopleCount: 3,
  perPerson: true,
  sold: true,
  totalEgp: 35700,
};
const privatePkg = {
  name: 'Private 8 sessions',
  peopleCount: 1,
  perPerson: false,
  sold: true,
  totalEgp: 5500,
};
const oldHidden = {
  name: '12 sessions',
  peopleCount: 1,
  perPerson: false,
  sold: false,
  totalEgp: 0,
};

describe('package groups', () => {
  it('groups Change packages as memberships, shared and private, in that order', () => {
    expect(packageGroupKey('change', normal)).toBe('memberships');
    expect(packageGroupKey('change', couples)).toBe('shared');
    expect(packageGroupKey('change', group)).toBe('shared');
    expect(packageGroupKey('change', { ...annual, peopleCount: 2, perPerson: false })).toBe(
      'shared',
    );
    expect(packageGroupKey('change', privatePkg)).toBe('private');

    const sections = groupPackages('change', [
      oldHidden,
      privatePkg,
      couples,
      normal,
      annual,
      group,
    ]);
    expect(sections.map((section) => section.label)).toEqual(['Memberships', 'Shared', 'Private']);
    expect(sections[0]?.items.map((item) => item.name)).toEqual([
      '12 sessions',
      '1 month',
      'Annual',
    ]);
    expect(sections[1]?.items.map((item) => item.name)).toEqual(['Couples', 'Group of 3']);
    expect(sections[2]?.items.map((item) => item.name)).toEqual(['Private 8 sessions']);
  });

  it('groups X Fit packages as sessions, open gym and private, in that order', () => {
    expect(packageGroupKey('xfit', normal)).toBe('sessions');
    expect(packageGroupKey('xfit', { ...normal, name: 'Open gym 1 week' })).toBe('open-gym');
    expect(packageGroupKey('xfit', { ...normal, name: 'Private 8 sessions' })).toBe('private');
    // A group class at X Fit is still a session, not a shared package.
    expect(packageGroupKey('xfit', { ...couples, name: 'Buddy sessions' })).toBe('sessions');

    const sections = groupPackages('xfit', [
      { ...normal, name: 'Private 8 sessions' },
      { ...normal, name: 'Open gym 1 week' },
      { ...normal, name: '1 session' },
    ]);
    expect(sections.map((section) => section.label)).toEqual(['Sessions', 'Open gym', 'Private']);
    expect(sections.every((section) => section.items.length === 1)).toBe(true);
  });

  it('leaves out empty groups', () => {
    const sections = groupPackages('change', [normal]);
    expect(sections.map((section) => section.label)).toEqual(['Memberships']);
  });
});

describe('package stats and filters', () => {
  it('counts on sale and hidden packages and averages only on-sale prices', () => {
    expect(packageStats([normal, annual, couples, group, privatePkg, oldHidden])).toEqual({
      onSale: 5,
      hidden: 1,
      averageOnSaleEgp: Math.round((4000 + 17000 + 27200 + 35700 + 5500) / 5),
    });
  });

  it('has no average when nothing is on sale', () => {
    expect(packageStats([oldHidden])).toEqual({ onSale: 0, hidden: 1, averageOnSaleEgp: null });
    expect(packageStats([])).toEqual({ onSale: 0, hidden: 0, averageOnSaleEgp: null });
  });

  it('filters on sale and hidden packages', () => {
    const all = [normal, oldHidden, couples];
    expect(filterPackages(all, 'all')).toHaveLength(3);
    expect(filterPackages(all, 'on-sale').map((item) => item.name)).toEqual(['1 month', 'Couples']);
    expect(filterPackages(all, 'hidden').map((item) => item.name)).toEqual(['12 sessions']);
  });
});

describe('durations', () => {
  it('has the approved preset choices and marks no expiry', () => {
    expect(DURATION_PRESETS.map((preset) => preset.label)).toEqual([
      '1 month',
      '3 months',
      '6 months',
      '12 months',
      '6 weeks',
      'No expiry',
    ]);
    expect(formatDuration('')).toBe('No expiry');
    expect(formatDuration(' 6 Weeks ')).toBe('6 weeks');
    expect(durationPreset('3 months')).toBe('3 months');
    expect(durationPreset('')).toBe('');
    expect(durationPreset('1.5 months')).toBeNull();
  });

  it('reads saved custom durations back for the Other fields', () => {
    expect(splitCustomDuration('1.5 months')).toEqual({ amount: '1.5', unit: 'months' });
    expect(splitCustomDuration('2 months')).toEqual({ amount: '2', unit: 'months' });
    expect(splitCustomDuration('1 week')).toEqual({ amount: '1', unit: 'weeks' });
    expect(splitCustomDuration('10 days')).toEqual({ amount: '10', unit: 'days' });
    expect(splitCustomDuration('')).toBeNull();
    expect(splitCustomDuration('next month')).toBeNull();
  });

  it('builds durations the database accepts, round-tripping custom values', () => {
    for (const [amount, unit] of [
      ['1', 'months'],
      ['2', 'months'],
      ['1.5', 'months'],
      ['0.5', 'months'],
      ['1', 'weeks'],
      ['6', 'weeks'],
      ['1', 'days'],
      ['10', 'days'],
    ] as const) {
      const built = buildCustomDuration(amount, unit);
      expect(built).not.toBeNull();
      expect(isValidDuration(built ?? '')).toBe(true);
      expect(splitCustomDuration(built ?? '')).toEqual({ amount, unit });
    }
    expect(buildCustomDuration('1', 'months')).toBe('1 month');
    expect(buildCustomDuration('2', 'months')).toBe('2 months');
    expect(buildCustomDuration('1.5', 'months')).toBe('1.5 months');
    expect(buildCustomDuration('1', 'weeks')).toBe('1 week');
    expect(buildCustomDuration('1', 'days')).toBe('1 day');
  });

  it('rejects invalid Other inputs', () => {
    expect(buildCustomDuration('', 'months')).toBeNull();
    expect(buildCustomDuration('0', 'months')).toBeNull();
    expect(buildCustomDuration('1.25', 'months')).toBeNull();
    expect(buildCustomDuration('1.5', 'weeks')).toBeNull();
    expect(buildCustomDuration('2.5', 'days')).toBeNull();
    expect(buildCustomDuration('two', 'months')).toBeNull();
    expect(buildCustomDuration('-1', 'months')).toBeNull();
  });
});

describe('audience labels and totals', () => {
  it('describes who a package is for', () => {
    expect(audienceKind(1)).toBe('one');
    expect(audienceKind(2)).toBe('couple');
    expect(audienceKind(3)).toBe('group');
    expect(audienceKind(8)).toBe('group');
    expect(peopleLabel(1)).toBe('1 person');
    expect(peopleLabel(2)).toBe('2 people');
    expect(audienceLabel(1)).toBe('One person');
    expect(audienceLabel(2)).toBe('Couple · 2 people');
    expect(audienceLabel(4)).toBe('Group of 4 people');
  });

  it('shows the per-person calculation and one-price total', () => {
    expect(priceBreakdown(13_600, 2, true)).toBe('13,600 x 2 people = 27,200 EGP in total');
    expect(priceBreakdown(27_200, 2, false)).toBe('27,200 EGP in total for 2 people');
    expect(priceBreakdown(13_600, 3, true)).toBe('13,600 x 3 people = 40,800 EGP in total');
    expect(priceBreakdown(4_000, 1, false)).toBe('4,000 EGP in total');
    expect(priceBreakdown(null, 2, true)).toBeNull();
  });

  it('lists what members pay at 5, 10, 15 and 20 percent off', () => {
    expect(DISCOUNT_PERCENTS).toEqual([5, 10, 15, 20]);
    expect(discountExamples(13_600)).toEqual([
      { percent: 5, paidEgp: 12_920 },
      { percent: 10, paidEgp: 12_240 },
      { percent: 15, paidEgp: 11_560 },
      { percent: 20, paidEgp: 10_880 },
    ]);
  });
});
