import { ArrowRight, CalendarClock, Hourglass, Wallet, type LucideIcon } from 'lucide-react';
import Link from 'next/link';

import { Avatar } from '@/components/avatar';
import { ErrorState } from '@/components/ui/error-state';
import { listMembers } from '@/features/members/queries';
import type { MemberOverview } from '@/features/members/schema';
import {
  getMonthSummary,
  listPaymentsInMonth,
  type MonthSummary,
  type PaymentRow,
} from '@/features/money/queries';
import { SetTargetDialog } from '@/features/money/set-target-dialog';
import { getAcademy } from '@/lib/academy-server';
import { cn } from '@/lib/cn';
import { cairoDateString, formatDayMonth, formatMonthName, todayInCairo } from '@/lib/dates';
import { formatEGP, targetCoverage } from '@/lib/money';
import { monthOf } from '@/lib/month';

const SET_TARGET_CLASS =
  'inline-flex h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-accent px-[18px] text-[15px] font-bold text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:h-[52px] lg:gap-2.5 lg:px-[26px] lg:text-[16px]';

const ACADEMY_NAMES = { change: 'Change', xfit: 'X Fit' } as const;

function discountEgp(payment: PaymentRow): number {
  return payment.discount_egp ?? 0;
}

function Legend({ label, value, swatch }: { label: string; value: number; swatch: string }) {
  return (
    <div>
      <dt className="flex items-center gap-[7px] text-[13px] font-semibold text-hero-muted">
        <span aria-hidden className={cn('size-3 rounded-[4px]', swatch)} />
        {label}
      </dt>
      <dd className="font-display text-[22px] font-extrabold tabular-nums lg:text-[24px]">
        {formatEGP(value)}
      </dd>
    </div>
  );
}

function Tile({
  icon: Icon,
  tone,
  value,
  title,
  hint,
  href,
}: {
  icon: LucideIcon;
  tone: string;
  value: number;
  title: string;
  hint: string;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span
          className={cn(
            'flex size-11 rotate-[-7deg] items-center justify-center rounded-[15px]',
            tone,
          )}
        >
          <Icon aria-hidden size={22} strokeWidth={2} />
        </span>
        {href !== undefined && <ArrowRight aria-hidden size={18} className="text-ink-muted" />}
      </div>
      <p className="mt-2.5 font-display text-[30px] leading-[1.1] font-extrabold text-ink tabular-nums">
        {formatEGP(value)}
      </p>
      <p className="mt-0.5 font-display text-[15px] font-extrabold text-ink">{title}</p>
      <p className="mt-0.5 text-[12px] leading-[1.35] font-semibold text-ink-muted">{hint}</p>
    </>
  );
  const cls = 'block rounded-[28px] bg-surface p-[18px] shadow-card';
  return href === undefined ? (
    <div className={cls}>{body}</div>
  ) : (
    <Link
      href={href}
      className={cn(
        cls,
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
      )}
    >
      {body}
    </Link>
  );
}

