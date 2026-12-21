'use client';

import { useMemo, useSyncExternalStore } from 'react';

export interface ColumnOption {
  key: string;
  label: string;
}

const STORAGE_KEY = 'members-hidden-columns';
const EMPTY = '[]';
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function getSnapshot() {
  return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY;
}

function getServerSnapshot() {
  return EMPTY;
}

function parseHidden(raw: string): string[] {
  try {
    const saved: unknown = JSON.parse(raw);
    return Array.isArray(saved)
      ? saved.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    // A broken saved value is ignored: all columns show.
    return [];
  }
}

/** Lets Yomna hide table columns. The choice is kept on this device. */
export function ColumnVisibility({ columns }: { columns: readonly ColumnOption[] }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hidden = useMemo(() => parseHidden(raw), [raw]);

  function toggle(key: string) {
    const next = hidden.includes(key) ? hidden.filter((item) => item !== key) : [...hidden, key];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    listeners.forEach((listener) => listener());
  }

  // Only column keys from the fixed list are written into the style.
  const css = columns
    .filter((column) => hidden.includes(column.key))
    .map((column) => `[data-col="${column.key}"]{display:none}`)
    .join('');

  return (
    <details className="relative">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-full border-[1.5px] border-line bg-surface px-4 text-[14px] font-bold text-ink hover:bg-row [&::-webkit-details-marker]:hidden">
        Columns
      </summary>
      <div className="absolute right-0 z-10 mt-1 w-52 rounded-card border border-line bg-surface p-2 shadow-card">
        {columns.map((column) => (
          <label
            key={column.key}
            className="flex min-h-11 items-center gap-2 px-2 text-sm font-medium text-ink"
          >
            <input
              type="checkbox"
              checked={!hidden.includes(column.key)}
              onChange={() => toggle(column.key)}
              className="size-4"
            />
            {column.label}
          </label>
        ))}
      </div>
      {css !== '' && <style>{css}</style>}
    </details>
  );
}
