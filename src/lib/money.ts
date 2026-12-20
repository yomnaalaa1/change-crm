/**
 * Money rules (docs/DOMAIN.md): money is stored as whole EGP integers.
 * Lists show numbers without the currency symbol, e.g. `62,000`.
 */

const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatEGP(amount: number, options: { withCurrency?: boolean } = {}): string {
  if (!Number.isInteger(amount)) {
    throw new RangeError(`Money must be a whole number of EGP, got ${String(amount)}`);
  }
  // Intl prints negative zero as "-0"; money should just show 0.
  const text = formatter.format(amount === 0 ? 0 : amount);
  return options.withCurrency === true ? `${text} EGP` : text;
}

export interface TargetProgress {
  /** Target - achieved - expected. Negative means ahead of the target. */
  gap: number;
  achievedPercent: number;
  expectedPercent: number;
  /** Widths for the stacked bar. Together they never go above 100. */
  barAchievedPercent: number;
  barExpectedPercent: number;
}

function assertMoney(name: string, amount: number): void {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new RangeError(`${name} must be a whole number of EGP, 0 or more. Got ${String(amount)}`);
  }
}

/** Numbers for the target card (docs/DOMAIN.md, Money). */
export function targetProgress(target: number, achieved: number, expected: number): TargetProgress {
  assertMoney('Target', target);
  assertMoney('Achieved', achieved);
  assertMoney('Expected', expected);

  const share = (amount: number): number => (target > 0 ? (amount / target) * 100 : 0);
  const barAchieved = Math.min(100, share(achieved));
  const barExpected = Math.min(100 - barAchieved, share(expected));

  return {
    gap: target - achieved - expected,
    achievedPercent: Math.round(share(achieved)),
    expectedPercent: Math.round(share(expected)),
    barAchievedPercent: barAchieved,
    barExpectedPercent: barExpected,
  };
}
