/**
 * Date rules.
 * - Memberships use calendar dates written as `YYYY-MM-DD` (no time of day).
 * - "Today" always means today in Cairo (Africa/Cairo), not on the server.
 * - Timestamps in the database are UTC and are shown in Cairo time.
 */

export const CAIRO_TIME_ZONE = 'Africa/Cairo';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DURATION_PATTERN = /^(\d+(?:\.\d+)?)\s*(day|week|month)s?$/;
const HALF_MONTH_DAYS = 15;
const MS_PER_DAY = 86_400_000;

interface YearMonthDay {
  year: number;
  month: number;
  day: number;
}

function parseDate(value: string): YearMonthDay {
  const match = DATE_PATTERN.exec(value);
  if (match === null) {
    throw new RangeError(`Date must look like 2026-12-20, got "${value}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new RangeError(`"${value}" is not a real date`);
  }
  return { year, month, day };
}

function formatDate({ year, month, day }: YearMonthDay): string {
  const yyyy = String(year).padStart(4, '0');
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toUtcMs(value: string): number {
  const { year, month, day } = parseDate(value);
  return Date.UTC(year, month - 1, day);
}

function fromUtcMs(ms: number): string {
  const date = new Date(ms);
  return formatDate({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  });
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function addDays(value: string, days: number): string {
  return fromUtcMs(toUtcMs(value) + days * MS_PER_DAY);
}

function addMonths(value: string, months: number): string {
  const { year, month, day } = parseDate(value);
  const index = year * 12 + (month - 1) + months;
  const newYear = Math.floor(index / 12);
  const newMonth = (index % 12) + 1;
  // 31 Jan + 1 month = 28 (or 29) Feb: keep the last day of the shorter month.
  const newDay = Math.min(day, daysInMonth(newYear, newMonth));
  return formatDate({ year: newYear, month: newMonth, day: newDay });
}

export function isValidDateString(value: string): boolean {
  try {
    parseDate(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * End date of a package. `duration` is text from the packages table, such as
 * "1 month", "6 weeks", "1.5 months", "1 day".
 * A half month (1.5 months) is counted as whole months + 15 days.
 */
export function addPackageDuration(start: string, duration: string): string {
  parseDate(start);
  const match = DURATION_PATTERN.exec(duration.trim().toLowerCase());
  const amountText = match?.[1];
  const unit = match?.[2];
  if (amountText === undefined || unit === undefined) {
    throw new RangeError(`Duration not understood: "${duration}"`);
  }

  const amount = Number(amountText);
  if (amount <= 0) {
    throw new RangeError(`Duration must be more than zero: "${duration}"`);
  }

  if (unit === 'month') {
    const whole = Math.floor(amount);
    const fraction = amount - whole;
    if (fraction !== 0 && fraction !== 0.5) {
      throw new RangeError(`Months can only be whole or half (1.5): "${duration}"`);
    }
    const afterMonths = addMonths(start, whole);
    return fraction === 0.5 ? addDays(afterMonths, HALF_MONTH_DAYS) : afterMonths;
  }

  if (!Number.isInteger(amount)) {
    throw new RangeError(`Days and weeks must be whole numbers: "${duration}"`);
  }
  return addDays(start, unit === 'week' ? amount * 7 : amount);
}

/** The calendar date in Cairo for a moment in time, as YYYY-MM-DD. */
export function cairoDateString(moment: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: CAIRO_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(moment);
  const pick = (type: string): string => parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

export function todayInCairo(now: Date = new Date()): string {
  return cairoDateString(now);
}

/** Whole calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY);
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** `2026-12-20` -> `20 Dec 2026`, for showing a calendar date to Yomna. */
export function formatDateLong(value: string): string {
  const { year, month, day } = parseDate(value);
  return `${day} ${MONTH_NAMES[month - 1] ?? ''} ${year}`;
}

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const MONTH_FULL_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** `2026-12-21` -> `Monday 21 December`, for the page header. */
export function formatDateHeading(value: string): string {
  const { year, month, day } = parseDate(value);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${WEEKDAY_NAMES[weekday] ?? ''} ${day} ${MONTH_FULL_NAMES[month - 1] ?? ''}`;
}

/** `2026-12-21` -> `December`. */
export function formatMonthName(value: string): string {
  const { month } = parseDate(value);
  return MONTH_FULL_NAMES[month - 1] ?? '';
}

/** `2026-12-02` -> `2 Dec`, for a membership range such as "2 Dec to 1 Jan". */
export function formatDayMonth(value: string): string {
  const { month, day } = parseDate(value);
  return `${day} ${MONTH_NAMES[month - 1] ?? ''}`;
}

const WEEKDAY_SHORT_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** `2026-12-23` -> `Wed 23 Dec`, for a compact call date. */
export function formatDateShort(value: string): string {
  const { year, month, day } = parseDate(value);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${WEEKDAY_SHORT_NAMES[weekday] ?? ''} ${day} ${MONTH_NAMES[month - 1] ?? ''}`;
}

/** Hour of the day (0-23) in Cairo. */
export function cairoHour(moment: Date = new Date()): number {
  const hour = new Intl.DateTimeFormat('en-US', {
    timeZone: CAIRO_TIME_ZONE,
    hour: '2-digit',
    hourCycle: 'h23',
  })
    .formatToParts(moment)
    .find((part) => part.type === 'hour')?.value;
  return Number(hour ?? 0);
}
