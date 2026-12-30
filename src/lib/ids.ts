/**
 * Member ID suggestions (docs/DOMAIN.md).
 *
 * - Change: `cf` + number, small letters. The next one after cf599 is cf600.
 * - X Fit: `x` + number, starting at x1.
 * - Gold's `10xxx` IDs are kept as they are and are never created here.
 *
 * This only SUGGESTS an ID. Yomna must confirm it before it is used.
 * Pass every ID ever used (including old or retired ones) so none is reused.
 */

export type Academy = 'change' | 'xfit';

const CHANGE_FIRST_NUMBER = 600;
const XFIT_FIRST_NUMBER = 1;

const PATTERNS: Record<Academy, RegExp> = {
  change: /^cf(\d+)$/i,
  xfit: /^x(\d+)$/i,
};

const PREFIX: Record<Academy, string> = {
  change: 'cf',
  xfit: 'x',
};

const FIRST_NUMBER: Record<Academy, number> = {
  change: CHANGE_FIRST_NUMBER,
  xfit: XFIT_FIRST_NUMBER,
};

export function nextAcademyId(academy: Academy, existingIds: readonly string[]): string {
  const pattern = PATTERNS[academy];
  let highest = FIRST_NUMBER[academy] - 1;

  for (const id of existingIds) {
    const match = pattern.exec(id.trim());
    const digits = match?.[1];
    if (digits === undefined) continue;
    const number = Number.parseInt(digits, 10);
    if (number > highest) highest = number;
  }

  return `${PREFIX[academy]}${highest + 1}`;
}

// Old Gold's numbers are never created here (they only come from the Gold's import).
// Numbers have no leading zero and at most 6 digits, so the next-ID suggestion can never overflow.
const MANUAL_ID_PATTERN: Record<Academy, RegExp> = {
  change: /^cf[1-9][0-9]{0,5}$/,
  xfit: /^x[1-9][0-9]{0,5}$/,
};

/** Is this a well-formed ID that Yomna typed herself? Case does not matter. */
export function isValidManualId(academy: Academy, id: string): boolean {
  return MANUAL_ID_PATTERN[academy].test(id.trim().toLowerCase());
}

export function manualIdHint(academy: Academy): string {
  return academy === 'change'
    ? "Use an ID like cf600. Old Gold's numbers are not created again."
    : 'Use an ID like x12.';
}
