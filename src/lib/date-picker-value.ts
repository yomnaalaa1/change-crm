import { isValidDateString } from '@/lib/dates';

/** `2026-12-20` -> a Date at local midnight (never shifted by time zone). Bad text -> undefined. */
export function dateFromString(value: string | null | undefined): Date | undefined {
  if (!value || !isValidDateString(value)) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
}

/** A Date from the calendar -> `2026-12-20`. Uses the local day the person tapped. */
export function dateToString(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
