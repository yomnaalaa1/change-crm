import { z } from 'zod';

import { isValidDateString } from '@/lib/dates';

export const PAYMENT_METHODS = [
  'Paymob QNB',
  'Paymob CIB',
  'Cash',
  'Bank transfer',
  'Sympl',
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

const MAX_EGP = 10_000_000;

export const setTargetSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Pick a valid month.'),
  amountEgp: z
    .number('Type the target in EGP.')
    .int('Use whole EGP, no decimals.')
    .min(1, 'The target must be more than 0.')
    .max(MAX_EGP, 'That target is too big.'),
});

export const recordSaleSchema = z.object({
  personId: z.uuid(),
  packageId: z.uuid(),
  startDate: z
    .string()
    .refine((value) => isValidDateString(value), { message: 'Pick a valid start date.' }),
  amountEgp: z
    .number('Type the amount in EGP.')
    .int('Use whole EGP, no decimals.')
    .min(1, 'The amount must be more than 0.')
    .max(MAX_EGP, 'That amount is too big.'),
  method: z.enum(PAYMENT_METHODS),
  receiptNo: z.string().trim().max(40, 'The receipt number is too long.'),
});

export type RecordSaleInput = z.infer<typeof recordSaleSchema>;

export const paymentRowSchema = z.object({
  id: z.uuid(),
  amount_egp: z.number().int(),
  method: z.string(),
  receipt_no: z.string().nullable(),
  paid_at: z.string(),
  person_id: z.uuid(),
  /** Only present once the discount migration is applied. */
  list_price_egp: z.number().int().nullable().optional(),
  discount_egp: z.number().int().optional(),
});

export const targetRowSchema = z.object({ amount_egp: z.number().int() });
