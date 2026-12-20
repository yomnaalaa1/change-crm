import {
  applyMemberFilters,
  parseMemberFilters,
  statusOf,
  STATUS_LABELS,
} from '@/features/members/filters';
import { listMembers } from '@/features/members/queries';
import { getAcademy } from '@/lib/academy-server';
import { toCsv } from '@/lib/csv';
import { todayInCairo } from '@/lib/dates';

/** Downloads the members that match the current filters as a CSV file (opens in Excel). */
export async function GET(request: Request): Promise<Response> {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const filters = parseMemberFilters(params);
  const academy = await getAcademy();
  const today = todayInCairo();
  let members;
  try {
    // Row Level Security: only the logged-in owner gets rows.
    members = await listMembers(academy);
  } catch {
    return new Response('Could not load the members.', { status: 500 });
  }
  const rows = applyMemberFilters(members, filters, today).map((member) => [
    member.golds_id ?? '',
    member.name,
    member.member_id,
    member.program,
    member.package_name,
    member.start_date,
    member.end_date,
    STATUS_LABELS[statusOf(member, today)],
    member.phone_valid ? member.phone : '',
  ]);
  const body = toCsv(
    ['Code', 'Name', 'Member ID', 'Program', 'Package', 'Start', 'End', 'Status', 'Phone'],
    rows,
  );
  return new Response(`\uFEFF${body}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="members-${academy}-${today}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
