import { z } from 'zod';

import { PROGRAMS } from '@/features/leads/schema';
import { PAYMENT_METHODS } from '@/features/money/schema';
import { isValidDateString } from '@/lib/dates';

export const createMemberSchema = z.object({
  name: z.string().trim().min(1, 'Type the name.').max(120, 'The name is too long.'),
  /** Any way of writing the phone. Cleaned on the server. Can be empty. */
  phone: z.string().trim().max(40, 'The phone number is too long.'),
  program: z.enum(PROGRAMS).nullable(),
  /** The ID Yomna confirmed. The server checks it is still the suggested one. */
  memberId: z.string().trim().min(1, 'Confirm the ID first.').max(20),
  /** True when Yomna typed the ID herself instead of confirming the suggestion. */
  manualId: z.boolean().default(false),
  /** Set when Yomna chose "new family member" for an existing phone. */
  contactId: z.uuid().nullable(),
  packageId: z.uuid().nullable(),
  startDate: z
    .string()
    .refine((value) => isValidDateString(value), { message: 'Pick a valid start date.' })
    .nullable(),
  /** What the member paid for the package. Required when a package is picked. */
  payment: z
    .object({
      amountEgp: z
        .number('Type the amount paid in EGP.')
        .int('Use whole EGP, no decimals.')
        .min(1, 'The amount must be more than 0.')
        .max(10_000_000, 'That amount is too big.'),
      method: z.enum(PAYMENT_METHODS, 'Pick how they paid.'),
      receiptNo: z.string().trim().max(40, 'The receipt number is too long.'),
    })
    .nullable()
    .default(null),
});

export type CreateMemberInput = z.infer<typeof createMemberSchema>;

/** Edit a member's details. The member ID is never editable. */
export const updateMemberSchema = z.object({
  personId: z.uuid(),
  contactId: z.uuid(),
  name: z.string().trim().min(1, 'Type the name.').max(120, 'The name is too long.'),
  /** Can be empty (member with no phone yet): then the phone is left as it is. */
  phone: z.string().trim().max(40, 'The phone number is too long.'),
  program: z.enum(PROGRAMS).nullable(),
  /** The latest membership. Null when the member has none. packageId null = keep the package. */
  membership: z
    .object({
      packageId: z.uuid().nullable(),
      startDate: z.string().refine((value) => isValidDateString(value), {
        message: 'Pick a valid start date.',
      }),
      endDate: z.string().refine((value) => isValidDateString(value), {
        message: 'Pick a valid end date.',
      }),
    })
    .refine((value) => value.endDate >= value.startDate, {
      message: 'The end date cannot be before the start date.',
      path: ['endDate'],
    })
    .nullable(),
});

export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;

export const memberOverviewSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  member_id: z.string().nullable(),
  program: z.enum(PROGRAMS).nullable(),
  notes: z.string().nullable(),
  created_at: z.string(),
  contact_id: z.uuid(),
  phone: z.string().nullable(),
  phone_valid: z.boolean(),
  package_name: z.string().nullable(),
  start_date: z.string().nullable(),
  end_date: z.string().nullable(),
  /** Only present once the Gold's ID migration is applied. */
  golds_id: z.string().nullable().optional(),
  phone_note: z.string().nullable().optional(),
  /** Only present once the archive migration is applied. Set = deleted (archived). */
  deleted_at: z.string().nullable().optional(),
  /** 'crm' = added in the CRM (new). 'imported' = was already in the system (old). */
  source: z.enum(['crm', 'imported']).optional(),
});

/** Delete or restore several members at once. */
export const archiveMembersSchema = z.object({
  ids: z.array(z.uuid()).min(1, 'Pick at least one member.').max(500, 'Pick 500 members or fewer.'),
});

export type MemberOverview = z.infer<typeof memberOverviewSchema>;
