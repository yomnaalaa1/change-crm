import { z } from 'zod';

import { listLeads, listPackages, toPackageInfo } from '@/features/leads/queries';
import { listMembers } from '@/features/members/queries';
import { paymentRowSchema, targetRowSchema } from '@/features/money/schema';
import { addDays } from '@/lib/dates';
import type { Academy } from '@/lib/ids';
import {
  isRenewalDueInMonth,
  monthStart,
  nextMonthStart,
  sumExpectedFromLeads,
  sumPaymentsInMonth,
} from '@/lib/month';
import { packageTotal } from '@/lib/suggestion';
import { fetchAllRows } from '@/lib/supabase/fetch-all';
import { createClient } from '@/lib/supabase/server';

const LOAD_ERROR = 'Could not load the data. Check your internet and try again.';

export type PaymentRow = z.infer<typeof paymentRowSchema>;

/** Payments of a Cairo month. Fetches a day either side, then the exact filter happens in code. */
export async function listPaymentsInMonth(academy: Academy, month: string): Promise<PaymentRow[]> {
  const supabase = await createClient();
  const from = `${addDays(monthStart(month), -1)}T00:00:00Z`;
  const to = `${addDays(nextMonthStart(month), 1)}T00:00:00Z`;
  const { rows, failed } = await fetchAllRows(
    (start, end) =>
      supabase
        .from('payments')
        .select('id,amount_egp,method,receipt_no,paid_at,person_id,list_price_egp,discount_egp')
        .eq('academy', academy)
        .gte('paid_at', from)
        .lt('paid_at', to)
        .order('paid_at', { ascending: false })
        .order('id', { ascending: false })
        .range(start, end),
    5000,
  );
  if (failed) throw new Error(LOAD_ERROR);
  return z
    .array(paymentRowSchema)
    .parse(rows)
    .filter((payment) => sumPaymentsInMonth([payment], month) > 0);
}

export async function getTarget(academy: Academy, month: string): Promise<number | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('targets')
    .select('amount_egp')
    .eq('academy', academy)
    .eq('month', monthStart(month))
    .maybeSingle();
  if (error !== null) throw new Error(LOAD_ERROR);
  return data === null ? null : targetRowSchema.parse(data).amount_egp;
}

export interface MonthSummary {
  target: number | null;
  achieved: number;
  expected: number;
  /** The expected money, split so Yomna can see where it comes from. */
  expectedFromLeads: number;
  expectedFromRenewals: number;
}

/** Target, achieved and expected for one month (docs/DOMAIN.md, Money). */
export async function getMonthSummary(
  academy: Academy,
  month: string,
  today: string,
): Promise<MonthSummary> {
  const [target, payments, leads, members, packages] = await Promise.all([
    getTarget(academy, month),
    listPaymentsInMonth(academy, month),
    listLeads(academy),
    listMembers(academy),
    listPackages(academy),
  ]);

  const priceByName = new Map(
    packages.map((item) => [item.name, packageTotal(toPackageInfo(item))]),
  );
  const expectedFromLeads = sumExpectedFromLeads(leads);
  const expectedFromRenewals = members
    .filter(
      (member) => member.end_date !== null && isRenewalDueInMonth(member.end_date, month, today),
    )
    .reduce((total, member) => total + (priceByName.get(member.package_name ?? '') ?? 0), 0);

  return {
    target,
    achieved: sumPaymentsInMonth(payments, month),
    expected: expectedFromLeads + expectedFromRenewals,
    expectedFromLeads,
    expectedFromRenewals,
  };
}
