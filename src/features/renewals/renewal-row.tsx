import { MessageCircle } from 'lucide-react';
import Link from 'next/link';

import { Avatar } from '@/components/avatar';
import { CallLink } from '@/components/call-link';
import { Tag } from '@/components/ui/tag';
import type { MemberOverview } from '@/features/members/schema';
import type { RenewalTab } from '@/features/renewals/groups';
import { daysBetween, formatDayMonth } from '@/lib/dates';
import { daysLeftInfo } from '@/lib/days-left';
import { formatEGP } from '@/lib/money';

/** "3 days left" while it runs, "Ended 2 days ago" once it has ended. */
function timeLabel(days: number): { label: string; tone: 'danger' | 'warning' | 'neutral' } {
  if (days < 0) {
    const ago = -days;
    return { label: `Ended ${ago} ${ago === 1 ? 'day' : 'days'} ago`, tone: 'neutral' };
  }
  return daysLeftInfo(days);
}

const ROUND =
  'flex size-9 flex-none items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

/** One renewal: who, what package, when it ends, what it is worth, and Renew / Win back. */
export function RenewalRow({
  member,
  today,
  tab,
  priceEgp,
}: {
  member: MemberOverview;
  today: string;
  tab: RenewalTab;
  priceEgp: number | null;
}) {
  const endDate = member.end_date ?? today;
  const days = daysBetween(today, endDate);
  const time = timeLabel(days);
  const href = `/members/${member.id}`;
  const phone = member.phone_valid ? member.phone : null;
  const action = tab === 'recover' ? 'Win back' : 'Renew';

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 lg:flex-nowrap lg:px-6">
      <Link
        href={href}
        className="flex min-w-0 flex-1 items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:w-[270px] lg:flex-none"
      >
        <Avatar name={member.name} seed={member.id} large />
        <span className="min-w-0">
          <span className="block truncate font-display text-[15px] font-extrabold text-ink">
            {member.name}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5">
            {member.member_id !== null && (
              <span className="rounded-[7px] bg-track px-2 py-0.5 text-[11px] font-bold text-ink-muted">
                {member.member_id}
              </span>
            )}
            <span className="text-[12px] font-semibold text-ink-muted lg:hidden">
              {member.package_name ?? 'Membership'}
            </span>
          </span>
        </span>
      </Link>

      <span className="hidden w-[130px] flex-none text-[14px] font-semibold text-ink lg:block">
        {member.package_name ?? '-'}
      </span>

      <div className="order-last flex w-full items-center gap-2 lg:order-none lg:block lg:w-[200px] lg:flex-none">
        <p className="text-[13px] font-bold text-ink lg:mb-1">
          {days < 0 ? 'Ended' : 'Ends'} {formatDayMonth(endDate)}
        </p>
        <Tag tone={time.tone}>{time.label}</Tag>
      </div>

      <p className="w-[110px] flex-none font-display text-[16px] font-extrabold text-ink tabular-nums">
        {priceEgp === null ? (
          '-'
        ) : (
          <>
            {formatEGP(priceEgp)}{' '}
            <span className="font-sans text-[12px] font-semibold text-ink-muted">EGP</span>
          </>
        )}
      </p>

      <div className="flex w-[84px] flex-none items-center justify-end gap-2 lg:w-[96px]">
        {phone === null ? (
          <Link href={href} aria-label={`Check phone of ${member.name}`}>
            <Tag tone="warning">Check phone</Tag>
          </Link>
        ) : (
          <>
            <a
              href={`https://wa.me/${phone}`}
              aria-label={`WhatsApp ${member.name}`}
              className={`${ROUND} bg-track text-ink`}
            >
              <MessageCircle aria-hidden size={17} strokeWidth={2} />
            </a>
            <CallLink name={member.name} phone={phone} phoneValid fallbackHref={href} />
          </>
        )}
      </div>

      <Link
        href={`/members/${member.id}/renew`}
        aria-label={`${action} ${member.name}`}
        className="inline-flex h-[42px] w-[92px] flex-none items-center justify-center rounded-full bg-accent text-[14px] font-bold text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {action}
      </Link>
    </div>
  );
}
