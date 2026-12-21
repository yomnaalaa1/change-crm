import { daysBetween, formatDateLong } from '@/lib/dates';
import { memberStatus } from '@/lib/member-status';

export type ProgressTone = 'brand' | 'warning' | 'danger';

export interface MembershipProgress {
  /** Width of the bar, 0 to 100. Null = no bar (nothing running). */
  percent: number | null;
  tone: ProgressTone;
  /** The line next to the bar. Always text, so colour is never the only signal. */
  label: string;
}

function plural(count: number): string {
  return count === 1 ? 'day' : 'days';
}

/**
 * What the Members list shows for a membership: the bar is the share of the period still to run
 * (11 days left of 30 = 37%), orange when it is expiring, red for a membership that just ended.
 * Rules for the status itself stay in member-status.ts.
 */
export function membershipProgress(
  startDate: string | null,
  endDate: string | null,
  today: string,
): MembershipProgress {
  if (endDate === null) return { percent: null, tone: 'brand', label: 'Not started yet' };

  const status = memberStatus(endDate, today);
  const left = daysBetween(today, endDate);

  if (status === 'inactive') {
    return { percent: null, tone: 'brand', label: `Ended ${formatDateLong(endDate)}` };
  }
  if (status === 'expired') {
    return { percent: 100, tone: 'danger', label: `Ended ${-left} ${plural(-left)} ago` };
  }

  const total = startDate === null ? left : Math.max(1, daysBetween(startDate, endDate));
  const percent = total <= 0 ? 0 : Math.min(100, Math.max(0, Math.round((left / total) * 100)));
  return {
    percent,
    tone: status === 'expiring_soon' ? 'warning' : 'brand',
    label: left === 0 ? 'Ends today' : `${left} ${plural(left)} left`,
  };
}
