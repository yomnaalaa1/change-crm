import { statusOf, STATUS_LABELS, type StatusFilter } from '@/features/members/filters';
import { MemberCard } from '@/features/members/member-card';
import type { MemberOverview } from '@/features/members/schema';

const COLUMNS: readonly StatusFilter[] = ['expiring_soon', 'expired', 'active', 'inactive', 'none'];
/** Old lists can be long, so each column shows the first part only. */
const COLUMN_LIMIT = 30;

/** Kanban view: one column per member status. Scrolls sideways on a phone. */
export function MemberBoard({
  members,
  today,
  showInactive,
}: {
  members: readonly MemberOverview[];
  today: string;
  showInactive: boolean;
}) {
  return (
    <div className="flex snap-x gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-5 lg:overflow-visible">
      {COLUMNS.filter((status) => showInactive || status !== 'inactive').map((status) => {
        const column = members.filter((member) => statusOf(member, today) === status);
        return (
          <section
            key={status}
            aria-label={STATUS_LABELS[status]}
            className="w-72 shrink-0 snap-start space-y-2.5 rounded-[24px] bg-column p-3 lg:w-auto lg:min-w-0"
          >
            <h2 className="flex items-center justify-between font-display text-[15px] font-extrabold text-ink">
              {STATUS_LABELS[status]}
              <span className="text-xs text-ink-muted tabular-nums">{column.length}</span>
            </h2>
            {column.slice(0, COLUMN_LIMIT).map((member) => (
              <MemberCard key={member.id} member={member} today={today} />
            ))}
            {column.length > COLUMN_LIMIT && (
              <p className="text-xs font-medium text-ink-muted">
                +{column.length - COLUMN_LIMIT} more. Use a filter to see them.
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