export default async function MoneyPage() {
  const academy = await getAcademy();
  const today = todayInCairo();
  const month = monthOf(today);
  const monthLabel = `${formatMonthName(today)} ${today.slice(0, 4)}`;

  let data: {
    summary: MonthSummary;
    payments: PaymentRow[];
    members: Map<string, MemberOverview>;
  } | null = null;
  try {
    const [summary, payments, members] = await Promise.all([
      getMonthSummary(academy, month, today),
      listPaymentsInMonth(academy, month),
      listMembers(academy),
    ]);
    data = { summary, payments, members: new Map(members.map((member) => [member.id, member])) };
  } catch {
    data = null;
  }

  const summary = data?.summary;
  const coverage =
    summary !== undefined && summary.target !== null
      ? targetCoverage(
          summary.target,
          summary.achieved,
          summary.expectedFromRenewals,
          summary.expectedFromLeads,
        )
      : null;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3 lg:items-end">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink-muted lg:text-[15px]">
            {monthLabel}, {ACADEMY_NAMES[academy]}
          </p>
          <h1 className="font-display text-[30px] leading-[1.1] font-extrabold text-ink lg:text-[40px] lg:tracking-[-0.5px]">
            Money
          </h1>
        </div>
        {summary !== undefined && (
          <SetTargetDialog
            key={`${academy}-${month}`}
            month={month}
            monthLabel={formatMonthName(today)}
            current={summary.target}
            className={SET_TARGET_CLASS}
          />
        )}
      </header>

      {data === null || summary === undefined ? (
        <ErrorState message="Could not load the money numbers. Check your internet and refresh the page." />
      ) : (
        <>
          <section
            aria-label={`${formatMonthName(today)} target`}
            className="relative overflow-hidden rounded-[28px] bg-hero p-5 text-hero-ink lg:rounded-[36px] lg:px-8 lg:py-[26px]"
          >
            <div
              aria-hidden
              className="absolute -top-[100px] -right-[50px] size-[200px] rounded-full bg-hero-decor"
            />
            {summary.target === null || coverage === null ? (
              <div className="relative">
                <p className="text-[14px] font-bold text-hero-muted">
                  {formatMonthName(today)} target
                </p>
                <p className="font-display text-[26px] font-extrabold">No target yet</p>
                <p className="text-[13px] font-semibold text-hero-muted">
                  Set it to see how much of it is covered.
                </p>
              </div>
            ) : (
              <>
                <div className="relative mb-3.5 flex items-baseline justify-between gap-3">
                  <div>
                    <p className="text-[14px] font-bold text-hero-muted">
                      {formatMonthName(today)} target
                    </p>
                    <p className="font-display text-[34px] leading-[1.05] font-extrabold tabular-nums lg:text-[40px]">
                      {formatEGP(summary.target)}{' '}
                      <span className="font-sans text-[16px] font-bold">EGP</span>
                    </p>
                  </div>
                  <p className="text-right text-[15px] font-bold">
                    {coverage.coveredPercent}% covered
                    <br />
                    <span className="text-[13px] font-semibold text-hero-muted">
                      if everything lands
                    </span>
                  </p>
                </div>
                <div
                  role="img"
                  aria-label={`Collected ${formatEGP(summary.achieved)}, expected from renewals ${formatEGP(summary.expectedFromRenewals)}, expected from leads ${formatEGP(summary.expectedFromLeads)}, still needed ${formatEGP(coverage.stillNeeded)}`}
                  className="relative flex h-6 overflow-hidden rounded-full bg-hero-track"
                >
                  <div className="bg-hero-solid" style={{ width: `${coverage.collectedWidth}%` }} />
                  <div
                    className="bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.8)_0_6px,rgba(255,255,255,0.4)_6px_12px)]"
                    style={{ width: `${coverage.renewalsWidth}%` }}
                  />
                  <div className="bg-white/40" style={{ width: `${coverage.leadsWidth}%` }} />
                </div>
                <dl className="relative mt-3.5 flex flex-wrap gap-x-9 gap-y-3">
                  <Legend label="Collected" value={summary.achieved} swatch="bg-hero-solid" />
                  <Legend
                    label="Expected from renewals"
                    value={summary.expectedFromRenewals}
                    swatch="bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.8)_0_3px,transparent_3px_6px)]"
                  />
                  <Legend
                    label="Expected from leads"
                    value={summary.expectedFromLeads}
                    swatch="bg-white/40"
                  />
                  <Legend
                    label="Still needed"
                    value={coverage.stillNeeded}
                    swatch="bg-hero-track outline-[1.5px] outline-hero-muted"
                  />
                </dl>
              </>
            )}
          </section>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
            <Tile
              icon={Wallet}
              tone="bg-lane-call text-lane-call-ink"
              value={summary.achieved}
              title="Collected so far"
              hint="Payments saved this month"
            />
            <Tile
              icon={Hourglass}
              tone="bg-lane-new text-lane-new-ink"
              value={summary.expectedFromLeads}
              title="Expected from leads"
              hint="Good calls, at the suggested package price"
              href="/leads"
            />
            <Tile
              icon={CalendarClock}
              tone="bg-lane-ending text-lane-ending-ink"
              value={summary.expectedFromRenewals}
              title="Expected from renewals"
              hint="Members ending soon, at their renewal price"
              href="/renewals"
            />
          </div>

          <Link
            href="/money/packages"
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-[24px] bg-surface px-5 py-3 shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span>
              <span className="block font-display text-[16px] font-extrabold text-ink">
                Manage packages and prices
              </span>
              <span className="block text-[12px] font-semibold text-ink-muted">
                Set what each package costs and turn it on or off
              </span>
            </span>
            <ArrowRight aria-hidden size={20} className="text-ink-muted" />
          </Link>

          <section aria-label="Payments this month">
            <div className="mx-1.5 mb-2 flex items-baseline justify-between gap-3">
              <h2 className="font-display text-[20px] font-extrabold text-ink">
                Payments this month{' '}
                <span className="font-sans text-[14px] font-bold text-ink-muted">
                  {data.payments.length} {data.payments.length === 1 ? 'payment' : 'payments'}
                </span>
              </h2>
              <p className="text-[14px] font-bold text-ink-muted">
                {formatEGP(summary.achieved)} EGP
              </p>
            </div>

            {data.payments.length === 0 ? (
              <p className="rounded-[24px] bg-surface p-5 text-[14px] font-semibold text-ink-muted shadow-card">
                No payments yet.
              </p>
            ) : (
              <>
                <ul className="flex flex-col gap-2.5 lg:hidden">
                  {data.payments.map((payment) => {
                    const member = data.members.get(payment.person_id);
                    const date = formatDayMonth(cairoDateString(new Date(payment.paid_at)));
                    return (
                      <li
                        key={payment.id}
                        className="flex items-center gap-3 rounded-[24px] bg-surface px-3.5 py-3 shadow-card"
                      >
                        <Avatar name={member?.name ?? 'Member'} seed={payment.person_id} large />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-[15px] font-extrabold text-ink">
                            {member?.name ?? 'Member'}
                          </p>
                          <p className="truncate text-[12px] font-semibold text-ink-muted">
                            {[member?.package_name, payment.method, date]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-display text-[16px] font-extrabold text-ink tabular-nums">
                            {formatEGP(payment.amount_egp)}
                          </p>
                          {discountEgp(payment) > 0 && (
                            <p className="text-[11px] font-bold text-success">
                              -{formatEGP(discountEgp(payment))} discount
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="hidden overflow-x-auto rounded-[30px] bg-surface shadow-card lg:block">
                  <table className="w-full text-left text-sm">
                    <caption className="sr-only">Payments this month</caption>
                    <thead>
                      <tr className="text-xs font-bold tracking-[0.6px] text-ink-muted uppercase">
                        {[
                          'Member',
                          'Package',
                          'Method',
                          'Receipt',
                          'Discount',
                          'Amount',
                          'Date',
                        ].map((heading) => (
                          <th key={heading} scope="col" className="px-3.5 py-3 first:pl-6">
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.payments.map((payment) => {
                        const member = data.members.get(payment.person_id);
                        return (
                          <tr key={payment.id} className="border-t border-line">
                            <td className="h-16 px-3.5 pl-6">
                              <span className="flex items-center gap-3">
                                <Avatar name={member?.name ?? 'Member'} seed={payment.person_id} />
                                <span>
                                  <span className="block font-display text-[15px] font-extrabold whitespace-nowrap text-ink">
                                    {member?.name ?? 'Member'}
                                  </span>
                                  {member?.member_id != null && (
                                    <span className="rounded-[7px] bg-track px-2 py-0.5 text-[11px] font-bold text-ink-muted">
                                      {member.member_id}
                                    </span>
                                  )}
                                </span>
                              </span>
                            </td>
                            <td className="px-3.5 font-semibold whitespace-nowrap text-ink">
                              {member?.package_name ?? '-'}
                            </td>
                            <td className="px-3.5 font-semibold whitespace-nowrap text-ink">
                              {payment.method}
                            </td>
                            <td className="px-3.5 font-semibold whitespace-nowrap text-ink-muted tabular-nums">
                              {payment.receipt_no === null
                                ? '-'
                                : `#${payment.receipt_no.replace(/^#/, '')}`}
                            </td>
                            <td className="px-3.5 font-semibold whitespace-nowrap text-ink tabular-nums">
                              {discountEgp(payment) > 0
                                ? `${formatEGP(discountEgp(payment))} EGP`
                                : '-'}
                            </td>
                            <td className="px-3.5 font-display text-[16px] font-extrabold text-ink tabular-nums">
                              {formatEGP(payment.amount_egp)}
                            </td>
                            <td className="px-3.5 pr-6 font-semibold whitespace-nowrap text-ink-muted">
                              {formatDayMonth(cairoDateString(new Date(payment.paid_at)))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
