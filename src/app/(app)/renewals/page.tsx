import Link from 'next/link';

import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { listPackages, toPackageInfo } from '@/features/leads/queries';
import { listMembers } from '@/features/members/queries';
import type { MemberOverview } from '@/features/members/schema';
import {
  expectedEgp,
  groupRenewals,
  parseRenewalTab,
  RECOVER_LIMIT,
  splitEndingSoon,
  type RenewalTab,
} from '@/features/renewals/groups';
import { RenewalRow } from '@/features/renewals/renewal-row';
import { getAcademy } from '@/lib/academy-server';
import { cn } from '@/lib/cn';
import { todayInCairo } from '@/lib/dates';
import { formatEGP } from '@/lib/money';
import { packageTotal } from '@/lib/suggestion';

const TABS: readonly { id: RenewalTab; label: string; empty: string; note: string | null }[] = [
  { id: 'soon', label: 'Ending soon', empty: 'Nobody is ending in the next 30 days.', note: null },
  {
    id: 'expired',
    label: 'Just expired',
    empty: 'Nobody expired in the last 6 days.',
    note: 'Ended in the last 7 days. A member who has not renewed a week after the end date becomes inactive.',
  },
  {
    id: 'recover',
    label: 'Recover',
    empty: 'Nobody to win back.',
    note: 'Inactive members, newest first. Call the ones who left most recently, they are the easiest to win back.',
  },
];

interface RenewalsPageProps {
  searchParams: Promise<{ tab?: string | string[] }>;
}

function Section({
  title,
  count,
  expected,
  children,
}: {
  title?: string;
  count: number;
  expected: number;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mx-1.5 mb-2 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[20px] font-extrabold text-ink">
          {title}{' '}
          <span className="font-sans text-[14px] font-bold text-ink-muted">
            {count} {count === 1 ? 'member' : 'members'}
          </span>
        </h2>
        <p className="text-[14px] font-bold text-ink-muted">{formatEGP(expected)} EGP expected</p>
      </div>
      <div className="divide-y divide-line overflow-hidden rounded-[30px] bg-surface shadow-card">
        {children}
      </div>
    </section>
  );
}

export default async function RenewalsPage({ searchParams }: RenewalsPageProps) {
  const tab = parseRenewalTab((await searchParams).tab);
  const academy = await getAcademy();
  const today = todayInCairo();

  let groups: Record<RenewalTab, MemberOverview[]> | null = null;
  let priceByName = new Map<string, number>();
  try {
    const [members, packages] = await Promise.all([listMembers(academy), listPackages(academy)]);
    groups = groupRenewals(members, today);
    priceByName = new Map(packages.map((item) => [item.name, packageTotal(toPackageInfo(item))]));
  } catch {
    groups = null;
  }
  const active = TABS.find((item) => item.id === tab) ?? TABS[0];

  const priceOf = (member: MemberOverview): number | null =>
    priceByName.get(member.package_name ?? '') ?? null;
  const row = (member: MemberOverview) => (
    <RenewalRow
      key={member.id}
      member={member}
      today={today}
      tab={tab}
      priceEgp={priceOf(member)}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <header className="min-w-0">
        <p className="text-[13px] font-semibold text-ink-muted lg:text-[15px]">
          {groups === null
            ? 'Who to call to keep their membership'
            : `${groups.soon.length} ending soon, ${groups.expired.length} just expired, ${groups.recover.length} to recover`}
        </p>
        <h1 className="font-display text-[30px] leading-[1.1] font-extrabold text-ink lg:text-[40px] lg:tracking-[-0.5px]">
          Renewals
        </h1>
      </header>

      {groups === null || active === undefined ? (
        <ErrorState message="Could not load the renewals. Check your internet and refresh the page." />
      ) : (
        <>
          <section
            aria-label="Expected from renewals"
            className="relative flex flex-col gap-4 overflow-hidden rounded-[28px] bg-hero p-5 text-hero-ink lg:flex-row lg:items-center lg:gap-10 lg:rounded-[36px] lg:px-8 lg:py-6"
          >
            <div
              aria-hidden
              className="absolute -top-[110px] -right-[60px] size-[220px] rounded-full bg-hero-decor"
            />
            <div className="relative lg:w-[280px]">
              <p className="text-[14px] font-bold text-hero-muted">Expected from renewals</p>
              <p className="font-display text-[34px] leading-[1.05] font-extrabold tabular-nums lg:text-[44px]">
                {formatEGP(expectedEgp(groups.soon, priceByName))}{' '}
                <span className="font-sans text-[18px] font-bold">EGP</span>
              </p>
            </div>
            <dl className="relative flex gap-7">
              {[
                ['This week', splitEndingSoon(groups.soon, today).thisWeek],
                ['Later', splitEndingSoon(groups.soon, today).later],
              ].map(([label, list]) => (
                <div key={String(label)} className="min-w-[110px]">
                  <dt className="text-[13px] font-semibold text-hero-muted">{String(label)}</dt>
                  <dd className="font-display text-[26px] font-extrabold tabular-nums">
                    {formatEGP(expectedEgp(list as MemberOverview[], priceByName))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <nav
            aria-label="Renewal lists"
            className="-mr-4 flex gap-2 overflow-x-auto pr-4 pb-1 lg:mr-0 lg:pr-0"
          >
            {TABS.map((item) => (
              <Link
                key={item.id}
                href={item.id === 'soon' ? '/renewals' : `/renewals?tab=${item.id}`}
                aria-current={item.id === tab ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] px-4 py-2.5 text-[14px] font-bold whitespace-nowrap transition-colors lg:px-[18px] lg:text-[15px]',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                  item.id === tab
                    ? 'border-hero bg-hero text-hero-ink'
                    : 'border-line bg-surface text-ink hover:bg-row',
                )}
              >
                {item.label}
                <span
                  className={cn(
                    'font-display text-[14px] font-extrabold tabular-nums',
                    item.id === tab ? 'text-hero-ink' : 'text-ink-muted',
                  )}
                >
                  {groups[item.id].length}
                </span>
              </Link>
            ))}
          </nav>

          {active.note !== null && (
            <p className="text-[14px] font-semibold text-ink-muted">{active.note}</p>
          )}

          {groups[active.id].length === 0 ? (
            <EmptyState title={active.empty} />
          ) : active.id === 'soon' ? (
            (() => {
              const split = splitEndingSoon(groups.soon, today);
              return (
                <>
                  {split.thisWeek.length > 0 && (
                    <Section
                      title="This week"
                      count={split.thisWeek.length}
                      expected={expectedEgp(split.thisWeek, priceByName)}
                    >
                      {split.thisWeek.map(row)}
                    </Section>
                  )}
                  {split.later.length > 0 && (
                    <Section
                      title="Later"
                      count={split.later.length}
                      expected={expectedEgp(split.later, priceByName)}
                    >
                      {split.later.map(row)}
                    </Section>
                  )}
                </>
              );
            })()
          ) : (
            (() => {
              const all = groups[active.id];
              const shown = active.id === 'recover' ? all.slice(0, RECOVER_LIMIT) : all;
              return (
                <Section
                  title={
                    active.id === 'recover' && all.length > shown.length
                      ? `${active.label} (showing ${shown.length} of ${all.length})`
                      : active.label
                  }
                  count={shown.length}
                  expected={expectedEgp(shown, priceByName)}
                >
                  {shown.map(row)}
                </Section>
              );
            })()
          )}
        </>
      )}
    </div>
  );
}
