import Link from 'next/link';

import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import {
  countByFilter,
  matchesSearch,
  matchesStatusFilter,
  parseLeadFilters,
} from '@/features/leads/filters';
import { LeadBoard } from '@/features/leads/lead-board';
import { LeadCard } from '@/features/leads/lead-card';
import { listLeads } from '@/features/leads/queries';
import type { LeadOverview } from '@/features/leads/schema';
import { StatusChips } from '@/features/leads/status-chips';
import { getAcademy } from '@/lib/academy-server';

interface LeadsPageProps {
  searchParams: Promise<{ status?: string | string[]; q?: string | string[] }>;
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

  const searched = leads.filter((lead) => matchesSearch(lead, filters.q));
  const counts = countByFilter(searched);
  const shown = searched.filter((lead) => matchesStatusFilter(lead.status, filters.status));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold text-ink">Leads</h1>
        <Link href="/leads/new" className={buttonClassName('primary')}>
          Add lead
        </Link>
      </div>

      <form action="/leads" method="get" role="search" className="flex gap-2">
        {filters.status !== 'open' && <input type="hidden" name="status" value={filters.status} />}
        <label htmlFor="lead-search" className="sr-only">
          Search by name or phone
        </label>
        <input
          id="lead-search"
          name="q"
          defaultValue={filters.q}
          placeholder="Search name or phone"
          className="min-h-11 min-w-0 flex-1 rounded-button border border-line bg-surface px-3 text-base font-medium text-ink"
        />
        <button type="submit" className={buttonClassName('secondary')}>
          Search
        </button>
      </form>

      {failed ? (
        <ErrorState message="Could not load the leads. Check your internet and refresh the page." />
      ) : (
        <>
          <StatusChips active={filters.status} q={filters.q} counts={counts} />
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
              <ul className="space-y-3 lg:hidden">
                {shown.map((lead) => (
                  <li key={lead.id}>
                    <LeadCard lead={lead} />
                  </li>
                ))}
              </ul>
              <div className="hidden lg:block">
                {filters.status === 'open' ? (
                  <LeadBoard leads={shown} />
                ) : (
                  <ul className="grid grid-cols-3 gap-3">
                    {shown.map((lead) => (
                      <li key={lead.id}>
                        <LeadCard lead={lead} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
