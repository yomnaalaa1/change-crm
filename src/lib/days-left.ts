/**
 * How the "days left" badge looks (DESIGN.md):
 * 3 days or less = danger, 15 days or less = warning, more = neutral.
 * The label always has text, so colour is never the only signal.
 */

export type DaysLeftTone = 'danger' | 'warning' | 'neutral';

export interface DaysLeftInfo {
  tone: DaysLeftTone;
  label: string;
}

const DANGER_UP_TO = 3;
const WARNING_UP_TO = 15;

function plural(count: number): string {
  return count === 1 ? 'day' : 'days';
}

export function daysLeftInfo(days: number): DaysLeftInfo {
  if (days < 0) {
    return { tone: 'danger', label: `Expired ${-days} ${plural(-days)} ago` };
  }
  if (days === 0) {
    return { tone: 'danger', label: 'Ends today' };
  }
  const label = `${days} ${plural(days)} left`;
  if (days <= DANGER_UP_TO) return { tone: 'danger', label };
  if (days <= WARNING_UP_TO) return { tone: 'warning', label };
  return { tone: 'neutral', label };
}
