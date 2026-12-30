import { normalizePhone } from '@/lib/phone';

/** One line of the pasted list, after reading it. */
export interface ImportRow {
  /** 1-based line number in what Yomna pasted, so she can find it. */
  line: number;
  name: string;
  /** The phone as written. */
  rawPhone: string;
  /** Cleaned phone (20 + 10 digits) when valid, otherwise just the digits found. */
  phone: string;
  valid: boolean;
  reason: string | null;
}

// A phone-looking piece of text: digits (Latin or Arabic-Indic) with spaces, dashes, dots or brackets.
const PHONE_PIECE =
  /\+?[\d\u0660-\u0669\u06F0-\u06F9][\d\u0660-\u0669\u06F0-\u06F9\s\-().]{5,}[\d\u0660-\u0669\u06F0-\u06F9]/;

export const MAX_IMPORT_ROWS = 1000;

/**
 * Reads pasted text or a CSV. Each line holds a phone, and usually a name.
 * "Mona Ali, 0101 533 6450", "01015336450 Mona", "Mona;201015336450" and a bare number all work.
 * A header line with no phone (for example "name,phone") is ignored.
 */
export function parseAllImportRows(text: string): ImportRow[] {
  const rows: ImportRow[] = [];
  const lines = text.split(/\r\n|\n|\r/);

  lines.forEach((rawLine, index) => {
    const line = rawLine.replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim();
    if (line === '') return;

    const match = PHONE_PIECE.exec(line);
    if (match === null) return;

    const rawPhone = match[0].trim();
    const name = (line.slice(0, match.index) + ' ' + line.slice(match.index + match[0].length))
      .replace(/[,;\t"]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);

    const phone = normalizePhone(rawPhone);
    rows.push({
      line: index + 1,
      name,
      rawPhone,
      phone: phone.value,
      valid: phone.valid,
      reason: phone.reason,
    });
  });

  return rows;
}

/** The first 1000 rows. Use `parseAllImportRows` to find out if the list was longer. */
export function parseImportText(text: string): ImportRow[] {
  return parseAllImportRows(text).slice(0, MAX_IMPORT_ROWS);
}

export type PreviewLabel =
  'new' | 'existing_lead' | 'existing_member' | 'duplicate_in_list' | 'needs_checking';

export interface PreviewRow extends ImportRow {
  label: PreviewLabel;
}

export interface KnownPhones {
  leads: ReadonlySet<string>;
  members: ReadonlySet<string>;
}

/** Decide what would happen to each row. Nothing is saved here. */
export function classifyRows(rows: readonly ImportRow[], known: KnownPhones): PreviewRow[] {
  const seen = new Set<string>();
  return rows.map((row) => {
    let label: PreviewLabel;
    if (!row.valid) label = 'needs_checking';
    else if (known.members.has(row.phone)) label = 'existing_member';
    else if (known.leads.has(row.phone)) label = 'existing_lead';
    else if (seen.has(row.phone)) label = 'duplicate_in_list';
    else label = 'new';
    if (row.valid) seen.add(row.phone);
    return { ...row, label };
  });
}

export const LABEL_TEXT: Record<PreviewLabel, string> = {
  new: 'New lead',
  existing_lead: 'Already a lead',
  existing_member: 'Already a member',
  duplicate_in_list: 'Twice in this list',
  needs_checking: 'Number needs checking',
};
