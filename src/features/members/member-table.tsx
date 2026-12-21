import Link from 'next/link';

import { Avatar } from '@/components/avatar';
import type { ColumnOption } from '@/features/members/column-visibility';
import {
  DEFAULT_DIRECTION,
  membersHref,
  statusOf,
  type MemberFilters,
  type MemberSort,
} from '@/features/members/filters';
import {
  MemberActions,
  MembershipCell,
  ProgramTag,
  StatusTag,
} from '@/features/members/member-parts';
import type { MemberOverview } from '@/features/members/schema';
import { RowCheckbox, SelectAllCheckbox } from '@/features/members/selection';

export const TABLE_COLUMNS: readonly (ColumnOption & { sort?: MemberSort })[] = [
  { key: 'name', label: 'Member', sort: 'name' },
  { key: 'program', label: 'Program' },
  { key: 'package', label: 'Package' },
  { key: 'membership', label: 'Membership', sort: 'end' },
  { key: 'status', label: 'Status', sort: 'end' },
  { key: 'action', label: 'Contact' },
];

const HEAD =
  'px-3.5 py-3 text-xs font-bold tracking-[0.6px] whitespace-nowrap text-ink-muted uppercase';

/** List view (desktop): rounded table with sortable headers. */
export function MemberTable({
  members,
  today,
  filters,
}: {
  members: readonly MemberOverview[];
  today: string;
  filters: MemberFilters;
}) {
  const dir = filters.dir ?? DEFAULT_DIRECTION[filters.sort];
  return (
    <div className="overflow-x-auto rounded-[32px] bg-surface shadow-card">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Members</caption>
        <thead>
          <tr>
            <th scope="col" className="w-11 pl-4">
              <SelectAllCheckbox items={members.map((m) => ({ id: m.id, label: m.name }))} />
            </th>
            {TABLE_COLUMNS.map((column) => {
              const sorted = column.sort !== undefined && column.sort === filters.sort;
              return (
                <th
                  key={column.key}
                  data-col={column.key}
                  scope="col"
                  aria-sort={sorted ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={HEAD}
                >
                  {column.sort === undefined ? (
                    column.label
                  ) : (
                    <Link
                      href={membersHref(filters, {
                        sort: column.sort,
                        dir: sorted ? (dir === 'asc' ? 'desc' : 'asc') : null,
                      })}
                      className="inline-flex min-h-11 items-center gap-1"
                    >
                      {column.label}
                      <span aria-hidden>{sorted ? (dir === 'asc' ? '▲' : '▼') : '↕'}</span>
                    </Link>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {members.map((member) => (
            <tr key={member.id} className="border-t border-line">
              <td className="h-16 pl-4">
                <RowCheckbox id={member.id} label={member.name} />
              </td>
              <td data-col="name" className="px-3.5 py-2">
                <Link
                  href={`/members/${member.id}`}
                  className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <Avatar name={member.name} seed={member.id} />
                  <span>
                    <span className="block font-display text-[15px] font-extrabold whitespace-nowrap text-ink">
                      {member.name}
                    </span>
                    <span className="mt-0.5 flex gap-1.5">
                      {(member.member_id ?? member.golds_id) !== null && (
                        <span className="rounded-[7px] bg-track px-2 py-0.5 text-[11px] font-bold text-ink-muted">
                          {member.member_id ?? `Gold's ${member.golds_id}`}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </td>
              <td data-col="program" className="px-3.5 py-2">
                <ProgramTag program={member.program} />
              </td>
              <td
                data-col="package"
                className="px-3.5 py-2 text-[14px] font-semibold whitespace-nowrap text-ink"
              >
                {member.package_name ?? '-'}
              </td>
              <td data-col="membership" className="px-3.5 py-2">
                <MembershipCell member={member} today={today} />
              </td>
              <td data-col="status" className="px-3.5 py-2">
                <StatusTag status={statusOf(member, today)} />
              </td>
              <td data-col="action" className="px-3.5 py-2 pr-6">
                <div className="flex justify-end">
                  <MemberActions member={member} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
