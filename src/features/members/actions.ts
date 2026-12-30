'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import {
  findContactByPhone,
  listPackages,
  toPackageInfo,
  type ContactMatch,
} from '@/features/leads/queries';
import { findIdUse, idTakenMessage, suggestMemberId } from '@/features/members/queries';
import {
  archiveMembersSchema,
  createMemberSchema,
  updateMemberSchema,
} from '@/features/members/schema';
import { getAcademy } from '@/lib/academy-server';
import { addPackageDuration, todayInCairo } from '@/lib/dates';
import { discountFromPaid } from '@/lib/discount';
import { isValidManualId, manualIdHint } from '@/lib/ids';
import { normalizePhone } from '@/lib/phone';
import { packageTotal } from '@/lib/suggestion';
import { createClient } from '@/lib/supabase/server';

const SAVE_ERROR = 'Could not save. Check your internet and try again.';
const UNIQUE_VIOLATION = '23505';

export type CreateMemberResult =
  | { status: 'created'; personId: string }
  | { status: 'duplicate'; match: ContactMatch }
  /** The suggested ID moved on (someone else took it). Show the new one. */
  | { status: 'id-changed'; suggestedId: string }
  | { status: 'error'; message: string };

export async function createMemberAction(input: unknown): Promise<CreateMemberResult> {
  const parsed = createMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }
  const member = parsed.data;
  const academy = await getAcademy();

  if (academy === 'xfit' && member.program !== null) {
    return { status: 'error', message: 'X Fit has no programs.' };
  }

  const phone = normalizePhone(member.phone);
  const hasPhone = member.phone !== '';

  try {
    // 1. The ID is either the suggested one Yomna confirmed (it must still be the next one),
    //    or one she typed herself (right format, never used before).
    const memberId = member.manualId ? member.memberId.toLowerCase() : member.memberId;
    if (member.manualId) {
      if (!isValidManualId(academy, memberId)) {
        return { status: 'error', message: manualIdHint(academy) };
      }
    } else {
      const suggested = await suggestMemberId(academy);
      if (suggested !== memberId) return { status: 'id-changed', suggestedId: suggested };
    }
    const taken = await findIdUse(academy, memberId);
    if (taken !== null) {
      return { status: 'error', message: idTakenMessage(memberId, taken) };
    }

    // 2. Duplicate check by phone. Yomna decides what to do with a match.
    if (phone.valid && member.contactId === null) {
      const match = await findContactByPhone(academy, phone.value);
      if (match !== null) return { status: 'duplicate', match };
    }

    // 3. Optional first membership. The end date comes from the package, never the browser.
    let packageId: string | null = null;
    let start: string | null = null;
    let end: string | null = null;
    let listPrice: number | null = null;
    if (member.packageId !== null) {
      if (member.payment === null) {
        return { status: 'error', message: 'Type the amount paid and pick how they paid.' };
      }
      const pkg = (await listPackages(academy)).find(
        (item) => item.id === member.packageId && item.sold,
      );
      if (pkg === undefined) return { status: 'error', message: 'That package is not available.' };
      packageId = pkg.id;
      start = member.startDate ?? todayInCairo();
      end = pkg.duration === null ? start : addPackageDuration(start, pkg.duration);
      // List price and discount come from the package row, never from the browser.
      listPrice = packageTotal(toPackageInfo(pkg));
    }
    const payment = member.packageId === null ? null : member.payment;

    const supabase = await createClient();
    const { data, error } = await supabase.rpc('create_member', {
      p_academy: academy,
      p_name: member.name,
      p_phone: hasPhone ? phone.value : '',
      p_phone_valid: hasPhone ? phone.valid : false,
      p_phone_note: hasPhone ? phone.reason : 'No phone yet',
      p_program: academy === 'change' ? member.program : null,
      p_member_id: memberId,
      p_contact_id: member.contactId,
      p_package_id: packageId,
      p_start: start,
      p_end: end,
      ...(payment !== null && listPrice !== null
        ? {
            p_amount_egp: payment.amountEgp,
            p_method: payment.method,
            p_receipt_no: payment.receiptNo,
            p_list_price_egp: listPrice,
            p_discount_egp: discountFromPaid(listPrice, payment.amountEgp).egp,
          }
        : {}),
    });
    if (error?.code === UNIQUE_VIOLATION) {
      return { status: 'error', message: 'This receipt number was already used.' };
    }
    if (error?.message.includes('Duplicate payment') === true) {
      return { status: 'error', message: 'This payment was just saved. Check the member first.' };
    }
    if (error !== null || typeof data !== 'string') {
      return { status: 'error', message: SAVE_ERROR };
    }

    revalidatePath('/members');
    revalidatePath('/money');
    revalidatePath('/');
    return { status: 'created', personId: data };
  } catch {
    return { status: 'error', message: SAVE_ERROR };
  }
}

