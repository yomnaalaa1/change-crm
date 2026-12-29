'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import type { ActionResult } from '@/features/leads/actions';

interface LeadNameProps {
  leadId: string;
  name: string;
  phone: string | null;
  renameLead: (input: unknown) => Promise<ActionResult>;
}

/** The lead's name as the page title, with a button to add or edit it. */
export function LeadName({ leadId, name, phone, renameLead }: LeadNameProps) {
  const router = useRouter();
  const inputId = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Put the cursor in the box as soon as it opens.
  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  // An imported lead with no name shows its phone number as the name.
  const unnamed = name === phone;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.trim() === '') {
      setError('Type the name.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const result = await renameLead({ leadId, name: draft.trim() });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setEditing(false);
      router.refresh();
    } catch {
      setError('Could not save. Check your internet and try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold break-words text-ink">{name}</h1>
        {!editing && (
          <Button
            variant="ghost"
            onClick={() => {
              setDraft(unnamed ? '' : name);
              setError(null);
              setEditing(true);
            }}
          >
            {unnamed ? 'Add name' : 'Edit name'}
          </Button>
        )}
      </div>
      {editing && (
        <form onSubmit={handleSubmit} className="space-y-2" noValidate>
          <label htmlFor={inputId} className="block text-sm font-bold text-ink">
            Name
          </label>
          <input
            id={inputId}
            ref={inputRef}
            autoComplete="off"
            maxLength={120}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
            }}
            className="min-h-11 w-full rounded-button border border-line bg-surface px-3 text-base font-medium text-ink"
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save name'}
            </Button>
            <Button
              variant="ghost"
              disabled={saving}
              onClick={() => {
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
      {editing && error !== null && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
