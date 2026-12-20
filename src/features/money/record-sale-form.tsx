'use client';

import { useId, useState, type FormEvent } from 'react';

import { useFinishTo } from '@/components/nav-history';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import type { ActionResult } from '@/features/money/actions';
import { PAYMENT_METHODS, type PaymentMethod } from '@/features/money/schema';
import { formatEGP } from '@/lib/money';

export interface SaleOption {
  id: string;
  name: string;
  totalEgp: number;
}

interface RecordSaleFormProps {
  personId: string;
  options: readonly SaleOption[];
  /** Package to select first (the member's current one), if it is still sold. */
  defaultPackageId: string | null;
  /** Start date to suggest: the old end date if it is still ahead, otherwise today. */
  defaultStart: string;
  action: (input: unknown) => Promise<ActionResult>;
}

/** Renew a member: pick the package, check the amount, pick how they paid. */
export function RecordSaleForm({
  personId,
  options,
  defaultPackageId,
  defaultStart,
  action,
}: RecordSaleFormProps) {
  const finish = useFinishTo(`/members/${personId}`);
  const startId = useId();
  const amountId = useId();
  const receiptId = useId();
  const initial = options.find((item) => item.id === defaultPackageId);
  const [packageId, setPackageId] = useState<string | null>(initial?.id ?? null);
  const [amount, setAmount] = useState(initial === undefined ? '' : String(initial.totalEgp));
  const [start, setStart] = useState(defaultStart);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [receipt, setReceipt] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (packageId === null) return setError('Pick a package.');
    if (method === null) return setError('Pick how they paid.');
    setError(null);
    setSaving(true);
    try {
      const result = await action({
        personId,
        packageId,
        startDate: start,
        amountEgp: amount.trim() === '' ? undefined : Number(amount.replace(/[,\s]/g, '')),
        method,
        receiptNo: receipt,
      });
      if (result.ok) {
        finish();
      } else {
        setError(result.message);
      }
    } catch {
      setError('Could not save. Check your internet and try again.');
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    'min-h-11 w-full rounded-button border border-line bg-surface px-3 text-base font-medium text-ink';

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-ink">Package</legend>
        <div className="flex flex-wrap gap-2">
          {options.map((item) => (
            <Chip
              key={item.id}
              selected={packageId === item.id}
              onClick={() => {
                setPackageId(item.id);
                setAmount(String(item.totalEgp));
              }}
            >
              {item.name} · {formatEGP(item.totalEgp)}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={startId} className="mb-1 block text-sm font-bold text-ink">
          Start date
        </label>
        <input
          id={startId}
          type="date"
          value={start}
          onChange={(event) => {
            setStart(event.target.value);
          }}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor={amountId} className="mb-1 block text-sm font-bold text-ink">
          Amount paid (EGP)
        </label>
        <input
          id={amountId}
          inputMode="numeric"
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value);
          }}
          className={inputClass}
        />
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-bold text-ink">How did they pay?</legend>
        <div className="flex flex-wrap gap-2">
          {PAYMENT_METHODS.map((item) => (
            <Chip
              key={item}
              selected={method === item}
              onClick={() => {
                setMethod(item);
              }}
            >
              {item}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={receiptId} className="mb-1 block text-sm font-bold text-ink">
          Receipt number <span className="font-medium text-ink-muted">(optional)</span>
        </label>
        <input
          id={receiptId}
          value={receipt}
          onChange={(event) => {
            setReceipt(event.target.value);
          }}
          autoComplete="off"
          className={inputClass}
        />
      </div>

      {error !== null && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <Button type="submit" disabled={saving} className="w-full">
        {saving ? 'Saving…' : 'Save payment'}
      </Button>
    </form>
  );
}
