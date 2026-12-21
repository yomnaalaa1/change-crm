'use client';

import { ChevronLeft, Minus, Plus } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Modal } from '@/components/ui/modal';
import { Switch } from '@/components/ui/switch';
import { Tag } from '@/components/ui/tag';
import { createPackageAction, updatePackageAction } from '@/features/packages/actions';
import { DeletePackageSheet } from '@/features/packages/delete-package-sheet';
import {
  DURATION_PRESETS,
  audienceKind,
  audienceLabel,
  buildCustomDuration,
  discountExamples,
  durationPreset,
  formatDuration,
  normalizeDuration,
  packageGroupKey,
  peopleLabel,
  priceBreakdown,
  splitCustomDuration,
  type AudienceKind,
  type DurationUnit,
} from '@/features/packages/display';
import { GROUP_STYLE } from '@/features/packages/package-group-style';
import { packageFieldsSchema } from '@/features/packages/schema';
import type { ManagedPackage, PackageEditorResult } from '@/features/packages/types';
import { cn } from '@/lib/cn';
import { parseMoneyInput } from '@/lib/discount';
import type { Academy } from '@/lib/ids';
import { formatEGP } from '@/lib/money';
import { packageTotal } from '@/lib/suggestion';

const MIN_GROUP = 3;
const MAX_GROUP = 20;
const MAX_PRICE = 10_000_000;
const NAME_MAX = 60;

const inputClass =
  'min-h-11 w-full rounded-button border border-line bg-surface px-3 text-base font-medium text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

const AUDIENCE_OPTIONS: readonly { value: AudienceKind; label: string; hint: string }[] = [
  { value: 'one', label: 'One person', hint: 'Just them' },
  { value: 'couple', label: 'Couple', hint: '2 people' },
  { value: 'group', label: 'Group', hint: '3 or more' },
];

interface EditorState {
  name: string;
  price: string;
  /** Preset duration value, or null when "Other..." is selected. Empty string means no expiry. */
  preset: string | null;
  otherAmount: string;
  otherUnit: DurationUnit;
  peopleCount: number;
  perPerson: boolean;
  sold: boolean;
}

function initialState(initial: ManagedPackage | undefined): EditorState {
  if (initial === undefined) {
    return {
      name: '',
      price: '',
      preset: '1 month',
      otherAmount: '3',
      otherUnit: 'months',
      peopleCount: 1,
      perPerson: false,
      sold: true,
    };
  }
  const duration = normalizeDuration(initial.duration);
  const preset = durationPreset(duration);
  const custom = preset === null ? splitCustomDuration(duration) : null;
  return {
    name: initial.name,
    price: String(initial.priceEgp),
    preset,
    otherAmount: custom?.amount ?? '',
    otherUnit: custom?.unit ?? 'months',
    peopleCount: initial.peopleCount,
    perPerson: initial.perPerson,
    sold: initial.sold,
  };
}

function signature(state: EditorState, priceEgp: number | null): string {
  const custom =
    state.preset === null ? buildCustomDuration(state.otherAmount, state.otherUnit) : null;
  const duration =
    state.preset !== null
      ? state.preset
      : (custom ?? `invalid:${state.otherAmount.trim()}:${state.otherUnit}`);
  return JSON.stringify({
    name: state.name.trim(),
    priceEgp,
    duration,
    peopleCount: state.peopleCount,
    perPerson: state.perPerson,
    sold: state.sold,
  });
}

function pushHistoryMarker(token: string): void {
  const current: unknown = window.history.state;
  const existing = typeof current === 'object' && current !== null ? current : {};
  window.history.pushState({ ...existing, __packageEditor: token }, '');
}

function otherDurationError(amount: string, unit: DurationUnit): string {
  const text = amount.trim();
  if (text === '') return 'Type how long the package lasts.';
  const numeric = Number(text);
  if (Number.isFinite(numeric) && numeric <= 0) return 'Duration must be more than zero.';
  return unit === 'months'
    ? 'Use whole months or half months, like 1.5.'
    : `Use a whole number of ${unit}.`;
}

interface StepProps {
  number: number;
  title: string;
  children: ReactNode;
}

function Step({ number, title, children }: StepProps) {
  return (
    <Card>
      <section>
        <div className="mb-3 flex items-center gap-2">
          <span
            aria-hidden
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-soft-ink"
          >
            {number}
          </span>
          <h3 className="text-base font-extrabold text-ink">{title}</h3>
        </div>
        {children}
      </section>
    </Card>
  );
}

