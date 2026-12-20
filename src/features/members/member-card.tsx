import { MessageCircle, Phone } from 'lucide-react';
import Link from 'next/link';

import { DaysLeftBadge } from '@/components/ui/days-left-badge';
import { IdBadge } from '@/components/ui/id-badge';
import { Tag } from '@/components/ui/tag';
import type { MemberOverview } from '@/features/members/schema';
import { daysBetween, formatDateLong } from '@/lib/dates';

const ICON =
  'inline-flex size-11 items-center justify-center rounded-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

/** One member as a card. Used by the Cards view and the Board view. */
export function MemberCard({ member, today }: { member: MemberOverview; today: string }) {
  const phone = member.phone_valid ? member.phone : null;
  return (
    <article className="rounded-card border border-line bg-surface p-3.5 shadow-card">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-extrabold text-brand-soft-ink"
        >
          {member.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-bold text-ink">
            <Link href={`/members/${member.id}`} className="inline-flex min-h-11 items-center">
              {member.name}
            </Link>
          </h3>
          <p className="truncate text-xs font-medium text-ink-muted">
            {member.end_date === null
              ? 'No membership yet'
              : `${member.package_name ?? 'Membership'} · ends ${formatDateLong(member.end_date)}`}
          </p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {member.member_id !== null && <IdBadge id={member.member_id} />}
        {member.program !== null && <Tag>{member.program}</Tag>}
        {member.end_date !== null && <DaysLeftBadge days={daysBetween(today, member.end_date)} />}
      </div>
      <div className="mt-2 flex justify-end">
        {phone === null ? (
          <Link href={`/members/${member.id}`} aria-label={`Check phone of ${member.name}`}>
            <Tag tone="warning">Check phone</Tag>
          </Link>
        ) : (
          <>
            <a
              href={`https://wa.me/${phone}`}
              aria-label={`WhatsApp ${member.name}`}
              className={`${ICON} bg-whatsapp-soft text-whatsapp`}
            >
              <MessageCircle aria-hidden size={20} strokeWidth={2} />
            </a>
            <a
              href={`tel:+${phone}`}
              aria-label={`Call ${member.name}`}
              className={`${ICON} bg-brand-soft text-brand-soft-ink`}
            >
              <Phone aria-hidden size={20} strokeWidth={2} />
            </a>
          </>
        )}
      </div>
    </article>
  );
}