export type FixPhoneResult = { ok: true } | { ok: false; message: string };

const fixPhoneSchema = z.object({
  contactId: z.uuid(),
  phone: z
    .string()
    .trim()
    .min(1, 'Type the phone number.')
    .max(40, 'The phone number is too long.'),
});

/** Yomna fixes a phone that was flagged "needs checking". The number is cleaned on the server. */
export async function fixPhoneAction(input: unknown): Promise<FixPhoneResult> {
  const parsed = fixPhoneSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Check the phone number.' };
  }
  const phone = normalizePhone(parsed.data.phone);
  if (!phone.valid) {
    return { ok: false, message: phone.reason ?? 'This phone number does not look right.' };
  }

  try {
    const academy = await getAcademy();
    const existing = await findContactByPhone(academy, phone.value);
    if (existing !== null && existing.contactId !== parsed.data.contactId) {
      const who = existing.people.map((person) => person.name).join(', ');
      return {
        ok: false,
        message: `This phone already belongs to ${who === '' ? 'another contact' : who}.`,
      };
    }
    const supabase = await createClient();
    const { error } = await supabase
      .from('contacts')
      .update({ phone: phone.value, phone_valid: true, phone_note: null })
      .eq('id', parsed.data.contactId)
      .eq('academy', academy);
    if (error !== null) return { ok: false, message: SAVE_ERROR };
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }

  revalidatePath('/members');
  return { ok: true };
}

export type UpdateMemberResult = { ok: true } | { ok: false; message: string };

