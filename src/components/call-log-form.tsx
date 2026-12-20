'use client';

import { useId, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { addDays, todayInCairo } from '@/lib/dates';
import { CALL_RESULTS, needsFollowUp, type CallResult } from '@/lib/lead-statuses';

export interface CallLogInput {
  result: CallResult;
  /** YYYY-MM-DD, or null when no follow-up is needed (closed lead). */
  nextDate: string | null;
  note: string;
}

interface CallLogFormProps {
  onSave: (input: CallLogInput) => Promise<void>;
  /** Today in Cairo as YYYY-MM-DD. Defaults to the real today. */
  today?: string;
}

type DateChoice = 'tomorrow' | 'in3' | 'week' | 'pick';

const DATE_CHOICES: readonly { id: DateChoice; label: string }[] = [
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'in3', label: 'In 3 days' },
  { id: 'week', label: 'Next week' },
  { id: 'pick', label: 'Pick a date' },
];

const SAVE_ERROR = 'Could not save the call. Check your internet and try again.';

/** Log a call in 2 taps: pick the result, pick the next date, save. */
export function CallLogForm({ onSave, today }: CallLogFormProps) {
  const noteId = useId();
  const dateId = useId();
  const [result, setResult] = useState<CallResult | null>(null);
  const [choice, setChoice] = useState<DateChoice | null>(null);
  const [pickedDate, setPickedDate] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Read the clock only when needed (after a tap), never while the page is being built.
  const getToday = () => today ?? todayInCairo();
  const followUpNeeded = result !== null && needsFollowUp(result);

  function resolveDate(): string | null {
    const base = getToday();
    if (choice === 'tomorrow') return addDays(base, 1);
    if (choice === 'in3') return addDays(base, 3);
    if (choice === 'week') return addDays(base, 7);
    return pickedDate === '' ? null : pickedDate;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (result === null) {
      setError('Pick what happened on the call.');
      return;
    }
    const nextDate = followUpNeeded ? resolveDate() : null;
    if (followUpNeeded && nextDate === null) {
      setError('Pick the next call date.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({ result, nextDate, note: note.trim() });
      setResult(null);
      setChoice(null);
      setPickedDate('');
      setNote('');
    } catch {
      setError(SAVE_ERROR);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-ink">What happened?</legend>
        <div className="flex flex-wrap gap-2">
          {CALL_RESULTS.map((option) => (
            <Chip
              key={option}
              selected={result === option}
              onClick={() => {
                setResult(option);
              }}
            >
              {option}
            </Chip>
          ))}
        </div>
      </fieldset>

      {followUpNeeded && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-ink">Next call</legend>
          <div className="flex flex-wrap gap-2">
            {DATE_CHOICES.map((option) => (
              <Chip
                key={option.id}
                selected={choice === option.id}
                onClick={() => {
                  setChoice(option.id);
                }}
              >
                {option.label}
              </Chip>
            ))}
          </div>
          {choice === 'pick' && (
            <div className="mt-2">
              <label htmlFor={dateId} className="mb-1 block text-xs font-semibold text-ink-muted">
                Date
              </label>
              <input
                id={dateId}
                type="date"
                min={getToday()}
                value={pickedDate}
                onChange={(event) => {
                  setPickedDate(event.target.value);
                }}
                className="min-h-11 rounded-button border border-line bg-surface px-3 text-sm font-medium text-ink"
              />
            </div>
          )}
        </fieldset>
      )}

      <div>
        <label htmlFor={noteId} className="mb-1 block text-sm font-bold text-ink">
          Note (optional)
        </label>
        <textarea
          id={noteId}
          rows={2}
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
          }}
          className="w-full rounded-button border border-line bg-surface px-3 py-2.5 text-sm font-medium text-ink"
        />
      </div>

      {error !== null && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <Button type="submit" disabled={saving} className="w-full">
        {saving ? 'Saving…' : 'Save call'}
      </Button>
    </form>
  );
}
