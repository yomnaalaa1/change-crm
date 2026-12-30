'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { listPackages } from '@/features/leads/queries';
import {
  createPackageSchema,
  deletePackageSchema,
  setPackageSoldSchema,
  updatePackageSchema,
  type PackageFields,
} from '@/features/packages/schema';
import { getAcademy } from '@/lib/academy-server';
import { createClient } from '@/lib/supabase/server';

const SAVE_ERROR = 'Could not save. Check your internet and try again.';
const UNIQUE_VIOLATION = '23505';
const SORT_STEP = 10;

export type PackageActionResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      /** The package is used, so it can only be hidden. */ inUse?: true;
    };

function firstMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Check the form.';
}

function refresh(): void {
  for (const path of ['/money', '/money/packages', '/members', '/leads', '/renewals']) {
    revalidatePath(path);
  }
}

function row(fields: PackageFields) {
  return {
    name: fields.name,
    price_egp: fields.priceEgp,
    duration: fields.duration === '' ? null : fields.duration,
    people_count: fields.peopleCount,
    per_person: fields.perPerson,
  };
}

const NAME_TAKEN = 'A package with this name already exists.';

export async function createPackageAction(input: unknown): Promise<PackageActionResult> {
  const parsed = createPackageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstMessage(parsed.error) };
  try {
    const academy = await getAcademy();
    const existing = await listPackages(academy);
    // New packages go after the packages on sale and before the old ones kept for history.
    const lastOnSale = existing
      .filter((item) => item.sold)
      .reduce((max, item) => Math.max(max, item.sort_order), 0);
    const sortOrder = lastOnSale + SORT_STEP;
    const supabase = await createClient();
    const { error } = await supabase.from('packages').insert({
      academy,
      ...row(parsed.data),
      sold: parsed.data.sold,
      sort_order: sortOrder,
    });
    if (error !== null) {
      return { ok: false, message: error.code === UNIQUE_VIOLATION ? NAME_TAKEN : SAVE_ERROR };
    }
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }
  refresh();
  return { ok: true };
}

export async function updatePackageAction(input: unknown): Promise<PackageActionResult> {
  const parsed = updatePackageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstMessage(parsed.error) };
  try {
    const academy = await getAcademy();
    const supabase = await createClient();
    const { error } = await supabase
      .from('packages')
      .update({ ...row(parsed.data), sold: parsed.data.sold })
      .eq('id', parsed.data.id)
      .eq('academy', academy);
    if (error !== null) {
      return { ok: false, message: error.code === UNIQUE_VIOLATION ? NAME_TAKEN : SAVE_ERROR };
    }
    // Memberships keep the package name as text. Keep it in step so a renamed package
    // still matches its price and its suggestion.
    const { error: renameError } = await supabase
      .from('memberships')
      .update({ package_name: parsed.data.name })
      .eq('package_id', parsed.data.id)
      .eq('academy', academy);
    if (renameError !== null) return { ok: false, message: SAVE_ERROR };
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }
  refresh();
  return { ok: true };
}

export async function setPackageSoldAction(input: unknown): Promise<PackageActionResult> {
  const parsed = setPackageSoldSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstMessage(parsed.error) };
  try {
    const academy = await getAcademy();
    const supabase = await createClient();
    const { error } = await supabase
      .from('packages')
      .update({ sold: parsed.data.sold })
      .eq('id', parsed.data.id)
      .eq('academy', academy);
    if (error !== null) return { ok: false, message: SAVE_ERROR };
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }
  refresh();
  return { ok: true };
}

/** Deletes only a package nobody uses. Otherwise tells the app to offer "Hide" instead. */
export async function deletePackageAction(input: unknown): Promise<PackageActionResult> {
  const parsed = deletePackageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstMessage(parsed.error) };
  try {
    const academy = await getAcademy();
    const owned = (await listPackages(academy)).some((item) => item.id === parsed.data.id);
    if (!owned) return { ok: false, message: 'That package was not found.' };
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('delete_package_if_unused', {
      p_id: parsed.data.id,
    });
    if (error !== null) return { ok: false, message: SAVE_ERROR };
    if (data !== true) {
      return {
        ok: false,
        inUse: true,
        message: 'Members or leads use this package, so it cannot be deleted. Hide it instead.',
      };
    }
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }
  refresh();
  return { ok: true };
}