/** Edit name, phone and program. The ID and the membership dates are not touched. */
export async function updateMemberAction(input: unknown): Promise<UpdateMemberResult> {
  const parsed = updateMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }
  const { personId, contactId, name, program, membership } = parsed.data;
  const phone = normalizePhone(parsed.data.phone);
  const hasPhone = parsed.data.phone !== '';

  try {
    const academy = await getAcademy();
    if (academy === 'xfit' && program !== null) {
      return { ok: false, message: 'X Fit has no programs.' };
    }

    // A wrong or missing phone must not stop Yomna from editing the name or the membership.
    const existing = phone.valid ? await findContactByPhone(academy, phone.value) : null;
    if (existing !== null && existing.contactId !== contactId) {
      const who = existing.people.map((person) => person.name).join(', ');
      return {
        ok: false,
        message: `This phone already belongs to ${who === '' ? 'another contact' : who}.`,
      };
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from('people')
      .update({ full_name: name, program: academy === 'change' ? program : null })
      .eq('id', personId)
      .eq('academy', academy)
      .eq('contact_id', contactId)
      .select('id');
    if (error !== null || data.length === 0) return { ok: false, message: SAVE_ERROR };

    // The phone belongs to the family contact, so brothers and sisters share the change.
    // An empty phone leaves it as it is. A wrong one is kept but marked "needs checking".
    if (hasPhone) {
      const { error: phoneError } = await supabase
        .from('contacts')
        .update({
          phone: phone.value,
          phone_valid: phone.valid,
          phone_note: phone.valid ? null : phone.reason,
        })
        .eq('id', contactId)
        .eq('academy', academy);
      if (phoneError !== null) return { ok: false, message: SAVE_ERROR };
    }

    if (membership !== null) {
      // Only the latest membership is edited. Older ones are history.
      const { data: latest, error: latestError } = await supabase
        .from('memberships')
        .select('id')
        .eq('person_id', personId)
        .eq('academy', academy)
        .order('end_date', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (latestError !== null) return { ok: false, message: SAVE_ERROR };
      if (latest === null) return { ok: false, message: 'This member has no membership to edit.' };

      const changes: {
        start_date: string;
        end_date: string;
        package_id?: string;
        package_name?: string;
      } = { start_date: membership.startDate, end_date: membership.endDate };
      if (membership.packageId !== null) {
        const pkg = (await listPackages(academy)).find((item) => item.id === membership.packageId);
        if (pkg === undefined) return { ok: false, message: 'That package is not available.' };
        changes.package_id = pkg.id;
        changes.package_name = pkg.name;
      }
      const { error: membershipError } = await supabase
        .from('memberships')
        .update(changes)
        .eq('id', latest.id)
        .eq('academy', academy);
      if (membershipError !== null) return { ok: false, message: SAVE_ERROR };
    }
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }

  revalidatePath('/members');
  revalidatePath(`/members/${personId}`);
  return { ok: true };
}

export type AssignIdResult =
  | { status: 'saved' }
  /** The suggested ID moved on (someone else took it). Show the new one. */
  | { status: 'id-changed'; suggestedId: string }
  | { status: 'error'; message: string };

const assignIdSchema = z.object({
  personId: z.uuid(),
  memberId: z.string().trim().min(1, 'Confirm the ID first.').max(20),
  /** True when Yomna typed the ID herself instead of confirming the suggestion. */
  manual: z.boolean().default(false),
});

/**
 * Give an ID to a member who has none. Either the suggested ID Yomna confirmed (only if it is
 * still the next one), or an ID she typed herself. A typed ID must have the right format and
 * must never have been used before: the database refuses a reused ID.
 */
export async function assignMemberIdAction(input: unknown): Promise<AssignIdResult> {
  const parsed = assignIdSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Confirm the ID first.' };
  }
  const { personId, manual } = parsed.data;
  const memberId = manual ? parsed.data.memberId.toLowerCase() : parsed.data.memberId;

  try {
    const academy = await getAcademy();
    if (manual) {
      if (!isValidManualId(academy, memberId)) {
        return { status: 'error', message: manualIdHint(academy) };
      }
    } else {
      const suggested = await suggestMemberId(academy);
      if (suggested !== memberId) return { status: 'id-changed', suggestedId: suggested };
    }

    const taken = await findIdUse(academy, memberId);
    if (taken !== null && taken.personId !== personId) {
      return { status: 'error', message: idTakenMessage(memberId, taken) };
    }

    const supabase = await createClient();
    // Only a member who has no ID yet can get one. The database also refuses a reused ID.
    const { data, error } = await supabase
      .from('people')
      .update({ member_id: memberId })
      .eq('id', personId)
      .eq('academy', academy)
      .is('member_id', null)
      .select('id');
    if (error !== null) {
      return {
        status: 'error',
        message:
          error.code === '23505' ? 'This ID was already used and can never be reused.' : SAVE_ERROR,
      };
    }
    if (data.length === 0) return { status: 'error', message: 'This member already has an ID.' };
  } catch {
    return { status: 'error', message: SAVE_ERROR };
  }

  revalidatePath('/members');
  revalidatePath(`/members/${personId}`);
  return { status: 'saved' };
}

export type ArchiveMembersResult = { ok: true; count: number } | { ok: false; message: string };

async function setArchived(input: unknown, archived: boolean): Promise<ArchiveMembersResult> {
  const parsed = archiveMembersSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Pick the members.' };
  }
  try {
    const academy = await getAcademy();
    const supabase = await createClient();
    // Nothing is removed. Only the "deleted" mark changes, so the ID stays used.
    const { data, error } = await supabase
      .from('people')
      .update({ deleted_at: archived ? new Date().toISOString() : null })
      .in('id', parsed.data.ids)
      .eq('academy', academy)
      .select('id');
    if (error !== null) return { ok: false, message: SAVE_ERROR };
    if (data.length === 0) return { ok: false, message: 'No member was changed.' };
    revalidatePath('/members');
    return { ok: true, count: data.length };
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }
}

/** "Delete" = hide. The member, their ID and their history stay and can be restored. */
export async function archiveMembersAction(input: unknown): Promise<ArchiveMembersResult> {
  return setArchived(input, true);
}

export async function restoreMembersAction(input: unknown): Promise<ArchiveMembersResult> {
  return setArchived(input, false);
}
