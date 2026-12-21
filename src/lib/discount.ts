/**
 * Discount rules. Money is whole EGP. The discount is the list price minus what was paid.
 * Paying more than the list price is not a discount: it shows as 0 off.
 */

export interface Discount {
  /** Whole EGP taken off the list price. Never negative. */
  egp: number;
  /** Percent off, one decimal (30, 12.5). Never negative. */
  percent: number;
}

function assertWhole(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a whole number of EGP, 0 or more. Got ${String(value)}`);
  }
}

function roundTo1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Discount from the list price and what the member paid. */
export function discountFromPaid(list: number, paid: number): Discount {
  assertWhole('List price', list);
  assertWhole('Amount paid', paid);
  if (list === 0 || paid >= list) return { egp: 0, percent: 0 };
  const egp = list - paid;
  return { egp, percent: roundTo1((egp / list) * 100) };
}

/** Amount to pay after a percent discount. Rounded to whole EGP, kept between 0 and the list price. */
export function paidFromDiscountPercent(list: number, percent: number): number {
  assertWhole('List price', list);
  if (!Number.isFinite(percent)) throw new RangeError('Percent must be a number.');
  const clamped = Math.min(100, Math.max(0, percent));
  return Math.round(list - (list * clamped) / 100);
}

/** Amount to pay after taking a fixed EGP amount off. Kept between 0 and the list price. */
export function paidFromDiscountEgp(list: number, discount: number): number {
  assertWhole('List price', list);
  if (!Number.isFinite(discount)) throw new RangeError('Discount must be a number.');
  return Math.min(list, Math.max(0, list - Math.round(discount)));
}

/**
 * Reads what Yomna typed: "11,900", "11900", " 5 100 ". Returns null when it is empty or not a
 * whole non-negative number, so the form can stay quiet while she is still typing.
 */
export function parseMoneyInput(text: string): number | null {
  const cleaned = text.replace(/[,\s]/g, '');
  if (cleaned === '' || !/^\d+$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isSafeInteger(value) ? value : null;
}
