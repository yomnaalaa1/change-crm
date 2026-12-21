'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { ArchiveDialog, type ArchiveItem } from '@/features/members/archive-dialog';

interface SelectionValue {
  selected: Record<string, string>;
  toggle: (id: string, label: string) => void;
  setMany: (items: readonly ArchiveItem[], on: boolean) => void;
  clear: () => void;
}

const SelectionContext = createContext<SelectionValue | null>(null);

function useSelection(): SelectionValue {
  const value = useContext(SelectionContext);
  if (value === null) throw new Error('Selection parts must be inside SelectionProvider.');
  return value;
}

/** A copy of the record without these keys (no `delete`, which the lint rules forbid). */
function without(record: Record<string, string>, keys: readonly string[]): Record<string, string> {
  const drop = new Set(keys);
  return Object.fromEntries(Object.entries(record).filter(([key]) => !drop.has(key)));
}

/** Remembers which rows are ticked (id -> name). */
export function SelectionProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<Record<string, string>>({});
  const value = useMemo<SelectionValue>(
    () => ({
      selected,
      toggle: (id, label) =>
        setSelected((current) =>
          id in current ? without(current, [id]) : { ...current, [id]: label },
        ),
      setMany: (items, on) =>
        setSelected((current) =>
          on
            ? { ...current, ...Object.fromEntries(items.map((item) => [item.id, item.label])) }
            : without(
                current,
                items.map((item) => item.id),
              ),
        ),
      clear: () => setSelected({}),
    }),
    [selected],
  );
  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>;
}

const BOX = 'size-5 cursor-pointer accent-[var(--color-brand)]';

export function RowCheckbox({ id, label }: ArchiveItem) {
  const { selected, toggle } = useSelection();
  return (
    <label className="inline-flex size-11 items-center justify-center">
      <input
        type="checkbox"
        className={BOX}
        checked={id in selected}
        onChange={() => toggle(id, label)}
        aria-label={`Select ${label}`}
      />
    </label>
  );
}

/** Ticks or unticks every row on this page. */
export function SelectAllCheckbox({ items }: { items: readonly ArchiveItem[] }) {
  const { selected, setMany } = useSelection();
  const all = items.length > 0 && items.every((item) => item.id in selected);
  return (
    <label className="inline-flex size-11 items-center justify-center">
      <input
        type="checkbox"
        className={BOX}
        checked={all}
        onChange={() => setMany(items, !all)}
        aria-label="Select all members on this page"
      />
    </label>
  );
}

/** Shows when something is ticked: how many, and the Delete / Restore button. */
export function BulkBar({ archived }: { archived: boolean }) {
  const { selected, clear } = useSelection();
  const items = Object.entries(selected).map(([id, label]) => ({ id, label }));
  if (items.length === 0) return null;
  return (
    <div
      role="region"
      aria-label="Selected members"
      className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-surface p-3 shadow-card"
    >
      <p className="text-sm font-bold text-ink" aria-live="polite">
        {items.length} selected
      </p>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={clear}>
          Clear
        </Button>
        <ArchiveDialog
          items={items}
          mode={archived ? 'restore' : 'archive'}
          onDone={clear}
          trigger={
            <Button variant={archived ? 'primary' : 'danger'}>
              {archived ? 'Restore selected' : 'Delete selected'}
            </Button>
          }
        />
      </div>
    </div>
  );
}
