'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';

import { useAcademy } from '@/components/academy-provider';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { DatePicker } from '@/components/ui/date-picker';
import { IdConfirmCard } from '@/components/ui/id-confirm-card';
import type { ContactMatch } from '@/features/leads/queries';
import { PROGRAMS, type Program } from '@/features/leads/schema';
import type { CreateMemberResult } from '@/features/members/actions';
import { DiscountFields } from '@/features/money/discount-fields';
import { PAYMENT_METHODS, type PaymentMethod } from '@/features/money/schema';
import { parseMoneyInput } from '@/lib/discount';
import { isValidManualId, manualIdHint } from '@/lib/ids';
import { formatEGP } from '@/lib/money';

export interface PackageOption {
  id: string;
  name: string;
  totalEgp: number;
}

interface AddMemberFormProps {
  suggestedId: string;
  packages: readonly PackageOption[];
  action: (input: unknown) => Promise<CreateMemberResult>;
}

const inputClass =
  'min-h-11 w-full rounded-button border border-line bg-surface px-3 text-base font-medium text-ink';

/** Add a member. The ID is only a suggestion until Yomna taps Confirm. */
export function AddMemberForm({ suggestedId, packages, action }: AddMemberFormProps) {
  const router = useRouter();
  const { academy } = useAcademy();
  const nameId = useId();
  const phoneId = useId();
  const startId = useId();
  const receiptId = useId();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [program, setProgram] = useState<Program | null>(null);
  const [packageId, setPackageId] = useState<string | null>(null);
  const selected = packages.find((item) => item.id === packageId);
  const [startDate, setStartDate] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [receipt, setReceipt] = useState('');
  const [memberId, setMemberId] = useState(suggestedId);
  const [confirmed, setConfirmed] = useState(false);
  const [manualId, setManualId] = useState(false);
  const [typing, setTyping] = useState(false);
  const [typedId, setTypedId] = useState('');
  const idInputId = useId();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [match, setMatch] = useState<ContactMatch | null>(null);

  async function submit(contactId: string | null) {
    let payment: { amountEgp: number; method: PaymentMethod; receiptNo: string } | null = null;
    if (selected !== undefined) {
      const amountEgp = parseMoneyInput(amount);
      if (amountEgp === null || amountEgp < 1) return setError('Type the amount paid in EGP.');
      if (method === null) return setError('Pick how they paid.');
      payment = { amountEgp, method, receiptNo: receipt };
    }
    setError(null);
    setSaving(true);
    try {
      const result = await action({
        payment,
        name,
        phone,
        program: academy === 'change' ? program : null,
        memberId,
        manualId,
        contactId,
        packageId,
        startDate: packageId !== null && startDate !== '' ? startDate : null,
      });
      if (result.status === 'created') {
        router.replace(`/members/${result.personId}`);
      } else if (result.status === 'duplicate') {
        setMatch(result.match);
      } else if (result.status === 'id-changed') {
        setMemberId(result.suggestedId);
        setManualId(false);
        setConfirmed(false);
        setError(`The next ID changed to ${result.suggestedId}. Please confirm it again.`);
      } else {
        setError(result.message);
      }
    } catch {
      setError('Could not save. Check your internet and try again.');
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMatch(null);
    if (!confirmed) {
      setError('Confirm the ID first.');
      return;
    }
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

      <fieldset>
        <legend className="mb-2 text-sm font-bold text-ink">
          Package <span className="font-medium text-ink-muted">(optional)</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {packages.map((item) => (
            <Chip
              key={item.id}
              selected={packageId === item.id}
              onClick={() => {
                const unpick = packageId === item.id;
                setPackageId(unpick ? null : item.id);
                setAmount(unpick ? '' : String(item.totalEgp));
              }}
            >
              {item.name} · {formatEGP(item.totalEgp)}
            </Chip>
          ))}
        </div>
        {selected !== undefined && (
          <div className="mt-2">
            <label htmlFor={startId} className="mb-1 block text-xs font-semibold text-ink-muted">
              Start date (empty = today)
            </label>
            <DatePicker
              id={startId}
              value={startDate}
              onValueChange={setStartDate}
              placeholder="Today"
              clearable
            />
          </div>
        )}
      </fieldset>

      {selected !== undefined && (
        <>
          <DiscountFields
            key={selected.id}
            listPrice={selected.totalEgp}
            amount={amount}
            onAmountChange={setAmount}
          />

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
        </>
      )}

      {confirmed ? (
        <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-success">
          ID {memberId} confirmed{manualId ? ' (typed by you)' : ''}.
          <button
            type="button"
            onClick={() => {
              setConfirmed(false);
            }}
            className="inline-flex min-h-11 items-center font-bold text-brand underline-offset-2 hover:underline"
          >
            Change ID
          </button>
        </p>
      ) : (
        <div className="space-y-2">
          <IdConfirmCard
            suggestedId={manualId ? suggestedId : memberId}
            inGolds={academy === 'change'}
            disabled={saving}
            onConfirm={() => {
              setMemberId(manualId ? suggestedId : memberId);
              setManualId(false);
              setConfirmed(true);
              setError(null);
            }}
          />
          {typing ? (
            <div className="space-y-2 rounded-card border border-line bg-surface p-4">
              <label htmlFor={idInputId} className="block text-sm font-bold text-ink">
                Or type the ID yourself
              </label>
              <div className="flex gap-2">
                <input
                  id={idInputId}
                  value={typedId}
                  onChange={(event) => {
                    setTypedId(event.target.value);
                  }}
                  autoComplete="off"
                  autoCapitalize="none"
                  placeholder={academy === 'change' ? 'cf601' : 'x12'}
                  className={`${inputClass} flex-1`}
                />
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (!isValidManualId(academy, typedId)) {
                      setError(manualIdHint(academy));
                      return;
                    }
                    setMemberId(typedId.trim().toLowerCase());
                    setManualId(true);
                    setConfirmed(true);
                    setError(null);
                  }}
                >
                  Use this ID
                </Button>
              </div>
              <p className="text-xs font-medium text-ink-muted">
                An ID that was used before can never be used again. We check it when you save.
              </p>
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => {
                setTyping(true);
              }}
            >
              Type an ID myself
            </Button>
          )}
        </div>
      )}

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
        {saving ? 'Saving…' : 'Save member'}
      </Button>
    </form>
  );
}
