'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import type { FixPhoneResult } from '@/features/members/actions';

interface FixPhoneFormProps {
  contactId: string;
  /** What the import said was wrong, for example "wrong length - check". */
  note: string | null;
  action: (input: unknown) => Promise<FixPhoneResult>;
}

/** Type the right phone in any format. It is cleaned to 20 + 10 digits before saving. */
export function FixPhoneForm({ contactId, note, action }: FixPhoneFormProps) {
  const router = useRouter();
  const id = useId();
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const result = await action({ contactId, phone });
      if (result.ok) {
        router.refresh();
      } else {
        setError(result.message);
      }
    } catch {
      setError('Could not save. Check your internet and try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2" noValidate>
      <p className="text-sm font-bold text-warning">
        Phone needs checking{note !== null && note !== '' ? `: ${note}` : '.'}
      </p>
      <label htmlFor={id} className="block text-sm font-bold text-ink">
        Correct phone
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value);
          }}
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 rounded-button border border-line bg-surface px-3 text-base font-medium text-ink"
        />
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </div>
      {error !== null && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
