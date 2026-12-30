import { z } from 'zod';

import { timelineRowSchema, type TimelineRow } from '@/features/leads/schema';
import { memberOverviewSchema, type MemberOverview } from '@/features/members/schema';
import type { Academy } from '@/lib/ids';
import { fetchAllRows } from '@/lib/supabase/fetch-all';
import { createClient } from '@/lib/supabase/server';

const LOAD_ERROR = 'Could not load the data. Check your internet and try again.';
const MAX_MEMBERS = 5000;

/** All members of one academy. With `archived` it lists the deleted ones instead. */
export async function listMembers(academy: Academy, archived = false): Promise<MemberOverview[]> {
  const supabase = await createClient();
  const { rows, failed } = await fetchAllRows((from, to) => {
    const base = supabase.from('member_overview').select('*').eq('academy', academy);
    return (archived ? base.not('deleted_at', 'is', null) : base.is('deleted_at', null))
      .order('end_date', { ascending: true, nullsFirst: false })
      .order('id', { ascending: true })
      .range(from, to);
  }, MAX_MEMBERS);
  if (failed) throw new Error(LOAD_ERROR);
  return z.array(memberOverviewSchema).parse(rows);
}

export async function getMember(academy: Academy, id: string): Promise<MemberOverview | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('member_overview')
    .select('*')
    .eq('academy', academy)
    .eq('id', id)
    .maybeSingle();
  if (error !== null) throw new Error(LOAD_ERROR);
  return data === null ? null : memberOverviewSchema.parse(data);
}

export async function listMemberTimeline(personId: string): Promise<TimelineRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('timeline_events')
    .select('id,kind,title,note,occurred_at')
    .eq('person_id', personId)
    .order('occurred_at', { ascending: false })
    .limit(100);
  if (error !== null) throw new Error(LOAD_ERROR);
  return z.array(timelineRowSchema).parse(data);
}

/** The ID to SUGGEST next. Yomna must confirm it. */
export async function suggestMemberId(academy: Academy): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('next_member_id', { p_academy: academy });
  if (error !== null || typeof data !== 'string') throw new Error(LOAD_ERROR);
  return data;
}

export interface IdUse {
  /** The person who has, or ever had, this ID. */
  personId: string;
  name: string | null;
  archived: boolean;
}

/**
 * Is this ID taken? It looks at every ID ever given (used_ids, deleted members included)
 * and at Gold's codes. Returns null when the ID is free.
 */
export async function findIdUse(academy: Academy, memberId: string): Promise<IdUse | null> {
  const supabase = await createClient();
  const used = await supabase
    .from('used_ids')
    .select('person_id')
    .eq('academy', academy)
    .eq('member_id', memberId)
    .maybeSingle();
  if (used.error !== null) throw new Error(LOAD_ERROR);

  const personQuery = supabase
    .from('people')
    .select('id,full_name,deleted_at')
    .eq('academy', academy);
  const person =
    used.data === null
      ? await personQuery.eq('golds_id', memberId).maybeSingle()
      : await personQuery.eq('id', used.data.person_id).maybeSingle();
  if (person.error !== null) throw new Error(LOAD_ERROR);

  if (person.data === null) {
    // Used once, but the person row is gone: still never reusable.
    return used.data === null
      ? null
      : { personId: used.data.person_id, name: null, archived: false };
  }
  return {
    personId: person.data.id,
    name: person.data.full_name,
    archived: person.data.deleted_at !== null,
  };
}

/** Plain-English message for an ID that is taken. */
export function idTakenMessage(memberId: string, use: IdUse): string {
  if (use.name === null) return `${memberId} was already used and can never be reused.`;
  return `${memberId} is already used by ${use.name}${use.archived ? ' (deleted)' : ''}.`;
}
