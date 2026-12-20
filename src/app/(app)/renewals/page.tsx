import Link from 'next/link';

import { buttonClassName } from '@/components/ui/button';
import { chipClassName } from '@/components/ui/chip';
import { DaysLeftBadge } from '@/components/ui/days-left-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { IdBadge } from '@/components/ui/id-badge';
import { PersonRow } from '@/components/ui/person-row';
import { listMembers } from '@/features/members/queries';
import type { MemberOverview } from '@/features/members/schema';
import { groupRenewals, parseRenewalTab, type RenewalTab } from '@/features/renewals/groups';
import { getAcademy } from '@/lib/academy-server';
import { daysBetween, formatDateLong, todayInCairo } from '@/lib/dates';

const TABS: readonly { id: RenewalTab; label: string; empty: string }[] = [
  { id: 'soon', label: 'Ending soon', empty: 'Nobody is ending in the next 30 days.' },
  { id: 'expired', label: 'Just expired', empty: 'Nobody expired in the last 6 days.' },
  { id: 'recover', label: 'Recover', empty: 'Nobody to win back.' },
];

interface RenewalsPageProps {
  searchParams: Promise<{ tab?: string | string[] }>;
}

export default async function RenewalsPage({ searchParams }: RenewalsPageProps) {
  const tab = parseRenewalTab((await searchParams).tab);
  const academy = await getAcademy();
  const today = todayInCairo();

  let groups: Record<RenewalTab, MemberOverview[]> | null = null;
  try {
    groups = groupRenewals(await listMembers(academy), today);
  } catch {
    groups = null;
  }
  const active = TABS.find((item) => item.id === tab) ?? TABS[0];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">Renewals</h1>

      {groups === null || active === undefined ? (
        <ErrorState message="Could not load the renewals. Check your internet and refresh the page." />
      ) : (
        <>
          <nav aria-label="Renewal lists" className="flex gap-2 overflow-x-auto pb-1">
            {TABS.map((item) => (
              <Link
                key={item.id}
                href={item.id === 'soon' ? '/renewals' : `/renewals?tab=${item.id}`}
                aria-current={item.id === tab ? 'page' : undefined}
                className={chipClassName(item.id === tab, 'shrink-0')}
              >
                {item.label}
                <span className="text-xs font-bold tabular-nums opacity-90">
                  {groups[item.id].length}
                </span>
              </Link>
            ))}
          </nav>

          {groups[active.id].length === 0 ? (
            <EmptyState title={active.empty} />
          ) : (
            <ul className="divide-y divide-line rounded-card border border-line bg-surface px-4">
              {groups[active.id].map((member) => (
                <li key={member.id} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <PersonRow
                      name={member.name}
                      href={`/members/${member.id}`}
                      phone={member.phone_valid ? member.phone : null}
                      reason={`${member.package_name ?? 'Membership'} · ends ${formatDateLong(member.end_date ?? today)}`}
                      tags={
                        <>
                          {member.member_id !== null && <IdBadge id={member.member_id} />}
                          <DaysLeftBadge days={daysBetween(today, member.end_date ?? today)} />
                        </>
                      }
                    />
                  </div>
                  <Link
                    href={`/members/${member.id}/renew`}
                    className={buttonClassName('secondary', 'shrink-0')}
                  >
                    Renew
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
