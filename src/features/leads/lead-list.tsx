import { LeadCard } from '@/features/leads/lead-card';
import type { LeadOverview } from '@/features/leads/schema';

/** Leads as a stack of cards: the phone's default list and the desktop List view. */
export function LeadList({ leads, today }: { leads: readonly LeadOverview[]; today?: string }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {leads.map((lead) => (
        <li key={lead.id}>
          <LeadCard lead={lead} today={today} />
        </li>
      ))}
    </ul>
  );
}
