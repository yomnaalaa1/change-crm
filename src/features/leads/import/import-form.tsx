'use client';

import Link from 'next/link';
import { useId, useState, type ChangeEvent } from 'react';

import { useAcademy } from '@/components/academy-provider';
import { Button, buttonClassName } from '@/components/ui/button';
import type { ImportResult, PreviewResult } from '@/features/leads/import/actions';
import { LABEL_TEXT } from '@/features/leads/import/parse';

interface ImportLeadsFormProps {
  previewAction: (input: unknown) => Promise<PreviewResult>;
  importAction: (input: unknown) => Promise<ImportResult>;
}

type Step =
  | { name: 'edit' }
  | { name: 'preview'; result: Extract<PreviewResult, { status: 'ok' }> }
  | { name: 'done'; result: Extract<ImportResult, { status: 'done' }> };

const MAX_FILE_BYTES = 500_000;

/** Paste or upload, check the preview, then import. Two steps so nothing is saved by accident. */
export function ImportLeadsForm({ previewAction, importAction }: ImportLeadsFormProps) {
  const { academy } = useAcademy();
  const textId = useId();
  const fileId = useId();
  const [text, setText] = useState('');
  const [step, setStep] = useState<Step>({ name: 'edit' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const academyName = academy === 'xfit' ? 'X Fit' : 'Change';

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) return;
    if (file.size > MAX_FILE_BYTES) {
      setError('That file is too big. Use a CSV with up to 1000 rows.');
      return;
    }
    setError(null);
    setText(await file.text());
  }

  async function preview() {
    setError(null);
    setBusy(true);
    try {
      const result = await previewAction({ text });
      if (result.status === 'ok') setStep({ name: 'preview', result });
      else setError(result.message);
    } catch {
      setError('Could not check the list. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function runImport() {
    setError(null);
    setBusy(true);
    try {
      const result = await importAction({ text });
      if (result.status === 'done') setStep({ name: 'done', result });
      else setError(result.message);
    } catch {
      setError('Could not save. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (step.name === 'done') {
    const { counts } = step.result;
    const skipped =
      counts.existing_lead +
      counts.existing_member +
      counts.duplicate_in_list +
      counts.needs_checking;
    return (
      <div className="space-y-4 rounded-card border border-line bg-surface p-4" role="status">
        <p className="text-lg font-extrabold text-ink">
          {counts.created} new {counts.created === 1 ? 'lead' : 'leads'} added to {academyName}
        </p>
        <p className="text-sm font-medium text-ink-muted">
          {skipped} skipped: {counts.existing_lead} already leads, {counts.existing_member} already
          members, {counts.duplicate_in_list} twice in the list, {counts.needs_checking} with a
          number to check.
        </p>
        <div className="flex gap-2">
          <Link href="/leads" className={buttonClassName('primary')}>
            See leads
          </Link>
          <Button
            variant="ghost"
            onClick={() => {
              setText('');
              setStep({ name: 'edit' });
            }}
          >
            Import another list
          </Button>
        </div>
      </div>
    );
  }

  if (step.name === 'preview') {
    const { rows, counts } = step.result;
    return (
      <div className="space-y-4">
        <p className="text-base font-extrabold text-ink" role="status">
          {counts.created} will be added to {academyName}. {rows.length - counts.created} will be
          skipped.
        </p>
        <ul className="divide-y divide-line rounded-card border border-line bg-surface">
          {rows.map((row) => (
            <li
              key={`${row.line}-${row.rawPhone}`}
              className="flex items-center justify-between gap-3 px-3 py-2.5"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-ink">
                  {row.name === '' ? 'No name' : row.name}
                </span>
                <span className="block text-sm font-medium text-ink-muted" dir="ltr">
                  {row.rawPhone}
                </span>
              </span>
              <span
                className={
                  row.label === 'new'
                    ? 'shrink-0 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand-soft-ink'
                    : 'shrink-0 rounded-full bg-danger-soft px-2.5 py-1 text-xs font-bold text-danger'
                }
              >
                {LABEL_TEXT[row.label]}
              </span>
            </li>
          ))}
        </ul>
        {error !== null && (
          <p role="alert" className="text-sm font-bold text-danger">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <Button onClick={() => void runImport()} disabled={busy || counts.created === 0}>
            {busy
              ? 'Importing…'
              : `Import ${counts.created} ${counts.created === 1 ? 'lead' : 'leads'}`}
          </Button>
          <Button variant="ghost" onClick={() => setStep({ name: 'edit' })} disabled={busy}>
            Back to the list
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={textId} className="mb-1 block text-sm font-bold text-ink">
          Numbers for {academyName}
        </label>
        <textarea
          id={textId}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={10}
          dir="auto"
          placeholder={'Mona Ali, 01015336450\n01112223334'}
          className="w-full rounded-button border border-line bg-surface p-3 text-base font-medium text-ink"
        />
      </div>
      <div>
        <label htmlFor={fileId} className="mb-1 block text-sm font-bold text-ink">
          Or choose a CSV or text file
        </label>
        <input
          id={fileId}
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          onChange={(event) => void readFile(event)}
          className="block min-h-11 w-full text-sm font-medium text-ink"
        />
      </div>
      {error !== null && (
        <p role="alert" className="text-sm font-bold text-danger">
          {error}
        </p>
      )}
      <Button onClick={() => void preview()} disabled={busy || text.trim() === ''}>
        {busy ? 'Checking…' : 'Check the list'}
      </Button>
    </div>
  );
}
