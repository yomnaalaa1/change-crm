import { LeadCard } from '@/features/leads/lead-card';
import type { LeadOverview } from '@/features/leads/schema';
import { BOARD_STATUSES } from '@/lib/lead-statuses';

/** Laptop view: one column per step of the sales path. */
export function LeadBoard({ leads }: { leads: readonly LeadOverview[] }) {
  return (
    <div className="grid grid-cols-7 gap-3">
      {BOARD_STATUSES.map((status) => {
        const column = leads.filter((lead) => lead.status === status);
        return (
          <section key={status} aria-label={status} className="min-w-0 space-y-2">
            <h2 className="flex items-center justify-between text-sm font-bold text-ink">
              {status}
              <span className="text-xs text-ink-muted tabular-nums">{column.length}</span>
            </h2>
            {column.map((lead) => (
              <LeadCard key={lead.id} lead={lead} />
            ))}
          </section>
        );
      })}
    </div>
  );
}
