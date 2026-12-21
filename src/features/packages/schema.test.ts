import { describe, expect, it } from 'vitest';

import { createPackageSchema, isValidDuration, updatePackageSchema } from './schema';

const fields = {
  name: 'Offer 30%',
  priceEgp: 11900,
  duration: '12 months',
  peopleCount: 1,
  perPerson: false,
};
const valid = { ...fields, sold: true };

describe('createPackageSchema', () => {
  it('accepts a normal package', () => {
    expect(createPackageSchema.safeParse(valid).success).toBe(true);
  });
  it('needs to know if the package is on sale', () => {
    expect(createPackageSchema.safeParse(fields).success).toBe(false);
    expect(createPackageSchema.safeParse({ ...valid, sold: false }).success).toBe(true);
  });
  it('trims the name and rejects an empty one', () => {
    expect(createPackageSchema.parse({ ...valid, name: '  Annual  ' }).name).toBe('Annual');
    expect(createPackageSchema.safeParse({ ...valid, name: '   ' }).success).toBe(false);
  });
  it('rejects a name over 60 characters', () => {
    expect(createPackageSchema.safeParse({ ...valid, name: 'x'.repeat(61) }).success).toBe(false);
  });
  it('rejects decimals, negatives and huge prices, but allows 0', () => {
    expect(createPackageSchema.safeParse({ ...valid, priceEgp: 10.5 }).success).toBe(false);
    expect(createPackageSchema.safeParse({ ...valid, priceEgp: -1 }).success).toBe(false);
    expect(createPackageSchema.safeParse({ ...valid, priceEgp: 10_000_001 }).success).toBe(false);
    expect(createPackageSchema.safeParse({ ...valid, priceEgp: 0 }).success).toBe(true);
  });
  it('rejects fewer than 1 person', () => {
    expect(createPackageSchema.safeParse({ ...valid, peopleCount: 0 }).success).toBe(false);
  });
  it('needs a uuid and the sale switch to update', () => {
    expect(updatePackageSchema.safeParse(valid).success).toBe(false);
    expect(
      updatePackageSchema.safeParse({ ...valid, id: '8f14e45f-ceea-4e67-9a4b-3f6a2b1c9d10' })
        .success,
    ).toBe(true);
    expect(createPackageSchema.safeParse(fields).success).toBe(false);
    expect(
      updatePackageSchema.safeParse({
        ...fields,
        id: '8f14e45f-ceea-4e67-9a4b-3f6a2b1c9d10',
      }).success,
    ).toBe(false);
  });
});

describe('isValidDuration', () => {
  it.each(['', '1 month', '3 months', '1.5 months', '6 weeks', '1 week', '1 day', '10 days'])(
    'accepts "%s"',
    (value) => {
      expect(isValidDuration(value)).toBe(true);
    },
  );
  it.each(['month', '1.3 months', '0 months', '0 days', '2 years', '1,5 months', 'abc'])(
    'rejects "%s"',
    (value) => {
      expect(isValidDuration(value)).toBe(false);
    },
  );
  it('lowercases before checking', () => {
    expect(createPackageSchema.parse({ ...valid, duration: ' 1 Month ' }).duration).toBe('1 month');
  });
});
