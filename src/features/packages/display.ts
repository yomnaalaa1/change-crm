import { isValidDuration } from '@/features/packages/schema';
import { paidFromDiscountPercent } from '@/lib/discount';
import type { Academy } from '@/lib/ids';
import { formatEGP } from '@/lib/money';
import { packageTotal } from '@/lib/suggestion';

export type PackageGroupKey = 'memberships' | 'shared' | 'private' | 'sessions' | 'open-gym';

export interface PackageGroupSection<T> {
  key: PackageGroupKey;
  label: string;
  items: T[];
}

const GROUP_LABELS: Record<PackageGroupKey, string> = {
  memberships: 'Memberships',
  shared: 'Shared',
  private: 'Private',
  sessions: 'Sessions',
  'open-gym': 'Open gym',
};

export const ACADEMY_GROUPS: Record<Academy, readonly PackageGroupKey[]> = {
  change: ['memberships', 'shared', 'private'],
  xfit: ['sessions', 'open-gym', 'private'],
};

interface GroupablePackage {
  name: string;
  peopleCount: number;
  perPerson: boolean;
}

/** Which section of the price list a package belongs to. */
export function packageGroupKey(academy: Academy, pkg: GroupablePackage): PackageGroupKey {
  const name = pkg.name.trim();
  if (/^private\b/i.test(name)) return 'private';
  if (academy === 'change') {
    return pkg.peopleCount > 1 || pkg.perPerson ? 'shared' : 'memberships';
  }
  return /^open\s*gym\b/i.test(name) ? 'open-gym' : 'sessions';
}

/** Groups packages in the order of the price list, leaving out empty groups. */
export function groupPackages<T extends GroupablePackage>(
  academy: Academy,
  packages: readonly T[],
): PackageGroupSection<T>[] {
  const buckets = new Map<PackageGroupKey, T[]>();
  for (const pkg of packages) {
    const key = packageGroupKey(academy, pkg);
    const items = buckets.get(key);
    if (items === undefined) buckets.set(key, [pkg]);
    else items.push(pkg);
  }
  return ACADEMY_GROUPS[academy].flatMap((key) => {
    const items = buckets.get(key);
    if (items === undefined || items.length === 0) return [];
    return [{ key, label: GROUP_LABELS[key], items }];
  });
}

export type PackageStatusFilter = 'all' | 'on-sale' | 'hidden';

export function filterPackages<T extends { sold: boolean }>(
  packages: readonly T[],
  filter: PackageStatusFilter,
): T[] {
  if (filter === 'all') return [...packages];
  return packages.filter((pkg) => (filter === 'on-sale' ? pkg.sold : !pkg.sold));
}

export interface PackageStats {
  onSale: number;
  hidden: number;
  /** Mean total price of packages on sale, whole EGP. Null when nothing is on sale. */
  averageOnSaleEgp: number | null;
}

export function packageStats(
  packages: readonly { sold: boolean; totalEgp: number }[],
): PackageStats {
  const onSale = packages.filter((pkg) => pkg.sold);
  const sum = onSale.reduce((total, pkg) => total + pkg.totalEgp, 0);
  return {
    onSale: onSale.length,
    hidden: packages.length - onSale.length,
    averageOnSaleEgp: onSale.length === 0 ? null : Math.round(sum / onSale.length),
  };
}

export const DURATION_PRESETS = [
  { value: '1 month', label: '1 month' },
  { value: '3 months', label: '3 months' },
  { value: '6 months', label: '6 months' },
  { value: '12 months', label: '12 months' },
  { value: '6 weeks', label: '6 weeks' },
  { value: '', label: 'No expiry' },
] as const;

export type DurationUnit = 'months' | 'weeks' | 'days';

export interface CustomDurationParts {
  amount: string;
  unit: DurationUnit;
}

export function normalizeDuration(value: string): string {
  return value.trim().toLowerCase();
}

/** Text for a duration tag, including "" (no expiry). */
export function formatDuration(value: string): string {
  const duration = normalizeDuration(value);
  return duration === '' ? 'No expiry' : duration;
}

/** The matching preset value, or null when the duration needs "Other...". */
export function durationPreset(value: string): string | null {
  const duration = normalizeDuration(value);
  return DURATION_PRESETS.some((preset) => preset.value === duration) ? duration : null;
}

/** Reads a saved custom duration like "1.5 months" or "10 days". */
export function splitCustomDuration(value: string): CustomDurationParts | null {
  const match = /^(\d+(?:\.\d+)?)\s*(months?|weeks?|days?)$/.exec(normalizeDuration(value));
  if (match === null) return null;
  const amount = match[1];
  const unitText = match[2];
  if (amount === undefined || unitText === undefined) return null;
  const unit: DurationUnit = unitText.startsWith('month')
    ? 'months'
    : unitText.startsWith('week')
      ? 'weeks'
      : 'days';
  return { amount, unit };
}

/**
 * Builds a duration the database accepts from "Other..." inputs, or null when the inputs are not
 * a valid duration. Months can be whole or half; weeks and days must be whole numbers.
 */
export function buildCustomDuration(amountText: string, unit: DurationUnit): string | null {
  const amount = amountText.trim();
  const pattern = unit === 'months' ? /^\d+(?:\.0|\.5)?$/ : /^\d+$/;
  if (!pattern.test(amount)) return null;
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) return null;
  const singular = value === 1 ? unit.slice(0, -1) : unit;
  const duration = `${String(value)} ${singular}`;
  return isValidDuration(duration) ? duration : null;
}

export type AudienceKind = 'one' | 'couple' | 'group';

export function audienceKind(peopleCount: number): AudienceKind {
  if (peopleCount <= 1) return 'one';
  if (peopleCount === 2) return 'couple';
  return 'group';
}

export function peopleLabel(count: number): string {
  return `${count} ${count === 1 ? 'person' : 'people'}`;
}

export function audienceLabel(count: number): string {
  const kind = audienceKind(count);
  if (kind === 'one') return 'One person';
  if (kind === 'couple') return 'Couple · 2 people';
  return `Group of ${count} people`;
}

/** The total line for couples and groups, for example "13,600 x 2 people = 27,200 EGP in total". */
export function priceBreakdown(
  priceEgp: number | null,
  peopleCount: number,
  perPerson: boolean,
): string | null {
  if (priceEgp === null) return null;
  const total = packageTotal({ priceEgp, peopleCount, perPerson });
  if (perPerson && peopleCount > 1) {
    return `${formatEGP(priceEgp)} x ${peopleCount} people = ${formatEGP(total)} EGP in total`;
  }
  if (peopleCount > 1) {
    return `${formatEGP(total)} EGP in total for ${peopleCount} people`;
  }
  return `${formatEGP(total)} EGP in total`;
}

export const DISCOUNT_PERCENTS = [5, 10, 15, 20] as const;

export interface DiscountExample {
  percent: number;
  paidEgp: number;
}

/** Illustration only: what members would pay at 5, 10, 15 and 20 percent off. */
export function discountExamples(totalEgp: number): DiscountExample[] {
  return DISCOUNT_PERCENTS.map((percent) => ({
    percent,
    paidEgp: paidFromDiscountPercent(totalEgp, percent),
  }));
}
