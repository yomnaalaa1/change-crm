import Link from 'next/link';

import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FilterBar } from '@/features/leads/filter-bar';
import {
  applyLeadFilters,
  countByFilter,
  matchesStatusFilter,
  parseLeadFilters,
  sortLeads,
  type LeadParams,
} from '@/features/leads/filters';
import { LeadBoard } from '@/features/leads/lead-board';
import { LeadCard } from '@/features/leads/lead-card';
import { LeadList } from '@/features/leads/lead-list';
import { listLeads } from '@/features/leads/queries';
import type { LeadOverview } from '@/features/leads/schema';
import { StatusChips } from '@/features/leads/status-chips';
import { ViewToggle } from '@/features/leads/view-toggle';
import { getAcademy } from '@/lib/academy-server';
import { todayInCairo } from '@/lib/dates';
import { BOARD_STATUSES, type LeadStatus } from '@/lib/lead-statuses';

interface LeadsPageProps {
  searchParams: Promise<LeadParams>;
}

function CardGrid({ leads }: { leads: readonly LeadOverview[] }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {leads.map((lead) => (
        <li key={lead.id}>
          <LeadCard lead={lead} />
        </li>
      ))}
    </ul>
  );
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const filters = parseLeadFilters(await searchParams);
  const academy = await getAcademy();

  let leads: LeadOverview[] = [];
  let failed = false;
  try {
    leads = await listLeads(academy);
  } catch {
    failed = true;
  }

  // Search, program, source and next call narrow the list first. The chip counts follow them.
  const narrowed = applyLeadFilters(leads, filters, todayInCairo());
  const counts = countByFilter(narrowed);
  const shown = sortLeads(
    narrowed.filter((lead) => matchesStatusFilter(lead.status, filters.status)),
    filters.sort,
  );

  // The board only has columns for open leads. A closed filter falls back to cards.
  const boardStatuses: readonly LeadStatus[] =
    filters.status === 'open' || filters.status === 'closed'
      ? BOARD_STATUSES
      : BOARD_STATUSES.filter((status) => status === filters.status);
  const boardPossible = filters.status !== 'closed';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold text-ink">Leads</h1>
        <Link href="/leads/new" className={buttonClassName('primary')}>
          Add lead
        </Link>
      </div>

      <FilterBar filters={filters} academy={academy} />

      {failed ? (
        <ErrorState message="Could not load the leads. Check your internet and refresh the page." />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ViewToggle filters={filters} />
            <p className="text-sm font-semibold text-ink-muted" aria-live="polite">
              {shown.length} {shown.length === 1 ? 'lead' : 'leads'}
            </p>
          </div>
          <StatusChips filters={filters} counts={counts} />
          {shown.length === 0 ? (
            <EmptyState
              title="No leads here"
              hint="Add a lead, or pick another filter."
              action={
                <Link href="/leads/new" className={buttonClassName('primary')}>
                  Add lead
                </Link>
              }
            />
          ) : (
            <>
              {filters.view === 'list' && <LeadList leads={shown} />}
              {filters.view === 'cards' && <CardGrid leads={shown} />}
              {filters.view === 'board' &&
                (boardPossible ? (
                  <LeadBoard leads={shown} statuses={boardStatuses} />
                ) : (
                  <CardGrid leads={shown} />
                ))}
              {filters.view === 'auto' && (
                <>
                  <div className="lg:hidden">
                    <LeadList leads={shown} />
                  </div>
                  <div className="hidden lg:block">
                    {filters.status === 'open' ? (
                      <LeadBoard leads={shown} />
                    ) : (
                      <CardGrid leads={shown} />
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
