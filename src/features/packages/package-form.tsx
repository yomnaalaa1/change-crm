'use client';

import { useId, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import type { PackageActionResult } from '@/features/packages/actions';
import { parseMoneyInput } from '@/lib/discount';

export interface PackageFormValues {
  name: string;
  priceEgp: number;
  duration: string;
  peopleCount: number;
  perPerson: boolean;
}

interface PackageFormProps {
  initial?: PackageFormValues;
  submitLabel: string;
  onSubmit: (input: PackageFormValues) => Promise<PackageActionResult>;
  onDone: () => void;
  onCancel: () => void;
}

const inputClass =
  'min-h-11 w-full rounded-button border border-line bg-surface px-3 text-base font-medium text-ink';

/** Add or edit one package. For Couples / Group packages the price is per person. */
export function PackageForm({
  initial,
  submitLabel,
  onSubmit,
  onDone,
  onCancel,
}: PackageFormProps) {
  const nameId = useId();
  const priceId = useId();
  const durationId = useId();
  const peopleId = useId();
  const [name, setName] = useState(initial?.name ?? '');
  const [price, setPrice] = useState(initial === undefined ? '' : String(initial.priceEgp));
  const [duration, setDuration] = useState(initial?.duration ?? '');
  const [people, setPeople] = useState(String(initial?.peopleCount ?? 1));
  const [perPerson, setPerPerson] = useState(initial?.perPerson ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const priceEgp = parseMoneyInput(price);
    if (priceEgp === null) return setError('Type the price in whole EGP.');
    const peopleCount = Number(people);
    setError(null);
    setSaving(true);
    try {
      const result = await onSubmit({ name, priceEgp, duration, peopleCount, perPerson });
      if (result.ok) onDone();
      else setError(result.message);
    } catch {
      setError('Could not save. Check your internet and try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate aria-label={submitLabel}>
      <div>
        <label htmlFor={nameId} className="mb-1 block text-sm font-bold text-ink">
          Package name
        </label>
        <input
          id={nameId}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
          autoComplete="off"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={priceId} className="mb-1 block text-sm font-bold text-ink">
          Price (EGP){perPerson && ' per person'}
        </label>
        <input
          id={priceId}
          inputMode="numeric"
          value={price}
          onChange={(event) => {
            setPrice(event.target.value);
          }}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={durationId} className="mb-1 block text-sm font-bold text-ink">
          Lasts{' '}
          <span className="font-medium text-ink-muted">
            (1 month, 6 weeks, 10 days. Empty = no expiry)
          </span>
        </label>
        <input
          id={durationId}
          value={duration}
          onChange={(event) => {
            setDuration(event.target.value);
          }}
          autoComplete="off"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={peopleId} className="mb-1 block text-sm font-bold text-ink">
          People in the package
        </label>
        <input
          id={peopleId}
          inputMode="numeric"
          value={people}
          onChange={(event) => {
            setPeople(event.target.value);
          }}
          className={inputClass}
        />
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-ink">The price is…</legend>
        <div className="flex flex-wrap gap-2">
          <Chip
            selected={!perPerson}
            onClick={() => {
              setPerPerson(false);
            }}
          >
            For everyone together
          </Chip>
          <Chip
            selected={perPerson}
            onClick={() => {
              setPerPerson(true);
            }}
          >
            Per person
          </Chip>
        </div>
      </fieldset>

      {error !== null && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={saving} className="flex-1">
          {saving ? 'Saving…' : submitLabel}
        </Button>
        <Button variant="ghost" disabled={saving} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