interface PackageEditorProps {
  academy: Academy;
  mode: 'add' | 'edit';
  initial?: ManagedPackage;
  onClose: (result: PackageEditorResult) => void;
}

/** Full-screen add/edit screen for one package. */
export function PackageEditor({ academy, mode, initial, onClose }: PackageEditorProps) {
  const [baseline] = useState(() => initialState(initial));
  const [state, setState] = useState<EditorState>(baseline);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [touched, setTouched] = useState({ name: false, price: false, other: false });
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const titleId = useId();
  const previewHeadingId = useId();
  const audienceName = useId();
  const saleHintId = useId();
  const nameId = useId();
  const nameHintId = useId();
  const nameErrorId = useId();
  const priceId = useId();
  const priceHintId = useId();
  const priceErrorId = useId();
  const otherAmountId = useId();
  const otherUnitId = useId();
  const otherErrorId = useId();
  const groupCountLabelId = useId();
  const discardTitleId = useId();
  const saveTitleId = useId();
  const historyToken = useId();

  const customDuration =
    state.preset === null ? buildCustomDuration(state.otherAmount, state.otherUnit) : null;
  const duration = state.preset !== null ? state.preset : (customDuration ?? '');
  const durationValid = state.preset !== null || customDuration !== null;
  const priceEgp = parseMoneyInput(state.price);
  const totalEgp =
    priceEgp === null
      ? null
      : packageTotal({
          priceEgp,
          peopleCount: state.peopleCount,
          perPerson: state.perPerson,
        });

  const schemaResult = packageFieldsSchema.safeParse({
    name: state.name,
    priceEgp: priceEgp ?? -1,
    duration: durationValid ? duration : 'invalid',
    peopleCount: state.peopleCount,
    perPerson: state.perPerson,
  });
  const valid = priceEgp !== null && durationValid && schemaResult.success;
  const dirty = signature(state, priceEgp) !== signature(baseline, parseMoneyInput(baseline.price));
  const canSave = valid && dirty && !saving;

  const nameError =
    state.name.trim() === ''
      ? 'Type the package name.'
      : state.name.trim().length > NAME_MAX
        ? 'The name is too long.'
        : null;
  const priceError =
    priceEgp === null
      ? 'Type the price in whole EGP.'
      : priceEgp > MAX_PRICE
        ? 'That price is too big.'
        : null;
  const durationError =
    state.preset === null ? otherDurationError(state.otherAmount, state.otherUnit) : null;
  const showNameError = (touched.name || attempted) && nameError !== null;
  const showPriceError = (touched.price || attempted) && priceError !== null;
  const showDurationError = (touched.other || attempted) && durationError !== null;

  const audience = audienceKind(state.peopleCount);
  const breakdown =
    state.peopleCount > 1 ? priceBreakdown(priceEgp, state.peopleCount, state.perPerson) : null;
  const group = packageGroupKey(academy, state);
  const groupStyle = GROUP_STYLE[group];
  const GroupIcon = groupStyle.icon;
  const previewName = state.name.trim() === '' ? 'Package name' : state.name.trim();
  const discountRows = totalEgp === null ? null : discountExamples(totalEgp);

  const dirtyRef = useRef(dirty);
  const onCloseRef = useRef(onClose);
  const historyPushed = useRef(false);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const current: unknown = window.history.state;
    const existing = typeof current === 'object' && current !== null ? current : {};
    if ((existing as { __packageEditor?: string }).__packageEditor !== historyToken) {
      pushHistoryMarker(historyToken);
    }
    historyPushed.current = true;

    const onPopState = () => {
      const state: unknown = window.history.state;
      const token =
        typeof state === 'object' && state !== null
          ? (state as { __packageEditor?: string }).__packageEditor
          : undefined;
      // A Back that leaves our entry pops the marker. If the marker is still on top this is a
      // stale event (for example from the "back" that closed a previous editor).
      if (token === historyToken) return;
      historyPushed.current = false;
      if (dirtyRef.current) {
        pushHistoryMarker(historyToken);
        historyPushed.current = true;
        setConfirmDiscard(true);
      } else {
        onCloseRef.current({ type: 'cancel' });
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [historyToken]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [dirty]);

  function removeHistoryEntry() {
    if (!historyPushed.current) return;
    historyPushed.current = false;
    window.history.back();
  }

  function finish(result: PackageEditorResult) {
    removeHistoryEntry();
    onClose(result);
  }

  function requestClose() {
    if (dirty) {
      setConfirmDiscard(true);
      return;
    }
    finish({ type: 'cancel' });
  }

  function chooseAudience(kind: AudienceKind) {
    if (kind === 'one') {
      setState((current) => ({ ...current, peopleCount: 1, perPerson: false }));
      return;
    }
    if (kind === 'couple') {
      setState((current) => ({
        ...current,
        peopleCount: 2,
        perPerson: current.peopleCount <= 1 ? false : current.perPerson,
      }));
      return;
    }
    setState((current) => ({
      ...current,
      peopleCount: current.peopleCount >= MIN_GROUP ? current.peopleCount : MIN_GROUP,
    }));
  }

  function chooseOtherDuration() {
    setState((current) => {
      if (current.preset === null) return current;
      const parts = splitCustomDuration(current.preset);
      if (parts !== null) {
        return { ...current, preset: null, otherAmount: parts.amount, otherUnit: parts.unit };
      }
      return {
        ...current,
        preset: null,
        otherAmount: current.preset === '' ? '3' : current.otherAmount,
        otherUnit: current.preset === '' ? 'months' : current.otherUnit,
      };
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (!valid || priceEgp === null || !durationValid || !dirty || saving) return;
    // Changing an existing package asks first. A new package saves straight away.
    if (mode === 'edit') {
      setConfirmSave(true);
      return;
    }
    void save();
  }

  /** What changes if Yomna confirms, in plain words. */
  function changeSummary(): string[] {
    const lines: string[] = [];
    const before = parseMoneyInput(baseline.price);
    if (priceEgp !== null && before !== priceEgp) {
      lines.push(
        `Price: ${before === null ? baseline.price : formatEGP(before)} to ${formatEGP(priceEgp)} EGP`,
      );
    }
    if (baseline.sold !== state.sold) {
      lines.push(state.sold ? 'It will be on sale again.' : 'It will be hidden from sale.');
    }
    return lines;
  }

  async function save() {
    if (priceEgp === null || saving) return;
    setError(null);
    setSaving(true);
    const payload = {
      name: state.name.trim(),
      priceEgp,
      duration: normalizeDuration(duration),
      peopleCount: state.peopleCount,
      perPerson: state.perPerson,
      sold: state.sold,
    };
    try {
      const result =
        mode === 'edit' && initial !== undefined
          ? await updatePackageAction({ id: initial.id, ...payload })
          : await createPackageAction(payload);
      if (result.ok) {
        setSaving(false);
        finish({ type: 'saved' });
        return;
      }
      setSaving(false);
      setError(result.message);
    } catch {
      setSaving(false);
      setError('Could not save. Check your internet and try again.');
    }
  }

  return (
    <>
      <Modal
        placement="wide"
        layer={1}
        labelledBy={titleId}
        onClose={requestClose}
        dismissOnBackdrop
      >
        <div className="flex min-h-0 w-full flex-1 flex-col">
          <header className="flex shrink-0 items-center gap-2 border-b border-line bg-surface px-4 py-2 lg:px-8">
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close package editor"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-button text-ink hover:bg-divider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <ChevronLeft aria-hidden size={22} strokeWidth={2} />
            </button>
            <h2 id={titleId} className="truncate text-lg font-extrabold text-ink">
              {mode === 'edit' ? 'Edit package' : 'New package'}
            </h2>
          </header>

          <form
            onSubmit={handleSubmit}
            className="min-h-0 flex-1 overflow-y-auto px-4 py-4 lg:px-8 lg:py-6"
            noValidate
            aria-label={mode === 'edit' ? 'Edit package' : 'New package'}
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-x-8 lg:gap-y-4">
              <section
                aria-labelledby={previewHeadingId}
                className="space-y-2 lg:col-start-2 lg:row-start-1"
              >
                <h3 id={previewHeadingId} className="text-sm font-extrabold text-ink">
                  Live preview
                </h3>
                <Card className={cn(!state.sold && 'border-dashed')}>
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className={cn(
                        'flex size-11 shrink-0 -rotate-6 items-center justify-center rounded-button',
                        state.sold ? groupStyle.tile : 'bg-divider text-ink-muted',
                      )}
                    >
                      <GroupIcon size={22} strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          'text-base leading-snug font-extrabold break-words',
                          state.name.trim() === '' || !state.sold ? 'text-ink-muted' : 'text-ink',
                        )}
                      >
                        {previewName}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Tag>{durationValid ? formatDuration(duration) : 'Other duration'}</Tag>
                        {state.peopleCount > 1 && <Tag>{peopleLabel(state.peopleCount)}</Tag>}
                        {!state.sold && <Tag>Hidden</Tag>}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <p
                      className={cn(
                        'text-lg font-extrabold tabular-nums',
                        state.sold ? 'text-ink' : 'text-ink-muted',
                      )}
                    >
                      {totalEgp === null ? '—' : formatEGP(totalEgp)}{' '}
                      <span className="text-xs font-semibold text-ink-muted">EGP</span>
                    </p>
                    {state.perPerson && state.peopleCount > 1 && totalEgp !== null && (
                      <p className="text-xs font-semibold text-ink-muted tabular-nums">
                        {formatEGP(priceEgp ?? 0)} each
                      </p>
                    )}
                    <p className="mt-2 text-xs font-semibold text-ink-muted">
                      {audienceLabel(state.peopleCount)}
                    </p>
                  </div>
                </Card>
              </section>

              <div className="space-y-4 lg:col-start-1 lg:row-span-4 lg:row-start-1">
                <Step number={1} title="Package name">
                  <label htmlFor={nameId} className="mb-1 block text-sm font-bold text-ink">
                    Name
                  </label>
                  <input
                    id={nameId}
                    value={state.name}
                    onChange={(event) => {
                      const value = event.target.value;
                      setState((current) => ({ ...current, name: value }));
                    }}
                    onBlur={() => {
                      setTouched((current) => ({ ...current, name: true }));
                    }}
                    autoComplete="off"
                    className={inputClass}
                    aria-invalid={showNameError}
                    aria-describedby={showNameError ? `${nameHintId} ${nameErrorId}` : nameHintId}
                  />
                  <p id={nameHintId} className="mt-1 text-xs font-medium text-ink-muted">
                    Shown in the price list and in package suggestions.
                  </p>
                  {showNameError && (
                    <p
                      id={nameErrorId}
                      role="alert"
                      className="mt-1 text-sm font-semibold text-danger"
                    >
                      {nameError}
                    </p>
                  )}
                </Step>

                <Step number={2} title="Who it is for">
                  <fieldset>
                    <legend className="sr-only">Who it is for</legend>
                    <div className="grid grid-cols-3 gap-2">
                      {AUDIENCE_OPTIONS.map((option) => (
                        <label key={option.value} className="relative">
                          <input
                            type="radio"
                            name={audienceName}
                            value={option.value}
                            checked={audience === option.value}
                            onChange={() => {
                              chooseAudience(option.value);
                            }}
                            className="peer sr-only"
                          />
                          <span className="flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-button border border-line bg-surface px-2 py-2 text-center text-sm font-bold text-ink peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:text-brand-soft-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
                            {option.label}
                            <span className="text-xs font-semibold text-ink-muted">
                              {option.hint}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {audience === 'group' && (
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-button border border-line bg-app px-3 py-1.5">
                      <span id={groupCountLabelId} className="text-sm font-bold text-ink">
                        People in the group
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Fewer people"
                          disabled={state.peopleCount <= MIN_GROUP}
                          onClick={() => {
                            setState((current) => ({
                              ...current,
                              peopleCount: Math.max(MIN_GROUP, current.peopleCount - 1),
                            }));
                          }}
                          className="inline-flex size-11 items-center justify-center rounded-button text-ink hover:bg-divider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Minus aria-hidden size={18} strokeWidth={2} />
                        </button>
                        <output
                          aria-labelledby={groupCountLabelId}
                          className="min-w-8 text-center text-base font-extrabold text-ink tabular-nums"
                        >
                          {state.peopleCount}
                        </output>
                        <button
                          type="button"
                          aria-label="More people"
                          disabled={state.peopleCount >= MAX_GROUP}
                          onClick={() => {
                            setState((current) => ({
                              ...current,
                              peopleCount: Math.min(MAX_GROUP, current.peopleCount + 1),
                            }));
                          }}
                          className="inline-flex size-11 items-center justify-center rounded-button text-ink hover:bg-divider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Plus aria-hidden size={18} strokeWidth={2} />
                        </button>
                      </div>
                    </div>
                  )}

                  {audience !== 'one' && (
                    <fieldset className="mt-3">
                      <legend className="mb-2 text-sm font-bold text-ink">Price is for</legend>
                      <div className="flex flex-wrap gap-2">
                        <Chip
                          selected={state.perPerson}
                          onClick={() => {
                            setState((current) => ({ ...current, perPerson: true }));
                          }}
                        >
                          Per person
                        </Chip>
                        <Chip
                          selected={!state.perPerson}
                          onClick={() => {
                            setState((current) => ({ ...current, perPerson: false }));
                          }}
                        >
                          One price for everyone
                        </Chip>
                      </div>
                      {breakdown !== null ? (
                        <p className="mt-2 rounded-button bg-app px-3 py-2 text-sm font-bold text-ink tabular-nums">
                          {breakdown}
                        </p>
                      ) : (
                        <p className="mt-2 text-xs font-medium text-ink-muted">
                          Type the price in step 3 to see the total.
                        </p>
                      )}
                    </fieldset>
                  )}
                </Step>

                <Step number={3} title="Price">
                  <label htmlFor={priceId} className="mb-1 block text-sm font-bold text-ink">
                    {state.perPerson && state.peopleCount > 1
                      ? 'Price per person (EGP)'
                      : 'Price (EGP)'}
                  </label>
                  <input
                    id={priceId}
                    inputMode="numeric"
                    value={state.price}
                    onChange={(event) => {
                      const value = event.target.value;
                      setState((current) => ({ ...current, price: value }));
                    }}
                    onBlur={() => {
                      setTouched((current) => ({ ...current, price: true }));
                    }}
                    className={inputClass}
                    placeholder="e.g. 13,600"
                    aria-invalid={showPriceError}
                    aria-describedby={
                      showPriceError ? `${priceHintId} ${priceErrorId}` : priceHintId
                    }
                  />
                  <p id={priceHintId} className="mt-1 text-xs font-medium text-ink-muted">
                    Whole EGP only. For couples and groups, this is the price for one person or for
                    everyone together, as picked above.
                  </p>
                  {showPriceError && (
                    <p
                      id={priceErrorId}
                      role="alert"
                      className="mt-1 text-sm font-semibold text-danger"
                    >
                      {priceError}
                    </p>
                  )}
                </Step>

                <Step number={4} title="How long it lasts">
                  <fieldset>
                    <legend className="mb-2 text-sm font-bold text-ink">Duration</legend>
                    <div className="flex flex-wrap gap-2">
                      {DURATION_PRESETS.map((preset) => (
                        <Chip
                          key={preset.label}
                          selected={state.preset === preset.value}
                          onClick={() => {
                            setState((current) => ({ ...current, preset: preset.value }));
                          }}
                        >
                          {preset.label}
                        </Chip>
                      ))}
                      <Chip selected={state.preset === null} onClick={chooseOtherDuration}>
                        Other…
                      </Chip>
                    </div>
                  </fieldset>

                  {state.preset === null && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor={otherAmountId}
                          className="mb-1 block text-xs font-bold text-ink"
                        >
                          Length
                        </label>
                        <input
                          id={otherAmountId}
                          inputMode={state.otherUnit === 'months' ? 'decimal' : 'numeric'}
                          value={state.otherAmount}
                          onChange={(event) => {
                            const value = event.target.value;
                            setState((current) => ({ ...current, otherAmount: value }));
                          }}
                          onBlur={() => {
                            setTouched((current) => ({ ...current, other: true }));
                          }}
                          className={inputClass}
                          aria-invalid={showDurationError}
                          aria-describedby={showDurationError ? otherErrorId : undefined}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={otherUnitId}
                          className="mb-1 block text-xs font-bold text-ink"
                        >
                          Unit
                        </label>
                        <select
                          id={otherUnitId}
                          value={state.otherUnit}
                          onChange={(event) => {
                            const value = event.target.value as DurationUnit;
                            setState((current) => ({ ...current, otherUnit: value }));
                          }}
                          className={inputClass}
                        >
                          <option value="months">Months</option>
                          <option value="weeks">Weeks</option>
                          <option value="days">Days</option>
                        </select>
                      </div>
                      {showDurationError && (
                        <p
                          id={otherErrorId}
                          role="alert"
                          className="col-span-2 text-sm font-semibold text-danger"
                        >
                          {durationError}
                        </p>
                      )}
                    </div>
                  )}
                </Step>
              </div>

              <Card className="lg:col-start-2 lg:row-start-2">
                <h3 className="text-base font-extrabold text-ink">If you give a discount</h3>
                <p className="mt-0.5 text-xs font-medium text-ink-muted">
                  What members would pay, as an example.
                </p>
                {discountRows === null ? (
                  <p className="mt-3 text-sm font-medium text-ink-muted">
                    Type a price to see discount examples.
                  </p>
                ) : (
                  <dl className="mt-3 space-y-1.5">
                    {discountRows.map((row) => (
                      <div
                        key={row.percent}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <dt className="font-semibold text-ink-muted">{row.percent}% off</dt>
                        <dd className="font-bold text-ink tabular-nums">
                          {formatEGP(row.paidEgp)} EGP
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                <p className="mt-3 text-xs font-medium text-ink-muted">
                  Illustration only. A real discount is the list price minus what the member paid.
                </p>
              </Card>

              <Card className="lg:col-start-2 lg:row-start-3">
                <Switch
                  checked={state.sold}
                  onCheckedChange={(sold) => {
                    setState((current) => ({ ...current, sold }));
                  }}
                  aria-describedby={saleHintId}
                >
                  On sale
                </Switch>
                <p id={saleHintId} className="mt-1 text-xs font-medium text-ink-muted">
                  On sale packages can be suggested to leads and members. Turn this off to keep the
                  package hidden without deleting it.
                </p>
              </Card>

              <div className="space-y-3 lg:col-start-2 lg:row-start-4">
                {error !== null && (
                  <p
                    role="alert"
                    className="rounded-button bg-danger-soft px-3 py-2 text-sm font-semibold text-danger"
                  >
                    {error}
                  </p>
                )}
                <Button type="submit" disabled={!canSave} className="w-full">
                  {saving ? 'Saving…' : mode === 'edit' ? 'Save changes' : 'Save package'}
                </Button>
                <Button variant="ghost" disabled={saving} className="w-full" onClick={requestClose}>
                  Cancel
                </Button>
                {!valid && (
                  <p className="text-center text-xs font-medium text-ink-muted">
                    Fill in the package details to save.
                  </p>
                )}
                {valid && !dirty && mode === 'edit' && (
                  <p className="text-center text-xs font-medium text-ink-muted">No changes yet.</p>
                )}
                {mode === 'edit' && initial !== undefined && (
                  <div className="border-t border-divider pt-3">
                    <Button
                      variant="danger"
                      disabled={saving}
                      aria-label={`Delete ${initial.name}`}
                      className="w-full"
                      onClick={() => {
                        setDeleteOpen(true);
                      }}
                    >
                      Delete package
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </form>
        </div>
      </Modal>

      {deleteOpen && initial !== undefined && (
        <DeletePackageSheet
          item={initial}
          onClose={() => {
            setDeleteOpen(false);
          }}
          onDeleted={() => {
            setDeleteOpen(false);
            finish({ type: 'deleted' });
          }}
          onHidden={() => {
            setDeleteOpen(false);
            finish({ type: 'hidden' });
          }}
        />
      )}

      {confirmSave && (
        <Modal
          placement="center"
          layer={3}
          role="alertdialog"
          labelledBy={saveTitleId}
          onClose={() => {
            setConfirmSave(false);
          }}
        >
          <div className="space-y-3">
            <h2 id={saveTitleId} className="text-lg font-extrabold text-ink">
              Save changes to this package?
            </h2>
            <p className="text-sm font-medium text-ink-muted">
              It updates {state.name.trim()} for new suggestions and sales.
            </p>
            {changeSummary().length > 0 && (
              <ul className="list-disc space-y-0.5 pl-5 text-sm font-semibold text-ink">
                {changeSummary().map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button
                variant="ghost"
                onClick={() => {
                  setConfirmSave(false);
                }}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setConfirmSave(false);
                  void save();
                }}
                className="w-full sm:w-auto"
              >
                Save changes
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {confirmDiscard && (
        <Modal
          placement="center"
          layer={3}
          role="alertdialog"
          labelledBy={discardTitleId}
          onClose={() => {
            setConfirmDiscard(false);
          }}
        >
          <div className="space-y-3">
            <h2 id={discardTitleId} className="text-lg font-extrabold text-ink">
              Discard changes?
            </h2>
            <p className="text-sm font-medium text-ink-muted">
              Your changes to this package will not be saved.
            </p>
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button
                variant="ghost"
                onClick={() => {
                  setConfirmDiscard(false);
                }}
                className="w-full sm:w-auto"
              >
                Keep editing
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setConfirmDiscard(false);
                  finish({ type: 'cancel' });
                }}
                className="w-full sm:w-auto"
              >
                Discard changes
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
