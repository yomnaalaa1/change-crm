import { Calendar, PhoneCall, RefreshCw, Sparkle } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { SignOutButton } from '@/components/sign-out-button';
import { TodayLane } from '@/components/today-lane';
import { PersonRow } from '@/components/today-row';
import { EmptyState } from '@/components/ui/empty-state';
import type { LeadOverview } from '@/features/leads/schema';
import { callRows, type PreviewRow } from '@/features/today/preview';
import { formatEGP, targetProgress } from '@/lib/money';

export interface TodayData {
  academyLabel: string;
  /** null = no target set for this month yet. */
  target: number | null;
  achieved: number;
  expected: number;
  callsDue: readonly LeadOverview[];
  newLeads: number;
  endingThisWeek: number;
  recover: number;
  /** Optional extras filled by the Today page (kept optional for focused tests). */
  today?: string;
  dateLabel?: string;
  monthLabel?: string;
  greeting?: string;
  newLeadItems?: readonly PreviewRow[];
  endingItems?: readonly PreviewRow[];
  recoverItems?: readonly PreviewRow[];
}

const PREVIEW_LIMIT = 3;

function PhoneStat({
  value,
  label,
  active = false,
}: {
  value: number;
  label: string;
  active?: boolean;
}) {
  return (
    <div
      className={
        active
          ? 'flex-1 rounded-[20px] bg-hero py-2 text-center text-hero-ink'
          : 'flex-1 rounded-[20px] py-2 text-center text-ink'
      }
    >
      <div className="font-display text-[20px] leading-[1.1] font-extrabold tabular-nums">
        {value}
      </div>
      <div className={active ? 'text-[12px] font-bold' : 'text-[12px] font-bold text-ink-muted'}>
        {label}
      </div>
    </div>
  );
}

