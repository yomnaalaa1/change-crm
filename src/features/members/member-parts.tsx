import { MessageCircle } from 'lucide-react';
import Link from 'next/link';

import { CallLink } from '@/components/call-link';
import { Tag, type TagTone } from '@/components/ui/tag';
import { STATUS_LABELS, type StatusFilter } from '@/features/members/filters';
import type { MemberOverview } from '@/features/members/schema';
import { cn } from '@/lib/cn';
import { formatDayMonth } from '@/lib/dates';
import { membershipProgress, type ProgressTone } from '@/lib/membership-progress';

const STATUS_TONE: Record<StatusFilter, TagTone> = {
  active: 'success',
  expiring_soon: 'warning',
  expired: 'danger',
  inactive: 'neutral',
  none: 'neutral',
};

const PROGRAM_TONE: Record<string, TagTone> = {
  Ladies: 'ladies',
  Mixed: 'mixed',
  Juniors: 'juniors',
};

const FILL: Record<ProgressTone, string> = {
  brand: 'bg-hero',
  warning: 'bg-bar-warning',
  danger: 'bg-bar-danger',
};

export function StatusTag({ status }: { status: StatusFilter }) {
  return (
    <Tag
      tone={STATUS_TONE[status]}
      className={cn('px-[11px] py-1', status === 'none' && 'border-[1.5px] border-line bg-surface')}
    >
      {STATUS_LABELS[status]}
    </Tag>
  );
}

export function ProgramTag({ program }: { program: string | null }) {
  if (program === null) return null;
  return <Tag tone={PROGRAM_TONE[program] ?? 'neutral'}>{program}</Tag>;
}

/** Date range, a bar of the time still to run, and the days-left line. */
export function MembershipCell({
  member,
  today,
  showRange = true,
  barWidth = 'w-[110px]',
}: {
  member: Pick<MemberOverview, 'start_date' | 'end_date'>;
  today: string;
  showRange?: boolean;
  barWidth?: string;
}) {
  const progress = membershipProgress(member.start_date, member.end_date, today);
  const range =
    member.start_date !== null && member.end_date !== null
      ? `${formatDayMonth(member.start_date)} to ${formatDayMonth(member.end_date)}`
      : null;
  return (
    <div>
      {showRange && range !== null && progress.percent !== null && (
        <p className="mb-1 text-[13px] font-bold text-ink">{range}</p>
      )}
      <div className="flex items-center gap-2">
        {progress.percent !== null && (
          <div aria-hidden className={cn('h-2 overflow-hidden rounded-full bg-track', barWidth)}>
            <div
              className={cn('h-full', FILL[progress.tone])}
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        )}
        <span
          className={cn(
            'text-[12px] whitespace-nowrap text-ink-muted',
            progress.percent === null ? 'text-[13px] font-semibold' : 'font-semibold',
          )}
        >
          {progress.label}
        </span>
      </div>
    </div>
  );
}

/** WhatsApp and Call. A bad phone shows "Check phone" and opens the member instead. */
export function MemberActions({ member }: { member: MemberOverview }) {
  const phone = member.phone_valid ? member.phone : null;
  if (phone === null) {
    return (
      <Link href={`/members/${member.id}`} aria-label={`Check phone of ${member.name}`}>
        <Tag tone="warning">Check phone</Tag>
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <a
        href={`https://wa.me/${phone}`}
        aria-label={`WhatsApp ${member.name}`}
        className="flex size-9 flex-none items-center justify-center rounded-full bg-track text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <MessageCircle aria-hidden size={17} strokeWidth={2} />
      </a>
      <CallLink
        name={member.name}
        phone={phone}
        phoneValid
        fallbackHref={`/members/${member.id}`}
      />
    </div>
  );
}
