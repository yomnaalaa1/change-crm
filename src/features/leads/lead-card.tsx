import Link from 'next/link';

import { Tag, type TagTone } from '@/components/ui/tag';
import type { LeadOverview } from '@/features/leads/schema';
import { formatDateLong } from '@/lib/dates';
import { statusTone } from '@/lib/lead-statuses';
import { formatEGP } from '@/lib/money';

const PROGRAM_TONE: Record<string, TagTone> = {
  Ladies: 'ladies',
  Mixed: 'mixed',
  Juniors: 'juniors',
};

/** One lead in the list or on the board. The whole card opens the lead. */
export function LeadCard({
  lead,
  showStatus = true,
}: {
  lead: LeadOverview;
  /** On the board the column already says the status, so the tag is left out. */
  showStatus?: boolean;
}) {
  return (
    <Link
      href={`/leads/${lead.id}`}
      className="block rounded-card border border-line bg-surface p-4 shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-base font-bold text-ink">{lead.name}</p>
        {showStatus && <Tag tone={statusTone(lead.status)}>{lead.status}</Tag>}
      </div>
      <p className="mt-0.5 text-sm font-medium text-ink-muted tabular-nums">
        {lead.phone_valid && lead.phone !== null ? lead.phone : 'No valid phone yet'}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {lead.program !== null && (
          <Tag tone={PROGRAM_TONE[lead.program] ?? 'neutral'}>{lead.program}</Tag>
        )}
        <Tag>{lead.source}</Tag>
        {lead.expected_egp > 0 && <Tag tone="success">{formatEGP(lead.expected_egp)} EGP</Tag>}
      </div>
      {lead.next_follow_up !== null && (
        <p className="mt-2 text-xs font-semibold text-ink-muted">
          Next call: {formatDateLong(lead.next_follow_up)}
        </p>
      )}
    </Link>
  );
}
