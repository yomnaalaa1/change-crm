'use server';

import { revalidatePath } from 'next/cache';

import { findContactByPhone, listPackages, type ContactMatch } from '@/features/leads/queries';
import {
  academyProblem,
  confirmPackageSchema,
  createLeadSchema,
  logCallSchema,
  renameLeadSchema,
} from '@/features/leads/schema';
import { getAcademy } from '@/lib/academy-server';
import { needsFollowUp } from '@/lib/lead-statuses';
import { normalizePhone } from '@/lib/phone';
import { packageTotal } from '@/lib/suggestion';
import { createClient } from '@/lib/supabase/server';

const SAVE_ERROR = 'Could not save. Check your internet and try again.';

export type CreateLeadResult =
  | { status: 'created'; leadId: string }
  /** The phone is already used. Yomna decides: open who it is, or add a family member. */
  | { status: 'duplicate'; match: ContactMatch }
  | { status: 'error'; message: string };

export async function createLeadAction(input: unknown): Promise<CreateLeadResult> {
  const parsed = createLeadSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }
  const lead = parsed.data;
  const academy = await getAcademy();

  const problem = academyProblem(lead, academy);
  if (problem !== null) return { status: 'error', message: problem };

  const phone = normalizePhone(lead.phone);
  const hasPhone = lead.phone !== '';

  try {
    // Duplicate check: search by phone first. Yomna decides what to do with a match.
    if (phone.valid && lead.contactId === null) {
      const match = await findContactByPhone(academy, phone.value);
      if (match !== null) return { status: 'duplicate', match };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc('create_lead', {
      p_academy: academy,
      p_name: lead.name,
      p_phone: hasPhone ? phone.value : '',
      p_phone_valid: hasPhone ? phone.valid : false,
      p_phone_note: !hasPhone ? 'No phone yet' : phone.reason,
      p_source: lead.source,
      p_program: academy === 'change' ? lead.program : null,
      p_notes: lead.notes,
      p_contact_id: lead.contactId,
    });
    if (error !== null || typeof data !== 'string') {
      return { status: 'error', message: SAVE_ERROR };
    }

    revalidatePath('/leads');
    return { status: 'created', leadId: data };
  } catch {
    return { status: 'error', message: SAVE_ERROR };
  }
}

export type ActionResult = { ok: true } | { ok: false; message: string };

export async function logCallAction(input: unknown): Promise<ActionResult> {
  const parsed = logCallSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }
  const call = parsed.data;

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc('log_call', {
      p_lead_id: call.leadId,
      p_result: call.result,
      // A closed lead has no next call.
      p_next_date: needsFollowUp(call.result) ? call.nextDate : null,
      p_note: call.note,
    });
    if (error !== null) return { ok: false, message: SAVE_ERROR };
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }

  revalidatePath('/leads');
  revalidatePath(`/leads/${call.leadId}`);
  return { ok: true };
}

/** Add or fix the lead's name, for example when an import only had the phone number. */
export async function renameLeadAction(input: unknown): Promise<ActionResult> {
  const parsed = renameLeadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }
  const { leadId, name } = parsed.data;

  try {
    const academy = await getAcademy();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('leads')
      .update({ name })
      .eq('id', leadId)
      .eq('academy', academy)
      .select('id');
    if (error !== null || data.length === 0) return { ok: false, message: SAVE_ERROR };
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }

  revalidatePath('/leads');
  revalidatePath(`/leads/${leadId}`);
  return { ok: true };
}

/** Yomna accepted (or changed) the suggested package. The price comes from the database. */
export async function confirmPackageAction(input: unknown): Promise<ActionResult> {
  const parsed = confirmPackageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Pick a package.' };
  const { leadId, packageId } = parsed.data;

  try {
    const academy = await getAcademy();
    const pkg = (await listPackages(academy)).find((item) => item.id === packageId && item.sold);
    if (pkg === undefined) return { ok: false, message: 'That package is not available.' };

    const supabase = await createClient();
    const { error } = await supabase.rpc('set_lead_package', {
      p_lead_id: leadId,
      p_package_id: packageId,
      p_expected_egp: packageTotal({
        priceEgp: pkg.price_egp,
        peopleCount: pkg.people_count,
        perPerson: pkg.per_person,
      }),
    });
    if (error !== null) return { ok: false, message: SAVE_ERROR };
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }

  revalidatePath('/leads');
  revalidatePath(`/leads/${leadId}`);
  return { ok: true };
}
