import { z } from 'zod';

import { isValidDateString } from '@/lib/dates';
import type { Academy } from '@/lib/ids';
import { CALL_RESULTS, LEAD_STATUSES, needsFollowUp } from '@/lib/lead-statuses';

export const LEAD_SOURCES = ['Meta ad', 'Walk-in', 'Referral', 'Guest/Tour', 'Manual'] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

/** Sources Yomna can pick by hand, plus the two the system sets itself (import and WhatsApp). */
export const STORED_LEAD_SOURCES = [...LEAD_SOURCES, 'WhatsApp auto', 'Import'] as const;
export type StoredLeadSource = (typeof STORED_LEAD_SOURCES)[number];

export const PROGRAMS = ['Ladies', 'Juniors', 'Mixed'] as const;
export type Program = (typeof PROGRAMS)[number];

const dateString = z
  .string()
  .refine((value) => isValidDateString(value), { message: 'Pick a valid date.' });

// ---------------------------------------------------------------- what the forms send

const leadName = z.string().trim().min(1, 'Type the name.').max(120, 'The name is too long.');

export const renameLeadSchema = z.object({
  leadId: z.uuid(),
  name: leadName,
});

export const createLeadSchema = z.object({
  name: leadName,
  /** Any way of writing the phone. It is cleaned on the server. Can be empty. */
  phone: z.string().trim().max(40, 'The phone number is too long.'),
  source: z.enum(LEAD_SOURCES),
  program: z.enum(PROGRAMS).nullable(),
  notes: z.string().trim().max(1000, 'The note is too long.'),
  /** Set when Yomna chose to add this lead to an existing family contact (same phone). */
  contactId: z.uuid().nullable(),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;

/** Rules that depend on the academy. Returns a plain-English problem, or null. */
export function academyProblem(
  input: Pick<CreateLeadInput, 'program' | 'source'>,
  academy: Academy,
): string | null {
  if (academy === 'xfit' && input.program !== null) {
    return 'X Fit has no programs.';
  }
  if (academy === 'change' && input.source === 'Guest/Tour') {
    return 'Guest / tour is only for X Fit.';
  }
  return null;
}

export const logCallSchema = z
  .object({
    leadId: z.uuid(),
    result: z.enum(CALL_RESULTS),
    nextDate: dateString.nullable(),
    note: z.string().trim().max(1000, 'The note is too long.'),
  })
  .superRefine((value, context) => {
    if (needsFollowUp(value.result) && value.nextDate === null) {
      context.addIssue({ code: 'custom', path: ['nextDate'], message: 'Pick the next call date.' });
    }
  });

export type LogCallInput = z.infer<typeof logCallSchema>;

export const confirmPackageSchema = z.object({
  leadId: z.uuid(),
  packageId: z.uuid(),
});

export type ConfirmPackageInput = z.infer<typeof confirmPackageSchema>;

// ---------------------------------------------------------------- what the database returns

export const leadOverviewSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  status: z.enum(LEAD_STATUSES),
  source: z.enum(STORED_LEAD_SOURCES),
  program: z.enum(PROGRAMS).nullable(),
  expected_egp: z.number().int(),
  next_follow_up: z.string().nullable(),
  notes: z.string().nullable(),
  created_at: z.string(),
  person_id: z.uuid().nullable(),
  contact_id: z.uuid(),
  phone: z.string().nullable(),
  phone_valid: z.boolean(),
  package_id: z.uuid().nullable(),
  package_name: z.string().nullable(),
  package_price_egp: z.number().int().nullable(),
});

export const packageRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  price_egp: z.number().int(),
  duration: z.string().nullable(),
  people_count: z.number().int(),
  per_person: z.boolean(),
  sold: z.boolean(),
  sort_order: z.number().int(),
});

export const timelineRowSchema = z.object({
  id: z.uuid(),
  kind: z.string(),
  title: z.string(),
  note: z.string().nullable(),
  occurred_at: z.string(),
});

export const popularityRowSchema = z.object({
  package_name: z.string(),
  purchases: z.number(),
});

export const membershipRowSchema = z.object({
  package_name: z.string(),
  end_date: z.string(),
});

export const personRowSchema = z.object({
  id: z.uuid(),
  full_name: z.string(),
  member_id: z.string().nullable(),
});

export type LeadOverview = z.infer<typeof leadOverviewSchema>;
export type PackageRow = z.infer<typeof packageRowSchema>;
export type TimelineRow = z.infer<typeof timelineRowSchema>;
