import Link from 'next/link';

import { buttonClassName } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatTile } from '@/components/ui/stat-tile';
import { TargetCard } from '@/components/ui/target-card';
import { LeadCard } from '@/features/leads/lead-card';
import type { LeadOverview } from '@/features/leads/schema';

export interface TodayData {
  academyLabel: string;
  /** null = no target set for this month yet. */
  target: number | null;
  achieved: number;
  expected: number;
  callsDue: readonly LeadOverview[];
  newLeads: number;
  endingThisWeek: number;
  recover: number;
}

/** The Today screen: money, the numbers that need action, and the "Call now" list. */
export function TodayView({ data }: { data: TodayData }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">Today · {data.academyLabel}</h1>

      {data.target === null ? (
        <Card>
          <p className="text-sm font-semibold text-ink-muted">No target for this month yet.</p>
          <Link href="/money" className={buttonClassName('secondary', 'mt-2')}>
            Set the target
          </Link>
        </Card>
      ) : (
        <TargetCard target={data.target} achieved={data.achieved} expected={data.expected} />
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile value={data.callsDue.length} label="Call today" tone="info" />
        <StatTile value={data.newLeads} label="New leads" tone="purple" />
        <StatTile value={data.endingThisWeek} label="Ending this week" tone="warning" />
        <StatTile value={data.recover} label="Recover" tone="danger" />
      </div>

      <section aria-labelledby="call-now-heading" className="space-y-3">
        <h2 id="call-now-heading" className="text-lg font-extrabold text-ink">
          Call now
        </h2>
        {data.callsDue.length === 0 ? (
          <EmptyState title="Nobody to call right now" hint="Every follow-up is up to date." />
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {data.callsDue.map((lead) => (
              <li key={lead.id}>
                <LeadCard lead={lead} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link href="/styleguide" className={buttonClassName('ghost')}>
        Open the style guide
      </Link>
    </div>
  );
}
