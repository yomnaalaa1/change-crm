import Link from 'next/link';

import { Avatar } from '@/components/avatar';
import { CallLink } from '@/components/call-link';
import { Tag } from '@/components/ui/tag';
import { statusOf } from '@/features/members/filters';
import { MembershipCell, StatusTag } from '@/features/members/member-parts';
import type { MemberOverview } from '@/features/members/schema';

/** Phone list row: avatar, name, status, package, bar and a call button. */
export function MemberRow({ member, today }: { member: MemberOverview; today: string }) {
  const href = `/members/${member.id}`;
  return (
    <article className="relative flex items-center gap-3 rounded-[24px] bg-surface px-3.5 py-3 shadow-card">
      <Link
        href={href}
        aria-label={`Open ${member.name}`}
        className="absolute inset-0 rounded-[24px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      />
      <Avatar name={member.name} seed={member.id} large />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-display text-[16px] font-extrabold text-ink">{member.name}</span>
          {member.member_id !== null && (
            <span className="rounded-[7px] bg-track px-2 py-0.5 text-[11px] font-bold text-ink-muted">
              {member.member_id}
            </span>
          )}
        </div>
        <div className="my-1 flex items-center gap-1.5">
          <StatusTag status={statusOf(member, today)} />
          {member.package_name !== null && (
            <span className="text-[12px] font-semibold text-ink-muted">{member.package_name}</span>
          )}
        </div>
        <MembershipCell member={member} today={today} showRange={false} barWidth="w-[90px]" />
      </div>
      {member.phone_valid ? (
        <CallLink
          name={member.name}
          phone={member.phone}
          phoneValid
          fallbackHref={href}
          large
          className="relative z-10"
        />
      ) : (
        <Tag tone="warning" className="relative z-10">
          Check phone
        </Tag>
      )}
    </article>
  );
}
