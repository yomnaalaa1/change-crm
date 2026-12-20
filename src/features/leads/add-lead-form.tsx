'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';

import { useAcademy } from '@/components/academy-provider';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import type { CreateLeadResult } from '@/features/leads/actions';
import type { ContactMatch } from '@/features/leads/queries';
import { LEAD_SOURCES, PROGRAMS, type LeadSource, type Program } from '@/features/leads/schema';

interface AddLeadFormProps {
  action: (input: unknown) => Promise<CreateLeadResult>;
}

const inputClass =
  'min-h-11 w-full rounded-button border border-line bg-surface px-3 text-base font-medium text-ink';

/** Add a lead. If the phone is already in the CRM, Yomna decides what to do. */
export function AddLeadForm({ action }: AddLeadFormProps) {
  const router = useRouter();
  const { academy } = useAcademy();
  const nameId = useId();
  const phoneId = useId();
  const notesId = useId();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState<LeadSource>('Manual');
  const [program, setProgram] = useState<Program | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [match, setMatch] = useState<ContactMatch | null>(null);

  const sources = LEAD_SOURCES.filter((item) => academy === 'xfit' || item !== 'Guest/Tour');

  async function submit(contactId: string | null) {
    setError(null);
    setSaving(true);
    try {
      const result = await action({
        name,
        phone,
        source,
        program: academy === 'change' ? program : null,
        notes,
        contactId,
      });
      if (result.status === 'created') {
        router.replace(`/leads/${result.leadId}`);
        return;
      }
      if (result.status === 'duplicate') {
        setMatch(result.match);
        return;
      }
      setError(result.message);
    } catch {
      setError('Could not save. Check your internet and try again.');
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMatch(null);
    void submit(null);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor={nameId} className="mb-1 block text-sm font-bold text-ink">
          Name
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
        <label htmlFor={phoneId} className="mb-1 block text-sm font-bold text-ink">
          Phone <span className="font-medium text-ink-muted">(any format)</span>
        </label>
        <input
          id={phoneId}
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value);
          }}
          autoComplete="off"
          className={inputClass}
        />
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-bold text-ink">Where did they come from?</legend>
        <div className="flex flex-wrap gap-2">
          {sources.map((item) => (
            <Chip
              key={item}
              selected={source === item}
              onClick={() => {
                setSource(item);
              }}
            >
              {item}
            </Chip>
          ))}
        </div>
      </fieldset>

      {academy === 'change' && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-ink">Program</legend>
          <div className="flex flex-wrap gap-2">
            {PROGRAMS.map((item) => (
              <Chip
                key={item}
                selected={program === item}
                onClick={() => {
                  setProgram(program === item ? null : item);
                }}
              >
                {item}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}

      <div>
        <label htmlFor={notesId} className="mb-1 block text-sm font-bold text-ink">
          Note <span className="font-medium text-ink-muted">(optional)</span>
        </label>
        <textarea
          id={notesId}
          rows={3}
          value={notes}
          onChange={(event) => {
            setNotes(event.target.value);
          }}
          className="w-full rounded-button border border-line bg-surface px-3 py-2 text-base font-medium text-ink"
        />
      </div>

      {match !== null && (
        <div role="alert" className="space-y-2 rounded-card border border-line bg-warning-soft p-4">
          <p className="text-sm font-bold text-warning">This phone is already in the CRM.</p>
          <ul className="text-sm font-medium text-ink">
            {match.people.map((person) => (
              <li key={person.id}>
                {person.name}
                {person.memberId !== null && ` (${person.memberId})`}
              </li>
            ))}
            {match.leads.map((lead) => (
              <li key={lead.id}>
                {lead.name} — lead, {lead.status}
              </li>
            ))}
          </ul>
          <p className="text-sm font-medium text-ink-muted">
            Same family phone? Add this person as a new family member.
          </p>
          <Button
            disabled={saving}
            onClick={() => {
              void submit(match.contactId);
            }}
          >
            New family member
          </Button>
        </div>
      )}

      {error !== null && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <Button type="submit" disabled={saving} className="w-full">
        {saving ? 'Saving…' : 'Save lead'}
      </Button>
    </form>
  );
}
