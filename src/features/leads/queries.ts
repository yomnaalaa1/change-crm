import { z } from 'zod';

import { CLOSED_FOR_QUEUE, olderThanFilter, type QueueCursor } from '@/features/leads/queue';
import {
  leadOverviewSchema,
  membershipRowSchema,
  packageRowSchema,
  personRowSchema,
  popularityRowSchema,
  timelineRowSchema,
  type LeadOverview,
  type PackageRow,
  type TimelineRow,
} from '@/features/leads/schema';
import { todayInCairo } from '@/lib/dates';
import type { Academy } from '@/lib/ids';
import { suggestPackage, type PackageInfo, type Suggestion } from '@/lib/suggestion';
import { fetchAllRows } from '@/lib/supabase/fetch-all';
import { createClient } from '@/lib/supabase/server';

const LOAD_ERROR = 'Could not load the data. Check your internet and try again.';
const MAX_LEADS = 3000;

function fail(): never {
  throw new Error(LOAD_ERROR);
}

/** All leads of one academy, newest first. */
export async function listLeads(academy: Academy): Promise<LeadOverview[]> {
  const supabase = await createClient();
  const { rows, failed } = await fetchAllRows(
    (from, to) =>
      supabase
        .from('lead_overview')
        .select('*')
        .eq('academy', academy)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to),
    MAX_LEADS,
  );
  if (failed) fail();
  return z.array(leadOverviewSchema).parse(rows);
}

export async function getLead(academy: Academy, id: string): Promise<LeadOverview | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('lead_overview')
    .select('*')
    .eq('academy', academy)
    .eq('id', id)
    .maybeSingle();
  if (error !== null) fail();
  return data === null ? null : leadOverviewSchema.parse(data);
}

export async function listPackages(academy: Academy): Promise<PackageRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('packages')
    .select('id,name,price_egp,duration,people_count,per_person,sold,sort_order')
    .eq('academy', academy)
    .order('sort_order');
  if (error !== null) fail();
  return z.array(packageRowSchema).parse(data);
}

export function toPackageInfo(row: PackageRow): PackageInfo {
  return {
    id: row.id,
    name: row.name,
    priceEgp: row.price_egp,
    peopleCount: row.people_count,
    perPerson: row.per_person,
    sold: row.sold,
  };
}

export async function listTimeline(leadId: string): Promise<TimelineRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('timeline_events')
    .select('id,kind,title,note,occurred_at')
    .eq('lead_id', leadId)
    .order('occurred_at', { ascending: false })
    .limit(100);
  if (error !== null) fail();
  return z.array(timelineRowSchema).parse(data);
}

/** The package suggestion for one lead, using the 4 rules from DOMAIN.md. */
export async function suggestForLead(
  academy: Academy,
  lead: LeadOverview,
  packages: readonly PackageRow[],
): Promise<Suggestion | null> {
  const supabase = await createClient();

  let currentPackageName: string | null = null;
  let lastPackageName: string | null = null;
  if (lead.person_id !== null) {
    const { data, error } = await supabase
      .from('memberships')
      .select('package_name,end_date')
      .eq('person_id', lead.person_id)
      .order('end_date', { ascending: false })
      .limit(1);
    if (error !== null) fail();
    const last = z.array(membershipRowSchema).parse(data)[0];
    if (last !== undefined) {
      if (last.end_date >= todayInCairo()) currentPackageName = last.package_name;
      else lastPackageName = last.package_name;
    }
  }

  const program = academy === 'change' ? lead.program : null;
  const { data: popularityData, error: popularityError } = await supabase.rpc(
    'package_popularity',
    { p_academy: academy, p_program: program },
  );
  if (popularityError !== null) fail();
  const popularity = z
    .array(popularityRowSchema)
    .parse(popularityData)
    .map((row) => ({ packageName: row.package_name, purchases: row.purchases }));

  return suggestPackage({
    packages: packages.map(toPackageInfo),
    currentPackageName,
    lastPackageName,
    popularity,
    popularityLabel: academy === 'change' ? (program ?? 'Change') : 'X Fit',
  });
}

export interface ContactMatch {
  contactId: string;
  people: { id: string; name: string; memberId: string | null }[];
  leads: { id: string; name: string; status: string }[];
}

/** Duplicate check: who already uses this phone in this academy? */
export async function findContactByPhone(
  academy: Academy,
  phone: string,
): Promise<ContactMatch | null> {
  const supabase = await createClient();
  const { data: contact, error } = await supabase
    .from('contacts')
    .select('id')
    .eq('academy', academy)
    .eq('phone', phone)
    .eq('phone_valid', true)
    .maybeSingle();
  if (error !== null) fail();
  if (contact === null) return null;
  const contactId = z.object({ id: z.uuid() }).parse(contact).id;

  const [peopleResult, leadsResult] = await Promise.all([
    supabase.from('people').select('id,full_name,member_id').eq('contact_id', contactId),
    supabase.from('lead_overview').select('id,name,status').eq('contact_id', contactId),
  ]);
  if (peopleResult.error !== null || leadsResult.error !== null) fail();

  return {
    contactId,
    people: z
      .array(personRowSchema)
      .parse(peopleResult.data)
      .map((row) => ({ id: row.id, name: row.full_name, memberId: row.member_id })),
    leads: z
      .array(z.object({ id: z.uuid(), name: z.string(), status: z.string() }))
      .parse(leadsResult.data),
  };
}

export interface QueueStep {
  next: { id: string; name: string } | null;
  /** How many leads are waiting, including `next`. */
  waiting: number;
}

/**
 * The first lead waiting after `after` (or the top of the queue). The database does the
 * counting, so the answer is right however many leads there are.
 */
export async function findInQueue(
  academy: Academy,
  today: string,
  after?: QueueCursor,
): Promise<QueueStep> {
  const supabase = await createClient();
  let query = supabase
    .from('lead_overview')
    .select('id,name', { count: 'exact' })
    .eq('academy', academy)
    .not('status', 'in', `(${CLOSED_FOR_QUEUE.map((status) => `"${status}"`).join(',')})`)
    .or(`next_follow_up.is.null,next_follow_up.lte.${today}`);
  if (after !== undefined) query = query.or(olderThanFilter(after));

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(1);
  if (error !== null) fail();
  const rows = z.array(z.object({ id: z.uuid(), name: z.string() })).parse(data);
  return { next: rows[0] ?? null, waiting: count ?? rows.length };
}
