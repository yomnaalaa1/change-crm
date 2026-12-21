import { LeadCard } from '@/features/leads/lead-card';
import type { LeadOverview } from '@/features/leads/schema';
import { cn } from '@/lib/cn';
import { BOARD_STATUSES, type LeadStatus } from '@/lib/lead-statuses';

interface LeadBoardProps {
  leads: readonly LeadOverview[];
  today?: string;
  /** Show only these columns. Default: every step of the sales path. */
  statuses?: readonly LeadStatus[];
}

const STATUS_DOT: Partial<Record<LeadStatus, string>> = {
  New: 'bg-status-new',
  'No answer': 'bg-status-no-answer',
  Interested: 'bg-status-interested',
  Invited: 'bg-status-invited',
  'Trial booked': 'bg-status-trial-booked',
  Came: 'bg-status-came',
  Thinking: 'bg-status-thinking',
};

/**
 * One column per step of the sales path. Columns are 234px wide with their own vertical scroll;
 * the board slides sideways when all of them do not fit.
 */
export function LeadBoard({ leads, today, statuses = BOARD_STATUSES }: LeadBoardProps) {
  return (
    <div className="-mx-4 flex h-[65dvh] min-h-[420px] snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 lg:mx-0 lg:-mr-8 lg:h-[calc(100dvh-300px)] lg:px-0 lg:pr-8">
      {statuses.map((status) => {
        const column = leads.filter((lead) => lead.status === status);
        return (
          <section
            key={status}
            aria-label={status}
            className="flex h-full w-[234px] flex-none snap-start flex-col gap-2 overflow-hidden rounded-[28px] bg-column p-3"
          >
            <div className="flex items-center gap-2.5 px-1 pt-0.5 pb-1.5">
              <span
                aria-hidden
                className={cn(
                  'size-3 flex-none rotate-12 rounded-[4px]',
                  STATUS_DOT[status] ?? 'bg-status-new',
                )}
              />
              <h2 className="min-w-0 flex-1 truncate font-display text-[16px] font-extrabold text-ink">
                {status}
              </h2>
              <span className="font-display text-[16px] font-extrabold text-ink-muted tabular-nums">
                {column.length}
              </span>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-1">
              {column.length === 0 ? (
                <p className="px-2 py-4 text-center text-xs font-semibold text-ink-muted">
                  No leads here
                </p>
              ) : (
                column.map((lead) => (
                  <LeadCard key={lead.id} lead={lead} today={today} showStatus={false} />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
