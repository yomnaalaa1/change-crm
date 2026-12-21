'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import type { ActionResult } from '@/features/money/actions';

interface SetTargetFormProps {
  month: string;
  current: number | null;
  action: (input: unknown) => Promise<ActionResult>;
  /** Called after a successful save (the dialog uses it to close). */
  onSaved?: () => void;
}

export function SetTargetForm({ month, current, action, onSaved }: SetTargetFormProps) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState(current === null ? '' : String(current));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(value.replace(/[,\s]/g, ''));
    setSaving(true);
    try {
      const result = await action({ month, amountEgp: value.trim() === '' ? undefined : amount });
      if (result.ok) {
        setMessage({ text: 'Target saved.', ok: true });
        router.refresh();
        onSaved?.();
      } else {
        setMessage({ text: result.message, ok: false });
      }
    } catch {
      setMessage({ text: 'Could not save. Check your internet and try again.', ok: false });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2" noValidate>
      <label htmlFor={id} className="block text-sm font-bold text-ink">
        Target for this month (EGP)
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          inputMode="numeric"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
          }}
          className="min-h-11 min-w-0 flex-1 rounded-button border border-line bg-surface px-3 text-base font-medium text-ink"
        />
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </div>
      {message !== null && (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={
            message.ok ? 'text-sm font-semibold text-success' : 'text-sm font-semibold text-danger'
          }
        >
          {message.text}
        </p>
      )}
    </form>
  );
}
