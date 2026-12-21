import { Clock } from 'lucide-react';
import Link from 'next/link';

import { Avatar } from '@/components/avatar';
import { CallLink } from '@/components/call-link';
import { Tag, type TagTone } from '@/components/ui/tag';
import type { LeadOverview } from '@/features/leads/schema';
import { addDays, formatDateShort, todayInCairo } from '@/lib/dates';
import { statusTone } from '@/lib/lead-statuses';
import { formatEGP } from '@/lib/money';

const PROGRAM_TONE: Record<string, TagTone> = {
  Ladies: 'ladies',
  Mixed: 'mixed',
  Juniors: 'juniors',
};

type CallLine = { kind: 'pill'; label: string } | { kind: 'plain'; label: string };

function callLine(lead: LeadOverview, today: string): CallLine {
  const date = lead.next_follow_up;
  if (date === null) return { kind: 'plain', label: 'No call yet' };
  if (date < today) return { kind: 'pill', label: 'Call overdue' };
  if (date === today) return { kind: 'pill', label: 'Call today' };
  if (date === addDays(today, 1)) return { kind: 'plain', label: 'Tomorrow' };
  const short = formatDateShort(date);
  return {
    kind: 'plain',
    label: lead.status === 'Trial booked' ? `Trial ${short}` : short,
  };
}

/** One lead card: used on the board, in the cards grid, in the list and on the phone. */
export function LeadCard({
  lead,
  today = todayInCairo(),
  showStatus = true,
}: {
  lead: LeadOverview;
  today?: string;
  /** On the board the column already says the status, so the tag is left out. */
  showStatus?: boolean;
}) {
  const href = `/leads/${lead.id}`;
  const call = callLine(lead, today);
  const phoneText = lead.phone_valid && lead.phone !== null ? lead.phone : 'No valid phone yet';

  return (
    <article className="relative flex flex-col gap-2 rounded-[22px] bg-surface p-3 shadow-card">
      <Link
        href={href}
        aria-label={`Open ${lead.name}`}
        className="absolute inset-0 rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      />

      <div className="flex items-center gap-2.5">
        <Avatar name={lead.name} seed={lead.id} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[15px] font-extrabold text-ink">{lead.name}</p>
          <p
            className={
              lead.phone_valid && lead.phone !== null
                ? 'truncate text-[12px] font-semibold text-ink-muted tabular-nums'
                : 'truncate text-[12px] font-semibold text-ink-muted'
            }
          >
            {phoneText}
          </p>
        </div>
        <CallLink
          name={lead.name}
          phone={lead.phone}
          phoneValid={lead.phone_valid}
          fallbackHref={href}
          className="relative z-10"
        />
      </div>

      <div className="flex flex-wrap gap-[5px]">
        {showStatus && <Tag tone={statusTone(lead.status)}>{lead.status}</Tag>}
        {lead.program !== null ? (
          <Tag tone={PROGRAM_TONE[lead.program] ?? 'neutral'}>{lead.program}</Tag>
        ) : (
          lead.package_name !== null && <Tag tone="mixed">{lead.package_name}</Tag>
        )}
        <Tag>{lead.source}</Tag>
        {lead.expected_egp > 0 && <Tag tone="money">{formatEGP(lead.expected_egp)} EGP</Tag>}
      </div>

      <div>
        {call.kind === 'pill' ? (
          <span className="inline-flex items-center gap-[5px] rounded-full bg-accent px-[9px] py-[3px] text-[12px] font-bold whitespace-nowrap text-accent-ink">
            <Clock aria-hidden size={13} strokeWidth={2.4} />
            {call.label}
          </span>
        ) : (
          <span className="inline-flex items-center gap-[5px] text-[12px] font-semibold text-ink-muted">
            <Clock aria-hidden size={13} strokeWidth={2} />
            {call.label}
          </span>
        )}
      </div>
    </article>
  );
}
