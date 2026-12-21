import Link from 'next/link';

import { Avatar } from '@/components/avatar';
import { statusOf } from '@/features/members/filters';
import {
  MemberActions,
  MembershipCell,
  ProgramTag,
  StatusTag,
} from '@/features/members/member-parts';
import type { MemberOverview } from '@/features/members/schema';

/** One member as a card. Used by the Cards view and the Board view. */
export function MemberCard({ member, today }: { member: MemberOverview; today: string }) {
  const href = `/members/${member.id}`;
  return (
    <article className="relative flex flex-col gap-2.5 rounded-[24px] bg-surface p-3.5 shadow-card">
      <Link
        href={href}
        aria-label={`Open ${member.name}`}
        className="absolute inset-0 rounded-[24px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      />
      <div className="flex items-center gap-3">
        <Avatar name={member.name} seed={member.id} large />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[16px] font-extrabold text-ink">{member.name}</p>
          <p className="truncate text-[12px] font-semibold text-ink-muted">
            {[member.member_id, member.package_name].filter(Boolean).join(' · ') ||
              'No membership yet'}
          </p>
        </div>
        <div className="relative z-10">
          <MemberActions member={member} />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <StatusTag status={statusOf(member, today)} />
        <ProgramTag program={member.program} />
      </div>
      <MembershipCell member={member} today={today} barWidth="w-[110px]" />
    </article>
  );
}
