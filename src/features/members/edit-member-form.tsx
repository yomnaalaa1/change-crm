'use client';

import Link from 'next/link';
import { useId, useState, type FormEvent } from 'react';

import { useAcademy } from '@/components/academy-provider';
import { useFinishTo } from '@/components/nav-history';
import { Button, buttonClassName } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { PROGRAMS, type Program } from '@/features/leads/schema';
import type { UpdateMemberResult } from '@/features/members/actions';
import { addPackageDuration } from '@/lib/dates';

export interface EditPackageOption {
  id: string;
  name: string;
  /** For example "1 month". Used to suggest a new end date. */
  duration: string | null;
}

export interface EditMembership {
  /** The package id if it is known, so it shows as selected. */
  packageId: string | null;
  packageName: string;
  startDate: string;
  endDate: string;
}

interface EditMemberFormProps {
  personId: string;
  contactId: string;
  initialName: string;
  initialPhone: string;
  initialProgram: Program | null;
  /** Null when the member has no membership yet. */
  initialMembership: EditMembership | null;
  packages: readonly EditPackageOption[];
  action: (input: unknown) => Promise<UpdateMemberResult>;
}

const inputClass =
  'min-h-11 w-full rounded-button border border-line bg-surface px-3 text-base font-medium text-ink';

/** Change a member's name, phone and program. The ID cannot be changed here. */
export function EditMemberForm({
  personId,
  contactId,
  initialName,
  initialPhone,
  initialProgram,
  initialMembership,
  packages,
  action,
}: EditMemberFormProps) {
  const finish = useFinishTo(`/members/${personId}`);
  const { academy } = useAcademy();
  const nameId = useId();
  const phoneId = useId();
  const startId = useId();
  const endId = useId();
  // null = keep the package as it is.
  const [packageId, setPackageId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(initialMembership?.startDate ?? '');
  const [endDate, setEndDate] = useState(initialMembership?.endDate ?? '');
  const shownPackageId = packageId ?? initialMembership?.packageId ?? null;

  function pickPackage(item: EditPackageOption) {
    setPackageId(item.id);
    if (item.duration !== null && startDate !== '') {
      try {
        setEndDate(addPackageDuration(startDate, item.duration));
      } catch {
        // Duration not understood: leave the end date for Yomna to type.
      }
    }
  }
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [program, setProgram] = useState<Program | null>(initialProgram);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const result = await action({
        personId,
        contactId,
        name,
        phone,
        program: academy === 'change' ? program : null,
        membership: initialMembership === null ? null : { packageId, startDate, endDate },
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
        <p className="mt-1 text-xs font-medium text-ink-muted">
          Brothers and sisters on the same phone will get the new number too.
        </p>
      </div>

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

      {initialMembership !== null && (
        <>
          <fieldset>
            <legend className="mb-2 text-sm font-bold text-ink">Membership type</legend>
            <div className="flex flex-wrap gap-2">
              {packages.map((item) => (
                <Chip
                  key={item.id}
                  selected={shownPackageId === item.id}
                  onClick={() => {
                    pickPackage(item);
                  }}
                >
                  {item.name}
                </Chip>
              ))}
            </div>
            {shownPackageId === null && (
              <p className="mt-1 text-xs font-medium text-ink-muted">
                Now: {initialMembership.packageName}. Pick a type only to change it.
              </p>
            )}
            <p className="mt-1 text-xs font-medium text-ink-muted">
              Picking a type sets a new end date. You can still change it below.
            </p>
          </fieldset>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={startId} className="mb-1 block text-sm font-bold text-ink">
                Start date
              </label>
              <input
                id={startId}
                type="date"
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value);
                }}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={endId} className="mb-1 block text-sm font-bold text-ink">
                End date
              </label>
              <input
                id={endId}
                type="date"
                value={endDate}
                onChange={(event) => {
                  setEndDate(event.target.value);
                }}
                className={inputClass}
              />
            </div>
          </div>
        </>
      )}

      {error !== null && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={saving} className="flex-1">
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
        <Link href={`/members/${personId}`} className={buttonClassName('secondary', 'flex-1')}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
