import { describe, expect, it } from 'vitest';

import { recordSaleSchema, setTargetSchema } from '@/features/money/schema';

const sale = {
  personId: '3f1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d',
  packageId: '9a1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d',
  startDate: '2026-12-20',
  amountEgp: 4000,
  method: 'Cash',
  receiptNo: ' R-12 ',
};

describe('setTargetSchema', () => {
  it('accepts a whole-EGP target', () => {
    expect(setTargetSchema.safeParse({ month: '2026-12', amountEgp: 200000 }).success).toBe(true);
  });
  it('rejects zero, decimals and bad months', () => {
    expect(setTargetSchema.safeParse({ month: '2026-12', amountEgp: 0 }).success).toBe(false);
    expect(setTargetSchema.safeParse({ month: '2026-12', amountEgp: 10.5 }).success).toBe(false);
    expect(setTargetSchema.safeParse({ month: '2026-13', amountEgp: 100 }).success).toBe(false);
  });
});

describe('recordSaleSchema', () => {
  it('trims the receipt', () => {
    expect(recordSaleSchema.parse(sale).receiptNo).toBe('R-12');
  });
  it('rejects a bad method, amount or date', () => {
    expect(recordSaleSchema.safeParse({ ...sale, method: 'Bitcoin' }).success).toBe(false);
    expect(recordSaleSchema.safeParse({ ...sale, amountEgp: -5 }).success).toBe(false);
    expect(recordSaleSchema.safeParse({ ...sale, amountEgp: 99.5 }).success).toBe(false);
    expect(recordSaleSchema.safeParse({ ...sale, startDate: '2026-02-31' }).success).toBe(false);
  });
});
