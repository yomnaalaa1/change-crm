import Link from 'next/link';

import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { StatTile } from '@/components/ui/stat-tile';
import { TargetCard } from '@/components/ui/target-card';
import { setTargetAction } from '@/features/money/actions';
import {
  getMonthSummary,
  listPaymentsInMonth,
  type MonthSummary,
  type PaymentRow,
} from '@/features/money/queries';
import { SetTargetForm } from '@/features/money/set-target-form';
import { getAcademy } from '@/lib/academy-server';
import { cairoDateString, formatDateLong, todayInCairo } from '@/lib/dates';
import { discountFromPaid } from '@/lib/discount';
import { formatEGP } from '@/lib/money';
import { monthOf } from '@/lib/month';

function discountLabel(payment: PaymentRow): string | null {
  const discount = payment.discount_egp ?? 0;
  const list = payment.list_price_egp ?? 0;
  if (discount <= 0 || list <= 0) return null;
  const { percent } = discountFromPaid(list, list - discount);
  return `${percent}% off (${formatEGP(discount)} EGP)`;
}

export default async function MoneyPage() {
  const academy = await getAcademy();
  const today = todayInCairo();
  const month = monthOf(today);

  let data: { summary: MonthSummary; payments: PaymentRow[] } | null = null;
  try {
    const [summary, payments] = await Promise.all([
      getMonthSummary(academy, month, today),
      listPaymentsInMonth(academy, month),
    ]);
    data = { summary, payments };
  } catch {
    data = null;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">Money</h1>
      {data === null ? (
        <ErrorState message="Could not load the money numbers. Check your internet and refresh the page." />
      ) : (
        <>
          {data.summary.target === null ? (
            <Card>
              <p className="text-sm font-semibold text-ink-muted">
                No target for this month yet. Set it below.
              </p>
            </Card>
          ) : (
            <TargetCard
              target={data.summary.target}
              achieved={data.summary.achieved}
              expected={data.summary.expected}
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <StatTile
              label="Expected from leads"
              value={formatEGP(data.summary.expectedFromLeads)}
            />
            <StatTile
              label="Expected from renewals"
              value={formatEGP(data.summary.expectedFromRenewals)}
            />
          </div>

          <Link
            href="/money/packages"
            className="flex min-h-11 items-center justify-between rounded-card border border-line bg-surface p-4 text-base font-extrabold text-ink"
          >
            Manage packages and prices
            <span aria-hidden="true">›</span>
          </Link>

          <Card>
            <SetTargetForm
              key={`${academy}-${month}`}
              month={month}
              current={data.summary.target}
              action={setTargetAction}
            />
          </Card>

          <Card>
            <h2 className="mb-2 text-base font-extrabold text-ink">Payments this month</h2>
            {data.payments.length === 0 ? (
              <p className="text-sm font-medium text-ink-muted">No payments yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.payments.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-2 py-2">
                    <div>
                      <p className="text-sm font-bold text-ink tabular-nums">
                        {formatEGP(payment.amount_egp)} EGP
                      </p>
                      <p className="text-xs font-medium text-ink-muted">
                        {payment.method}
                        {payment.receipt_no !== null && ` · ${payment.receipt_no}`}
                      </p>
                      {discountLabel(payment) !== null && (
                        <p className="text-xs font-semibold text-success">
                          {discountLabel(payment)}
                        </p>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-ink-muted">
                      {formatDateLong(cairoDateString(new Date(payment.paid_at)))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
