'use client';

import { useId, useState } from 'react';

import {
  discountFromPaid,
  paidFromDiscountEgp,
  paidFromDiscountPercent,
  parseMoneyInput,
} from '@/lib/discount';
import { formatEGP } from '@/lib/money';

interface DiscountFieldsProps {
  /** Full price of the chosen package, whole EGP. */
  listPrice: number;
  /** What the member paid, as typed. */
  amount: string;
  onAmountChange: (value: string) => void;
}

const inputClass =
  'min-h-11 w-full rounded-button border border-line bg-surface px-3 text-base font-medium text-ink';

/** Original price, amount paid and the discount, which works itself out. */
export function DiscountFields({ listPrice, amount, onAmountChange }: DiscountFieldsProps) {
  const amountId = useId();
  const percentId = useId();
  const egpId = useId();
  const [percentText, setPercentText] = useState('');
  const [egpText, setEgpText] = useState('');

  const paid = parseMoneyInput(amount);
  const discount = paid === null ? null : discountFromPaid(listPrice, paid);
  const overpaid = paid !== null && paid > listPrice;

  function fromPercent(text: string) {
    setPercentText(text);
    setEgpText('');
    const value = Number(text.trim());
    if (text.trim() === '' || !Number.isFinite(value)) return;
    onAmountChange(String(paidFromDiscountPercent(listPrice, value)));
  }

  function fromEgp(text: string) {
    setEgpText(text);
    setPercentText('');
    const value = parseMoneyInput(text);
    if (value === null) return;
    onAmountChange(String(paidFromDiscountEgp(listPrice, value)));
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-bold text-ink">
        Original price{' '}
        <span className="font-extrabold tabular-nums">{formatEGP(listPrice)} EGP</span>
      </p>

      <div>
        <label htmlFor={amountId} className="mb-1 block text-sm font-bold text-ink">
          Amount paid (EGP)
        </label>
        <input
          id={amountId}
          inputMode="numeric"
          value={amount}
          onChange={(event) => {
            setPercentText('');
            setEgpText('');
            onAmountChange(event.target.value);
          }}
          className={inputClass}
        />
      </div>

      <div className="rounded-card border border-line bg-surface p-3">
        <p className="text-sm font-bold text-ink">
          Discount:{' '}
          {discount === null ? (
            <span className="font-medium text-ink-muted">type the amount paid</span>
          ) : (
            <span data-testid="discount-summary" className="tabular-nums">
              {formatEGP(discount.egp)} EGP · {discount.percent}%
            </span>
          )}
        </p>
        {overpaid && (
          <p className="mt-1 text-xs font-semibold text-warning">
            Paid is more than the price. No discount.
          </p>
        )}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <label htmlFor={percentId} className="mb-1 block text-xs font-semibold text-ink-muted">
              Or discount %
            </label>
            <input
              id={percentId}
              inputMode="decimal"
              value={percentText}
              onChange={(event) => {
                fromPercent(event.target.value);
              }}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor={egpId} className="mb-1 block text-xs font-semibold text-ink-muted">
              Or discount EGP
            </label>
            <input
              id={egpId}
              inputMode="numeric"
              value={egpText}
              onChange={(event) => {
                fromEgp(event.target.value);
              }}
              className={inputClass}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
