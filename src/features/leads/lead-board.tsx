import { LeadCard } from '@/features/leads/lead-card';
import type { LeadOverview } from '@/features/leads/schema';
import { BOARD_STATUSES, type LeadStatus } from '@/lib/lead-statuses';

interface LeadBoardProps {
  leads: readonly LeadOverview[];
  /** Show only these columns. Default: every step of the sales path. */
  statuses?: readonly LeadStatus[];
}

/**
 * One column per step of the sales path. Each column is wide enough to read a full name and
 * scrolls on its own, and the whole board slides sideways when it does not fit the screen.
 */
export function LeadBoard({ leads, statuses = BOARD_STATUSES }: LeadBoardProps) {
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 lg:mx-0 lg:px-0">
      {statuses.map((status) => {
        const column = leads.filter((lead) => lead.status === status);
        return (
          <section
            key={status}
            aria-label={status}
            className="w-72 shrink-0 snap-start rounded-card bg-brand-soft/40 p-2 lg:w-64 xl:w-72"
          >
            <h2 className="flex items-center justify-between px-2 pt-1 pb-2 text-sm font-bold text-ink">
              {status}
              <span className="text-xs text-ink-muted tabular-nums">{column.length}</span>
            </h2>
            <div className="max-h-[70vh] space-y-2 overflow-y-auto">
              {column.length === 0 ? (
                <p className="px-2 py-4 text-center text-xs font-medium text-ink-muted">
                  No leads here
                </p>
              ) : (
                column.map((lead) => <LeadCard key={lead.id} lead={lead} showStatus={false} />)
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
