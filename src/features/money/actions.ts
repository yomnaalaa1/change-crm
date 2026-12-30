'use server';

import { revalidatePath } from 'next/cache';

import { listPackages, toPackageInfo } from '@/features/leads/queries';
import { recordSaleSchema, setTargetSchema } from '@/features/money/schema';
import { getAcademy } from '@/lib/academy-server';
import { addPackageDuration } from '@/lib/dates';
import { discountFromPaid } from '@/lib/discount';
import { monthStart } from '@/lib/month';
import { packageTotal } from '@/lib/suggestion';
import { createClient } from '@/lib/supabase/server';

const SAVE_ERROR = 'Could not save. Check your internet and try again.';
const UNIQUE_VIOLATION = '23505';

function saleErrorMessage(error: { code?: string; message?: string }): string {
  if (error.code === UNIQUE_VIOLATION) return 'This receipt number was already used.';
  if (error.message?.includes('Duplicate payment') === true) {
    return 'This payment was just saved. Check the member before saving it again.';
  }
  return SAVE_ERROR;
}

export type ActionResult = { ok: true } | { ok: false; message: string };

export async function setTargetAction(input: unknown): Promise<ActionResult> {
  const parsed = setTargetSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }
  try {
    const academy = await getAcademy();
    const supabase = await createClient();
    const { error } = await supabase
      .from('targets')
      .upsert(
        { academy, month: monthStart(parsed.data.month), amount_egp: parsed.data.amountEgp },
        { onConflict: 'academy,month' },
      );
    if (error !== null) return { ok: false, message: SAVE_ERROR };
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }
  revalidatePath('/money');
  revalidatePath('/');
  return { ok: true };
}

/** A renewal or a first package: new membership + payment, saved together. */
export async function recordSaleAction(input: unknown): Promise<ActionResult> {
  const parsed = recordSaleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }
  const sale = parsed.data;

  try {
    const academy = await getAcademy();
    const pkg = (await listPackages(academy)).find(
      (item) => item.id === sale.packageId && item.sold,
    );
    if (pkg === undefined) return { ok: false, message: 'That package is not available.' };
    // The end date comes from the package, never from the browser.
    const end =
      pkg.duration === null ? sale.startDate : addPackageDuration(sale.startDate, pkg.duration);

    // List price and discount come from the package row, never from the browser.
    const listPrice = packageTotal(toPackageInfo(pkg));

    const supabase = await createClient();
    const { error } = await supabase.rpc('record_sale', {
      p_list_price_egp: listPrice,
      p_discount_egp: discountFromPaid(listPrice, sale.amountEgp).egp,
      p_person_id: sale.personId,
      p_package_id: sale.packageId,
      p_start: sale.startDate,
      p_end: end,
      p_amount_egp: sale.amountEgp,
      p_method: sale.method,
      p_receipt_no: sale.receiptNo,
    });
    if (error !== null) {
      return {
        ok: false,
        message: saleErrorMessage(error),
      };
    }
  } catch {
    return { ok: false, message: SAVE_ERROR };
  }

  revalidatePath('/members');
  revalidatePath('/renewals');
  revalidatePath('/money');
  revalidatePath('/');
  revalidatePath(`/members/${sale.personId}`);
  return { ok: true };
}
