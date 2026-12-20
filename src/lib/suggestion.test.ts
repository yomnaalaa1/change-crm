import { describe, expect, it } from 'vitest';

import { packageTotal, suggestPackage, type PackageInfo } from './suggestion';

function pkg(name: string, priceEgp: number, extra: Partial<PackageInfo> = {}): PackageInfo {
  return {
    id: `id-${name}`,
    name,
    priceEgp,
    peopleCount: 1,
    perPerson: false,
    sold: true,
    ...extra,
  };
}

const PACKAGES: readonly PackageInfo[] = [
  pkg('1 month', 4000),
  pkg('3 months', 7000),
  pkg('6 months', 12000),
  pkg('Couples', 13600, { peopleCount: 2, perPerson: true }),
  pkg('Group of 3', 11900, { peopleCount: 3, perPerson: true }),
  pkg('12 sessions', 0, { sold: false }),
];

describe('packageTotal', () => {
  it('is the price for a normal package', () => {
    expect(packageTotal(pkg('6 months', 12000))).toBe(12000);
  });

  it('multiplies Couples by 2 and Group of 3 by 3', () => {
    expect(packageTotal(pkg('Couples', 13600, { peopleCount: 2, perPerson: true }))).toBe(27200);
    expect(packageTotal(pkg('Group of 3', 11900, { peopleCount: 3, perPerson: true }))).toBe(35700);
  });

  it('does not multiply when the price is not per person', () => {
    expect(packageTotal(pkg('Team', 5000, { peopleCount: 4, perPerson: false }))).toBe(5000);
  });
});

describe('suggestPackage', () => {
  const base = { packages: PACKAGES, popularity: [], popularityLabel: 'Ladies' };

  it('renewal: suggests the same package as now', () => {
    const result = suggestPackage({ ...base, currentPackageName: '3 months' });
    expect(result?.package.name).toBe('3 months');
    expect(result?.totalEgp).toBe(7000);
    expect(result?.reason).toBe('Renewal: same package as now');
  });

  it('returning member: suggests the last package', () => {
    const result = suggestPackage({ ...base, lastPackageName: '6 months' });
    expect(result?.package.name).toBe('6 months');
    expect(result?.reason).toBe('Returning member: last package');
  });

  it('a renewal wins over a returning member and over popularity', () => {
    const result = suggestPackage({
      ...base,
      currentPackageName: '1 month',
      lastPackageName: '6 months',
      popularity: [{ packageName: '3 months', purchases: 50 }],
    });
    expect(result?.package.name).toBe('1 month');
  });

  it('new lead: suggests the most bought package', () => {
    const result = suggestPackage({
      ...base,
      popularity: [
        { packageName: '1 month', purchases: 4 },
        { packageName: '6 months', purchases: 9 },
        { packageName: '3 months', purchases: 6 },
      ],
    });
    expect(result?.package.name).toBe('6 months');
    expect(result?.reason).toBe('Most bought in Ladies');
  });

  it('breaks a tie by package name, so the answer is always the same', () => {
    const result = suggestPackage({
      ...base,
      popularity: [
        { packageName: '6 months', purchases: 5 },
        { packageName: '3 months', purchases: 5 },
      ],
    });
    expect(result?.package.name).toBe('3 months');
  });

  it('Couples is suggested per person x 2', () => {
    const result = suggestPackage({
      ...base,
      popularity: [{ packageName: 'Couples', purchases: 3 }],
    });
    expect(result?.totalEgp).toBe(27200);
  });

  it('never suggests a package that is no longer sold', () => {
    const result = suggestPackage({
      ...base,
      popularity: [
        { packageName: '12 sessions', purchases: 99 },
        { packageName: '1 month', purchases: 2 },
      ],
    });
    expect(result?.package.name).toBe('1 month');
  });

  it('falls back to popularity when the last package is no longer sold', () => {
    const result = suggestPackage({
      ...base,
      lastPackageName: '12 sessions',
      popularity: [{ packageName: '3 months', purchases: 2 }],
    });
    expect(result?.package.name).toBe('3 months');
  });

  it('ignores the letter case and spaces in package names', () => {
    const result = suggestPackage({ ...base, currentPackageName: '  6 MONTHS ' });
    expect(result?.package.name).toBe('6 months');
  });

  it('gives no suggestion when there is no history yet', () => {
    expect(suggestPackage(base)).toBeNull();
    expect(
      suggestPackage({ ...base, popularity: [{ packageName: '6 months', purchases: 0 }] }),
    ).toBeNull();
  });

  it('gives no suggestion when popular packages are all unknown', () => {
    expect(
      suggestPackage({ ...base, popularity: [{ packageName: 'Mystery', purchases: 3 }] }),
    ).toBeNull();
  });
});