/** Today: monthly target, the four lanes on laptop, the call list on the phone. */
export function TodayView({
  data,
  phoneSwitch,
}: {
  data: TodayData;
  /** The academy switch shown under the phone header (passed by the page). */
  phoneSwitch?: ReactNode;
}) {
  const progress =
    data.target === null ? null : targetProgress(data.target, data.achieved, data.expected);
  const callList = callRows(data.callsDue, data.today);
  const callPreview = callList.slice(0, PREVIEW_LIMIT);
  const newPreview = (data.newLeadItems ?? []).slice(0, PREVIEW_LIMIT);
  const endingPreview = (data.endingItems ?? []).slice(0, PREVIEW_LIMIT);
  const recoverPreview = (data.recoverItems ?? []).slice(0, PREVIEW_LIMIT);

  return (
    <div className="text-ink">
      <h1 className="sr-only">Today · {data.academyLabel}</h1>

      <header className="flex items-start justify-between gap-3 lg:items-end">
        <div className="min-w-0">
          {data.dateLabel !== undefined && (
            <p className="text-[13px] font-semibold text-ink-muted lg:text-[15px]">
              {data.dateLabel}
            </p>
          )}
          {data.greeting !== undefined && (
            <p className="font-display text-[26px] leading-tight font-extrabold tracking-[-0.2px] text-ink lg:text-[40px] lg:tracking-[-0.5px]">
              {data.greeting}
            </p>
          )}
        </div>
        <div className="lg:hidden">
          <SignOutButton variant="icon" />
        </div>
      </header>

      {phoneSwitch !== undefined && <div className="mt-3 mb-3 lg:hidden">{phoneSwitch}</div>}

      {progress === null || data.target === null ? (
        <section className="relative overflow-hidden rounded-[28px] bg-hero px-[18px] py-4 text-hero-ink lg:mt-5 lg:rounded-[36px] lg:px-8 lg:py-6">
          <span
            aria-hidden
            className="pointer-events-none absolute -top-[50px] -right-[30px] size-[120px] rounded-full bg-hero-decor lg:-top-[110px] lg:-right-[60px] lg:size-[220px]"
          />
          <p className="relative font-display text-[28px] leading-none font-extrabold tabular-nums lg:text-[40px]">
            {formatEGP(data.achieved)}
          </p>
          <p className="relative mt-2 text-[13px] font-semibold text-hero-muted lg:text-[14px]">
            No target for this month yet.
          </p>
          <Link
            href="/money"
            className="relative mt-3 inline-flex h-10 items-center justify-center rounded-full bg-accent px-5 text-[14px] font-bold text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Set the target
          </Link>
        </section>
      ) : (
        <section
          aria-label="Monthly target"
          className="relative flex flex-col overflow-hidden rounded-[28px] bg-hero px-[18px] py-4 text-hero-ink lg:mt-5 lg:flex-row lg:items-center lg:gap-9 lg:rounded-[36px] lg:px-8 lg:py-6"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute -top-[50px] -right-[30px] size-[120px] rounded-full bg-hero-decor lg:-top-[110px] lg:-right-[60px] lg:size-[220px]"
          />

          <div className="relative lg:w-[250px]">
            {data.monthLabel !== undefined && (
              <p className="hidden text-[14px] font-bold text-hero-muted lg:block">
                {data.monthLabel}
              </p>
            )}
            <div className="flex items-baseline justify-between gap-2 lg:block">
              <p className="font-display text-[28px] leading-none font-extrabold tabular-nums lg:mt-1 lg:text-[40px] lg:leading-[1.05]">
                {formatEGP(data.achieved)}
              </p>
              <p className="text-[13px] font-semibold text-hero-muted lg:mt-0.5 lg:text-[14px]">
                <span className="hidden lg:inline">collected </span>of {formatEGP(data.target)} EGP
              </p>
            </div>
          </div>

          <div className="relative mt-2 flex-1 lg:mt-0">
            <div className="flex h-[14px] overflow-hidden rounded-full bg-hero-track lg:h-[22px]">
              <div
                className="bg-hero-solid"
                style={{ width: `${String(progress.barAchievedPercent)}%` }}
              />
              <div
                className="bar-stripes"
                style={{ width: `${String(progress.barExpectedPercent)}%` }}
              />
            </div>
            <p className="mt-2 hidden text-[13px] font-semibold text-hero-muted lg:block">
              {progress.gap >= 0
                ? `${formatEGP(progress.gap)} EGP still needed.`
                : `${formatEGP(-progress.gap)} EGP ahead of the target.`}{' '}
              Solid is collected, striped is expected.
            </p>
          </div>

          <div className="relative hidden gap-6 lg:flex">
            <div className="min-w-[110px]">
              <p className="text-[13px] font-semibold text-hero-muted">Expected</p>
              <p className="font-display text-[24px] font-extrabold tabular-nums">
                {formatEGP(data.expected)}
              </p>
            </div>
            <div className="min-w-[110px]">
              <p className="text-[13px] font-semibold text-hero-muted">
                {progress.gap >= 0 ? 'Still needed' : 'Ahead by'}
              </p>
              <p className="font-display text-[24px] font-extrabold tabular-nums">
                {formatEGP(Math.abs(progress.gap))}
              </p>
            </div>
          </div>
        </section>
      )}

      <div className="mt-5 hidden gap-4 lg:grid lg:grid-cols-4">
        <TodayLane
          title="Call today"
          subtitle="Due now, oldest first"
          count={data.callsDue.length}
          icon={PhoneCall}
          tone="bg-lane-call text-lane-call-ink"
          rows={callPreview}
          href="/leads?sort=call"
          emptyText="Nothing due right now"
        />
        <TodayLane
          title="New leads"
          subtitle="Nobody has called yet"
          count={data.newLeads}
          icon={Sparkle}
          tone="bg-lane-new text-lane-new-ink"
          rows={newPreview}
          href="/leads?status=New"
          emptyText="No new leads right now"
        />
        <TodayLane
          title="Ending this week"
          subtitle="Memberships to renew"
          count={data.endingThisWeek}
          icon={Calendar}
          tone="bg-lane-ending text-lane-ending-ink"
          rows={endingPreview}
          href="/renewals"
          emptyText="Nobody ends in the next 7 days"
        />
        <TodayLane
          title="Recover"
          subtitle="Inactive, worth a call"
          count={data.recover}
          icon={RefreshCw}
          tone="bg-lane-recover text-lane-recover-ink"
          rows={recoverPreview}
          href="/renewals?tab=recover"
          emptyText="Nobody to win back"
        />
      </div>

      <div className="mt-3.5 mb-3 flex gap-1 rounded-[26px] bg-surface p-[5px] shadow-card lg:hidden">
        <PhoneStat value={data.callsDue.length} label="Call" active />
        <PhoneStat value={data.newLeads} label="New" />
        <PhoneStat value={data.endingThisWeek} label="Ending" />
        <PhoneStat value={data.recover} label="Recover" />
      </div>

      <section aria-labelledby="call-today-heading" className="lg:hidden">
        <div className="mb-2 flex items-baseline justify-between px-1">
          <h2 id="call-today-heading" className="font-display text-[18px] font-extrabold text-ink">
            Call today
          </h2>
          <p className="text-[13px] font-semibold text-ink-muted">Oldest first</p>
        </div>
        {callList.length === 0 ? (
          <EmptyState title="Nobody to call right now" hint="Every follow-up is up to date." />
        ) : (
          <ul className="flex flex-col gap-2">
            {callList.map((row) => (
              <li key={row.id}>
                <PersonRow row={row} size="phone" showNote />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6">
        <Link
          href="/styleguide"
          className="text-[12px] font-semibold text-ink-muted underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Open the style guide
        </Link>
      </div>
    </div>
  );
}
