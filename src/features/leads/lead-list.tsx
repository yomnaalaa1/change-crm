import Link from 'next/link';

import { Tag } from '@/components/ui/tag';
import type { LeadOverview } from '@/features/leads/schema';
import { formatDateLong } from '@/lib/dates';
import { statusTone } from '@/lib/lead-statuses';
import { formatEGP } from '@/lib/money';

/** One lead per line: the quickest way to scan many leads. */
export function LeadList({ leads }: { leads: readonly LeadOverview[] }) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <div
        aria-hidden="true"
        className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_9rem_8rem_8rem_9rem] gap-3 border-b border-line px-4 py-2 text-xs font-bold text-ink-muted lg:grid"
      >
        <span>Name</span>
        <span>Phone</span>
        <span>Status</span>
        <span>Program / source</span>
        <span className="text-right">Expected</span>
        <span>Next call</span>
      </div>
      <ul className="divide-y divide-line">
        {leads.map((lead) => (
          <li key={lead.id}>
            <Link
              href={`/leads/${lead.id}`}
              className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-brand-soft/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_9rem_8rem_8rem_9rem]"
            >
              <span className="min-w-0 truncate text-base font-bold text-ink">{lead.name}</span>
              <span className="order-3 col-span-2 text-sm font-medium text-ink-muted tabular-nums lg:order-none lg:col-span-1">
                {lead.phone_valid && lead.phone !== null ? lead.phone : 'No valid phone yet'}
              </span>
              <span className="justify-self-end lg:justify-self-start">
                <Tag tone={statusTone(lead.status)}>{lead.status}</Tag>
              </span>
              <span className="order-4 col-span-2 flex flex-wrap gap-1.5 lg:order-none lg:col-span-1">
                {lead.program !== null && <Tag>{lead.program}</Tag>}
                <Tag>{lead.source}</Tag>
              </span>
              <span className="order-5 text-sm font-bold text-ink tabular-nums lg:order-none lg:text-right">
                {lead.expected_egp > 0 ? `${formatEGP(lead.expected_egp)} EGP` : ''}
              </span>
              <span className="order-6 text-xs font-semibold text-ink-muted lg:order-none lg:text-sm">
                {lead.next_follow_up !== null
                  ? `Next call: ${formatDateLong(lead.next_follow_up)}`
                  : ''}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
