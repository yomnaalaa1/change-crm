import { MessageCircle, Phone } from 'lucide-react';
import Link from 'next/link';

import { IdBadge } from '@/components/ui/id-badge';
import { Tag, type TagTone } from '@/components/ui/tag';
import { ArchiveDialog } from '@/features/members/archive-dialog';
import type { ColumnOption } from '@/features/members/column-visibility';
import {
  DEFAULT_DIRECTION,
  membersHref,
  statusOf,
  STATUS_LABELS,
  type MemberFilters,
  type MemberSort,
  type StatusFilter,
} from '@/features/members/filters';
import type { MemberOverview } from '@/features/members/schema';
import { RowCheckbox, SelectAllCheckbox } from '@/features/members/selection';
import { formatDateLong } from '@/lib/dates';

export const TABLE_COLUMNS: readonly (ColumnOption & { sort?: MemberSort })[] = [
  { key: 'code', label: "Code (Gold's)" },
  { key: 'name', label: 'Member name', sort: 'name' },
  { key: 'id', label: 'Member ID', sort: 'id' },
  { key: 'program', label: 'Program' },
  { key: 'package', label: 'Package' },
  { key: 'start', label: 'Start', sort: 'start' },
  { key: 'end', label: 'End', sort: 'end' },
  { key: 'status', label: 'Status', sort: 'end' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'action', label: 'Action' },
];

const STATUS_TONE: Record<StatusFilter, TagTone> = {
  active: 'success',
  expiring_soon: 'warning',
  expired: 'danger',
  inactive: 'neutral',
  none: 'neutral',
};

const ICON =
  'inline-flex size-11 items-center justify-center rounded-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const DANGER_LINK =
  'inline-flex min-h-11 items-center font-bold text-danger underline-offset-2 hover:underline';
const LINK =
  'inline-flex min-h-11 items-center font-bold text-brand underline-offset-2 hover:underline';

/** List view: a real table with sortable headers. Scrolls sideways on a phone. */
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
    <div className="overflow-x-auto rounded-card border border-line bg-surface shadow-card">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Members</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="w-11 px-2 py-1">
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
                  className="px-3.5 py-3 text-xs font-semibold whitespace-nowrap text-ink-muted"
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
          {members.map((member) => {
            const status = statusOf(member, today);
            const phone = member.phone_valid ? member.phone : null;
            return (
              <tr key={member.id} className="border-b border-divider last:border-b-0">
                <td className="px-2 py-1">
                  <RowCheckbox id={member.id} label={member.name} />
                </td>
                <td
                  data-col="code"
                  className="px-3.5 py-2 whitespace-nowrap text-ink-muted tabular-nums"
                >
                  {member.golds_id ?? ''}
                </td>
                <td data-col="name" className="px-3.5 py-2 font-bold whitespace-nowrap text-ink">
                  <Link
                    href={`/members/${member.id}`}
                    className="inline-flex min-h-11 items-center"
                  >
                    {member.name}
                  </Link>
                </td>
                <td data-col="id" className="px-3.5 py-2 whitespace-nowrap">
                  {member.member_id !== null && <IdBadge id={member.member_id} />}
                </td>
                <td data-col="program" className="px-3.5 py-2 whitespace-nowrap">
                  {member.program !== null && <Tag>{member.program}</Tag>}
                </td>
                <td data-col="package" className="px-3.5 py-2 whitespace-nowrap text-ink">
                  {member.package_name ?? ''}
                </td>
                <td
                  data-col="start"
                  className="px-3.5 py-2 whitespace-nowrap text-ink tabular-nums"
                >
                  {member.start_date === null ? '' : formatDateLong(member.start_date)}
                </td>
                <td data-col="end" className="px-3.5 py-2 whitespace-nowrap text-ink tabular-nums">
                  {member.end_date === null ? '' : formatDateLong(member.end_date)}
                </td>
                <td data-col="status" className="px-3.5 py-2 whitespace-nowrap">
                  <Tag tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</Tag>
                </td>
                <td data-col="mobile" className="px-3.5 py-2 whitespace-nowrap">
                  {phone === null ? (
                    <Link
                      href={`/members/${member.id}`}
                      aria-label={`Check phone of ${member.name}`}
                    >
                      <Tag tone="warning">Check phone</Tag>
                    </Link>
                  ) : (
                    <span className="flex">
                      <a
                        href={`https://wa.me/${phone}`}
                        aria-label={`WhatsApp ${member.name}`}
                        className={`${ICON} bg-whatsapp-soft text-whatsapp`}
                      >
                        <MessageCircle aria-hidden size={20} strokeWidth={2} />
                      </a>
                      <a
                        href={`tel:+${phone}`}
                        aria-label={`Call ${member.name}`}
                        className={`${ICON} bg-brand-soft text-brand-soft-ink`}
                      >
                        <Phone aria-hidden size={20} strokeWidth={2} />
                      </a>
                    </span>
                  )}
                </td>
                <td data-col="action" className="px-3.5 py-2 whitespace-nowrap">
                  <span className="flex gap-3">
                    <Link
                      href={`/members/${member.id}/edit`}
                      className={LINK}
                      aria-label={`Edit ${member.name}`}
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/members/${member.id}`}
                      className={LINK}
                      aria-label={`View ${member.name}`}
                    >
                      View
                    </Link>
                    <ArchiveDialog
                      items={[{ id: member.id, label: member.name }]}
                      mode={filters.archived ? 'restore' : 'archive'}
                      trigger={
                        <button
                          type="button"
                          className={DANGER_LINK}
                          aria-label={`${filters.archived ? 'Restore' : 'Delete'} ${member.name}`}
                        >
                          {filters.archived ? 'Restore' : 'Delete'}
                        </button>
                      }
                    />
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
