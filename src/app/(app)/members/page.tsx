import { Plus } from 'lucide-react';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import {
  applyMemberFilters,
  membersHref,
  VIEWS,
  paginate,
  parseMemberFilters,
  statusOf,
  type MemberParams,
} from '@/features/members/filters';
import { MemberBoard } from '@/features/members/member-board';
import { MemberCard } from '@/features/members/member-card';
import { MemberRow } from '@/features/members/member-row';
import { MemberTable } from '@/features/members/member-table';
import { MembersToolbar, Pagination } from '@/features/members/members-toolbar';
import { listMembers } from '@/features/members/queries';
import { RememberView } from '@/features/members/remember-view';
import type { MemberOverview } from '@/features/members/schema';
import { BulkBar, SelectionProvider } from '@/features/members/selection';
import { getAcademy } from '@/lib/academy-server';
import { todayInCairo } from '@/lib/dates';

const ADD_MEMBER_CLASS =
  'inline-flex h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-accent px-[18px] text-[15px] font-bold text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:h-[52px] lg:gap-2.5 lg:px-[26px] lg:text-[16px]';

interface MembersPageProps {
  searchParams: Promise<MemberParams>;
}

export default async function MembersPage({ searchParams }: MembersPageProps) {
  const params = await searchParams;
  const filters = parseMemberFilters(params);
  // No view in the address: use the view Yomna chose last time on this device.
  if (params.view === undefined) {
    const saved = (await cookies()).get('members-view')?.value;
    const view = VIEWS.find((item) => item === saved);
    if (view !== undefined && view !== 'list') redirect(membersHref(filters, { view }));
  }
  const academy = await getAcademy();
  const today = todayInCairo();

  let members: MemberOverview[] = [];
  let failed = false;
  try {
    members = await listMembers(academy, filters.archived);
  } catch {
    failed = true;
  }
  const packages = [
    ...new Set(members.flatMap((m) => (m.package_name ? [m.package_name] : []))),
  ].sort();
  const statusCounts: Record<string, number> = {};
  for (const member of members) {
    const key = statusOf(member, today);
    statusCounts[key] = (statusCounts[key] ?? 0) + 1;
  }
  const shown = applyMemberFilters(members, filters, today);

  const paged = paginate(shown, filters.page, filters.size);
  const pageItems = filters.view === 'board' ? shown : paged.items;

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-3 lg:items-end">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink-muted lg:text-[15px]">
            {members.length} members, {statusCounts.active ?? 0} active
          </p>
          <h1 className="font-display text-[30px] leading-[1.1] font-extrabold text-ink lg:text-[40px] lg:tracking-[-0.5px]">
            Members
          </h1>
        </div>
        <Link href="/members/new" className={ADD_MEMBER_CLASS}>
          <Plus aria-hidden size={19} strokeWidth={2.4} />
          Add member
        </Link>
      </header>

      {params.view !== undefined && <RememberView view={filters.view} />}
      {filters.archived && (
        <p className="rounded-card border border-line bg-warning-soft p-3 text-sm font-semibold text-warning">
          You are looking at deleted members. Tick one or more and press Restore to bring them back.
        </p>
      )}
      <MembersToolbar
        filters={filters}
        packages={packages}
        showProgram={academy === 'change'}
        statusCounts={statusCounts}
        total={members.length}
        shown={shown.length}
      />

      {failed ? (
        <ErrorState message="Could not load the members. Check your internet and refresh the page." />
      ) : shown.length === 0 ? (
        <EmptyState
          title="No members here"
          hint="Add a member, or change your search and filters."
          action={
            <Link href="/members/new" className={ADD_MEMBER_CLASS}>
              Add member
            </Link>
          }
        />
      ) : filters.view === 'board' ? (
        <>
          <Link
            href={membersHref(filters, { showInactive: filters.showInactive ? null : '1' })}
            className="inline-flex min-h-11 items-center self-start rounded-full border-[1.5px] border-line bg-surface px-4 text-[14px] font-bold text-ink hover:bg-row"
          >
            {filters.showInactive ? 'Hide Inactive column' : 'Show Inactive column'}
          </Link>
          <MemberBoard
            members={shown}
            today={today}
            showInactive={filters.showInactive || filters.status === 'inactive'}
          />
        </>
      ) : filters.view === 'cards' ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {pageItems.map((member) => (
            <li key={member.id}>
              <MemberCard member={member} today={today} />
            </li>
          ))}
        </ul>
      ) : (
        <SelectionProvider key={membersHref(filters, {})}>
          <BulkBar archived={filters.archived} />
          <ul className="flex flex-col gap-2.5 lg:hidden">
            {pageItems.map((member) => (
              <li key={member.id}>
                <MemberRow member={member} today={today} />
              </li>
            ))}
          </ul>
          <div className="hidden lg:block">
            <MemberTable members={pageItems} today={today} filters={filters} />
          </div>
        </SelectionProvider>
      )}

      {!failed && filters.view !== 'board' && (
        <Pagination filters={filters} page={paged.page} pageCount={paged.pageCount} />
      )}
    </div>
  );
}
