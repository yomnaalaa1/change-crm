import { cookies } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { buttonClassName } from '@/components/ui/button';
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
import { MemberTable } from '@/features/members/member-table';
import { MembersToolbar, Pagination } from '@/features/members/members-toolbar';
import { listMembers } from '@/features/members/queries';
import { RememberView } from '@/features/members/remember-view';
import type { MemberOverview } from '@/features/members/schema';
import { BulkBar, SelectionProvider } from '@/features/members/selection';
import { getAcademy } from '@/lib/academy-server';
import { todayInCairo } from '@/lib/dates';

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
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold text-ink">Members</h1>
        <Link href="/members/new" className={buttonClassName('primary')}>
          Add member
        </Link>
      </div>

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
            <Link href="/members/new" className={buttonClassName('primary')}>
              Add member
            </Link>
          }
        />
      ) : filters.view === 'board' ? (
        <>
          <Link
            href={membersHref(filters, { showInactive: filters.showInactive ? null : '1' })}
            className={buttonClassName('secondary')}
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
        <ul className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
          {pageItems.map((member) => (
            <li key={member.id}>
              <MemberCard member={member} today={today} />
            </li>
          ))}
        </ul>
      ) : (
        <SelectionProvider key={membersHref(filters, {})}>
          <BulkBar archived={filters.archived} />
          <MemberTable members={pageItems} today={today} filters={filters} />
        </SelectionProvider>
      )}

      {!failed && filters.view !== 'board' && (
        <Pagination filters={filters} page={paged.page} pageCount={paged.pageCount} />
      )}
    </div>
  );
}
