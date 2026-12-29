import { Plus } from 'lucide-react';
import Link from 'next/link';

import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FilterBar } from '@/features/leads/filter-bar';
import {
  applyLeadFilters,
  countByFilter,
  matchesStatusFilter,
  paginate,
  parseLeadFilters,
  sortLeads,
  type LeadParams,
  type LeadSort,
} from '@/features/leads/filters';
import { LeadBoard } from '@/features/leads/lead-board';
import { LeadCard } from '@/features/leads/lead-card';
import { LeadList } from '@/features/leads/lead-list';
import { Pagination } from '@/features/leads/pagination';
import { findInQueue, listLeads, type QueueStep } from '@/features/leads/queries';
import { queueHref } from '@/features/leads/queue';
import type { LeadOverview } from '@/features/leads/schema';
import { StatusChips } from '@/features/leads/status-chips';
import { ViewToggle } from '@/features/leads/view-toggle';
import { getAcademy } from '@/lib/academy-server';
import { todayInCairo } from '@/lib/dates';
import { BOARD_STATUSES, type LeadStatus } from '@/lib/lead-statuses';

interface LeadsPageProps {
  searchParams: Promise<LeadParams>;
}

const SORT_PHRASE: Record<LeadSort, string> = {
  newest: 'newest first',
  call: 'next call',
  money: 'expected money',
  name: 'name, A to Z',
};

const ADD_LEAD_CLASS =
  'inline-flex h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-accent px-[18px] text-[15px] font-bold text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:h-[52px] lg:gap-2.5 lg:px-[26px] lg:text-[16px]';

function CardGrid({ leads, today }: { leads: readonly LeadOverview[]; today: string }) {
  return (
    <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      {leads.map((lead) => (
        <li key={lead.id}>
          <LeadCard lead={lead} today={today} />
        </li>
      ))}
    </ul>
  );
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const filters = parseLeadFilters(await searchParams);
  const academy = await getAcademy();
  const today = todayInCairo();

  let leads: LeadOverview[] = [];
  let queue: QueueStep = { next: null, waiting: 0 };
  let failed = false;
  try {
    [leads, queue] = await Promise.all([listLeads(academy), findInQueue(academy, today)]);
  } catch {
    failed = true;
  }

  // Search, program, source and next call narrow the list first. The chip counts follow them.
  const narrowed = applyLeadFilters(leads, filters, today);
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
  const autoView = filters.status === 'open' ? 'board' : 'cards';
  // List and cards are paged. The board shows every column with its own scroll.
  const paged = paginate(shown, filters.page);
  const pageItems = paged.items;
  const paginationHiddenOnDesktop = filters.view === 'auto' && filters.status === 'open';

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3 lg:items-end">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink-muted lg:text-[15px]">
            {counts.open} open, {counts.closed} closed, sorted by {SORT_PHRASE[filters.sort]}
          </p>
          <h1 className="font-display text-[30px] leading-[1.1] font-extrabold text-ink lg:text-[40px] lg:tracking-[-0.5px]">
            Leads
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/leads/import" className={buttonClassName('ghost', 'rounded-full')}>
            Import
          </Link>
          <Link href="/leads/new" className={ADD_LEAD_CLASS}>
            <Plus aria-hidden size={19} strokeWidth={2.4} />
            Add lead
          </Link>
        </div>
      </header>

      {queue.next !== null && (
        <Link
          href={queueHref(queue.next.id, { called: 0, skipped: 0, saved: null })}
          className={buttonClassName('primary', 'w-full rounded-full sm:w-auto sm:self-start')}
        >
          Start calling ({queue.waiting})
        </Link>
      )}

      <FilterBar
        filters={filters}
        academy={academy}
        trailing={
          <ViewToggle
            filters={filters}
            activeView={filters.view === 'auto' ? autoView : filters.view}
          />
        }
      />

      {failed ? (
        <ErrorState message="Could not load the leads. Check your internet and refresh the page." />
      ) : (
        <div className="flex flex-col gap-3">
          <StatusChips filters={filters} counts={counts} />
          <p className="sr-only" aria-live="polite">
            {shown.length} {shown.length === 1 ? 'lead' : 'leads'}
          </p>

          {shown.length === 0 ? (
            <EmptyState
              title="No leads here"
              hint="Add a lead, or pick another filter."
              action={
                <Link
                  href="/leads/new"
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 text-[14px] font-bold text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Add lead
                </Link>
              }
            />
          ) : (
            <>
              {filters.view === 'list' && <LeadList leads={pageItems} today={today} />}
              {filters.view === 'cards' && <CardGrid leads={pageItems} today={today} />}
              {filters.view === 'board' &&
                (boardPossible ? (
                  <LeadBoard leads={shown} today={today} statuses={boardStatuses} />
                ) : (
                  <CardGrid leads={pageItems} today={today} />
                ))}
              {filters.view === 'auto' && (
                <>
                  <div className="lg:hidden">
                    <LeadList leads={pageItems} today={today} />
                  </div>
                  <div className="hidden lg:block">
                    {filters.status === 'open' ? (
                      <LeadBoard leads={shown} today={today} />
                    ) : (
                      <CardGrid leads={pageItems} today={today} />
                    )}
                  </div>
                </>
              )}

              {filters.view === 'board' && boardPossible ? null : (
                <Pagination
                  filters={filters}
                  page={paged.page}
                  pageCount={paged.pageCount}
                  className={paginationHiddenOnDesktop ? 'lg:hidden' : undefined}
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
