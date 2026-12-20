import { z } from 'zod';

import { timelineRowSchema, type TimelineRow } from '@/features/leads/schema';
import { memberOverviewSchema, type MemberOverview } from '@/features/members/schema';
import type { Academy } from '@/lib/ids';
import { createClient } from '@/lib/supabase/server';

const LOAD_ERROR = 'Could not load the data. Check your internet and try again.';
const MAX_MEMBERS = 5000;

/** All members of one academy. The ones ending soonest come first. */
export async function listMembers(academy: Academy): Promise<MemberOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('member_overview')
    .select('*')
    .eq('academy', academy)
    .order('end_date', { ascending: true, nullsFirst: false })
    .limit(MAX_MEMBERS);
  if (error !== null) throw new Error(LOAD_ERROR);
  return z.array(memberOverviewSchema).parse(data);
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
