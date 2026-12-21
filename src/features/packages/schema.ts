import { z } from 'zod';

import { addPackageDuration } from '@/lib/dates';

const MAX_EGP = 10_000_000;

/** Durations the database accepts: "1 month", "1.5 months", "6 weeks", "1 day". Empty = no expiry. */
export function isValidDuration(value: string): boolean {
  if (value === '') return true;
  if (!/^([0-9]+(\.5)? months?|[0-9]+ (weeks?|days?))$/.test(value)) return false;
  try {
    addPackageDuration('2026-01-01', value);
    return true;
  } catch {
    return false;
  }
}

export const packageFieldsSchema = z.object({
  name: z.string().trim().min(1, 'Type the package name.').max(60, 'The name is too long.'),
  priceEgp: z
    .number('Type the price in EGP.')
    .int('Use whole EGP, no decimals.')
    .min(0, 'The price cannot be negative.')
    .max(MAX_EGP, 'That price is too big.'),
  /** Empty string = no expiry. */
  duration: z.string().trim().toLowerCase().refine(isValidDuration, {
    message: 'Use a duration like 1 month, 6 weeks, 1.5 months or 10 days.',
  }),
  peopleCount: z
    .number('Type how many people.')
    .int('Use a whole number of people.')
    .min(1, 'At least 1 person.')
    .max(20, 'That is too many people.'),
  perPerson: z.boolean(),
});

export const createPackageSchema = packageFieldsSchema.extend({ sold: z.boolean() });
export const updatePackageSchema = packageFieldsSchema.extend({
  id: z.uuid(),
  sold: z.boolean(),
});
export const setPackageSoldSchema = z.object({ id: z.uuid(), sold: z.boolean() });
export const deletePackageSchema = z.object({ id: z.uuid() });

export type PackageFields = z.infer<typeof packageFieldsSchema>;
