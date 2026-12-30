'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import {
  classifyRows,
  MAX_IMPORT_ROWS,
  parseAllImportRows,
  type KnownPhones,
  type PreviewRow,
} from '@/features/leads/import/parse';
import { getAcademy } from '@/lib/academy-server';
import type { Academy } from '@/lib/ids';
import { createClient } from '@/lib/supabase/server';

const SAVE_ERROR = 'Could not save. Check your internet and try again.';
const CHUNK = 150;

const inputSchema = z.object({ text: z.string().max(200_000) });

export interface ImportCounts {
  created: number;
  existing_lead: number;
  existing_member: number;
  duplicate_in_list: number;
  needs_checking: number;
}

export type PreviewResult =
  { status: 'ok'; rows: PreviewRow[]; counts: ImportCounts } | { status: 'error'; message: string };

export type ImportResult =
  | { status: 'done'; counts: ImportCounts; batchId: string | null }
  | { status: 'error'; message: string };

function countRows(rows: readonly PreviewRow[]): ImportCounts {
  const counts: ImportCounts = {
    created: 0,
    existing_lead: 0,
    existing_member: 0,
    duplicate_in_list: 0,
    needs_checking: 0,
  };
  for (const row of rows) {
    if (row.label === 'new') counts.created += 1;
    else counts[row.label] += 1;
  }
  return counts;
}

/** Which of these phones already belong to a lead or a member of this academy. */
async function findKnownPhones(academy: Academy, phones: readonly string[]): Promise<KnownPhones> {
  const supabase = await createClient();
  const leads = new Set<string>();
  const members = new Set<string>();

  for (let i = 0; i < phones.length; i += CHUNK) {
    const chunk = phones.slice(i, i + CHUNK);
    const { data: contacts, error } = await supabase
      .from('contacts')
      .select('id,phone')
      .eq('academy', academy)
      .eq('phone_valid', true)
      .in('phone', chunk);
    if (error !== null) throw new Error(SAVE_ERROR);
    const parsed = z.array(z.object({ id: z.uuid(), phone: z.string() })).parse(contacts);
    if (parsed.length === 0) continue;
    const ids = parsed.map((c) => c.id);

    const [people, leadRows] = await Promise.all([
      supabase.from('people').select('contact_id').eq('academy', academy).in('contact_id', ids),
      supabase.from('leads').select('contact_id').eq('academy', academy).in('contact_id', ids),
    ]);
    if (people.error !== null || leadRows.error !== null) throw new Error(SAVE_ERROR);
    const personIds = new Set(
      z
        .array(z.object({ contact_id: z.uuid() }))
        .parse(people.data)
        .map((p) => p.contact_id),
    );
    const leadIds = new Set(
      z
        .array(z.object({ contact_id: z.uuid() }))
        .parse(leadRows.data)
        .map((p) => p.contact_id),
    );
    for (const contact of parsed) {
      if (personIds.has(contact.id)) members.add(contact.phone);
      else if (leadIds.has(contact.id)) leads.add(contact.phone);
    }
  }
  return { leads, members };
}

class TooLongError extends Error {
  constructor() {
    super(
      `The list has more than ${String(MAX_IMPORT_ROWS)} numbers. Split it and import in parts.`,
    );
  }
}

async function buildPreview(text: string): Promise<{ academy: Academy; rows: PreviewRow[] }> {
  const academy = await getAcademy();
  const parsed = parseAllImportRows(text);
  if (parsed.length > MAX_IMPORT_ROWS) throw new TooLongError();
  const phones = [...new Set(parsed.filter((r) => r.valid).map((r) => r.phone))];
  const known = await findKnownPhones(academy, phones);
  return { academy, rows: classifyRows(parsed, known) };
}

/** Step 1: show what would happen. Saves nothing. */
export async function previewImportAction(input: unknown): Promise<PreviewResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'The list is too long.' };
  try {
    const { rows } = await buildPreview(parsed.data.text);
    if (rows.length === 0) {
      return { status: 'error', message: 'No phone numbers found. Paste one number per line.' };
    }
    return { status: 'ok', rows, counts: countRows(rows) };
  } catch (error) {
    if (error instanceof TooLongError) return { status: 'error', message: error.message };
    return { status: 'error', message: SAVE_ERROR };
  }
}

/**
 * Step 2: add the new numbers as leads. The list is read and checked again here,
 * so the server never trusts what the browser says is new.
 */
export async function importLeadsAction(input: unknown): Promise<ImportResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'The list is too long.' };

  try {
    const { academy, rows } = await buildPreview(parsed.data.text);
    const fresh = rows.filter((row) => row.label === 'new');
    const counts = countRows(rows);
    if (fresh.length === 0) return { status: 'done', counts, batchId: null };

    const supabase = await createClient();
    const { data: batch, error: batchError } = await supabase
      .from('import_batches')
      .insert({ academy })
      .select('id')
      .single();
    if (batchError !== null) return { status: 'error', message: SAVE_ERROR };
    const batchId = z.object({ id: z.uuid() }).parse(batch).id;

    const { data, error } = await supabase.rpc('capture_leads', {
      p_academy: academy,
      p_source: 'Import',
      p_batch_id: batchId,
      p_rows: fresh.map((row) => ({ name: row.name, phone: row.phone })),
    });
    if (error !== null) {
      // Do not leave an empty batch behind.
      await supabase.from('import_batches').delete().eq('id', batchId);
      return { status: 'error', message: SAVE_ERROR };
    }

    // The database is the final judge (two people could import at the same moment).
    const outcomes = z.array(z.object({ outcome: z.string() })).parse(data);
    const created = outcomes.filter((o) => o.outcome === 'created').length;
    const lateSkips = fresh.length - created;
    counts.created = created;
    counts.existing_lead += lateSkips;

    await supabase
      .from('import_batches')
      .update({ created_count: created, skipped_count: rows.length - created })
      .eq('id', batchId);

    revalidatePath('/leads');
    return { status: 'done', counts, batchId };
  } catch (error) {
    if (error instanceof TooLongError) return { status: 'error', message: error.message };
    return { status: 'error', message: SAVE_ERROR };
  }
}
