import type { Academy } from './ids';

/** The browser remembers the last academy in this cookie. */
export const ACADEMY_COOKIE = 'academy';

export const ACADEMY_LABELS: Record<Academy, string> = {
  change: 'Change',
  xfit: 'X Fit',
};

export const ACADEMY_FULL_NAMES: Record<Academy, string> = {
  change: 'Change Fitness Academy',
  xfit: 'X Fit',
};

/** Reads an academy from untrusted text. Anything unknown means Change. */
export function parseAcademy(value: string | null | undefined): Academy {
  return value === 'xfit' ? 'xfit' : 'change';
}
