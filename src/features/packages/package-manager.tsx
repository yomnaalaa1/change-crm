'use client';

import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { StatTile } from '@/components/ui/stat-tile';
import { Toast } from '@/components/ui/toast';
import {
  filterPackages,
  groupPackages,
  packageStats,
  type PackageStatusFilter,
} from '@/features/packages/display';
import { PackageCard } from '@/features/packages/package-card';
import { PackageEditor } from '@/features/packages/package-editor';
import { GROUP_STYLE } from '@/features/packages/package-group-style';
import type { ManagedPackage, PackageEditorResult } from '@/features/packages/types';
import { cn } from '@/lib/cn';
import type { Academy } from '@/lib/ids';
import { formatEGP } from '@/lib/money';

interface PackageManagerProps {
  academy: Academy;
  packages: readonly ManagedPackage[];
}

type EditorTarget = { mode: 'add' } | { mode: 'edit'; id: string };

const FILTERS: readonly { value: PackageStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'on-sale', label: 'On sale' },
  { value: 'hidden', label: 'Hidden' },
];

/** The package price list: stats, filters, grouped cards, and the add/edit screen. */
export function PackageManager({ academy, packages }: PackageManagerProps) {
  const router = useRouter();
  const headingBase = useId();
  const [filter, setFilter] = useState<PackageStatusFilter>('all');
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast === null) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 2500);
    return () => {
      window.clearTimeout(timer);
    };
  }, [toast]);

  const stats = packageStats(packages);
  const filtered = filterPackages(packages, filter);
  const groups = groupPackages(academy, filtered);
  const editing =
    editor?.mode === 'edit' ? packages.find((item) => item.id === editor.id) : undefined;
  const editorOpen = editor?.mode === 'add' || (editor?.mode === 'edit' && editing !== undefined);

  function openAdd() {
    setEditor({ mode: 'add' });
  }

  function handleEditorClose(result: PackageEditorResult) {
    setEditor(null);
    if (result.type === 'saved') {
      setToast('Saved');
      router.refresh();
    } else if (result.type === 'deleted') {
      setToast('Package deleted');
      router.refresh();
    } else if (result.type === 'hidden') {
      setToast('Package hidden');
      router.refresh();
    }
  }

  const filterCounts: Record<PackageStatusFilter, number> = {
    all: packages.length,
    'on-sale': stats.onSale,
    hidden: stats.hidden,
  };

  return (
    <div className="space-y-4 pb-16 lg:pb-0">
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="hidden lg:block">
            <p className="text-base font-extrabold text-ink">Price list at a glance</p>
            <p className="text-xs font-medium text-ink-muted">
              Turn a package off sale to keep it out of suggestions without deleting it.
            </p>
          </div>
          <Button
            onClick={openAdd}
            className="fixed inset-x-4 bottom-20 z-20 shadow-card lg:static lg:inset-auto lg:shadow-none"
          >
            <Plus aria-hidden size={18} strokeWidth={2} />
            Add a package
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <StatTile value={stats.onSale} label="On sale" tone="success" />
          <StatTile value={stats.hidden} label="Hidden" />
          <div className="col-span-2 sm:col-span-1">
            <StatTile
              value={stats.averageOnSaleEgp === null ? '—' : formatEGP(stats.averageOnSaleEgp)}
              label="Average on-sale price (EGP)"
            />
          </div>
        </div>

        <div role="group" aria-label="Show packages" className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <Chip
              key={item.value}
              selected={filter === item.value}
              count={filterCounts[item.value]}
              onClick={() => {
                setFilter(item.value);
              }}
            >
              {item.label}
            </Chip>
          ))}
        </div>
      </Card>

      {packages.length === 0 ? (
        <EmptyState
          title="No packages yet"
          hint="Add a package so it can be suggested to leads and members."
        />
      ) : groups.length === 0 ? (
        <EmptyState
          title={filter === 'hidden' ? 'No hidden packages' : 'No packages on sale'}
          hint={
            filter === 'hidden'
              ? 'Packages you hide from sale will appear here.'
              : 'Turn a package on sale to offer it again.'
          }
          action={
            <Button
              variant="ghost"
              onClick={() => {
                setFilter('all');
              }}
            >
              Show all packages
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {groups.map((group) => {
            const headingId = `${headingBase}-${group.key}`;
            const style = GROUP_STYLE[group.key];
            const GroupIcon = style.icon;
            return (
              <section key={group.key} aria-labelledby={headingId} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className={cn(
                      'flex size-8 items-center justify-center rounded-button',
                      style.tile,
                    )}
                  >
                    <GroupIcon size={18} strokeWidth={2} />
                  </span>
                  <h2 id={headingId} className="text-base font-extrabold text-ink">
                    {group.label}
                  </h2>
                  <span className="text-xs font-semibold text-ink-muted tabular-nums">
                    {group.items.length}
                  </span>
                </div>
                <ul className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                  {group.items.map((item) => (
                    <PackageCard
                      key={item.id}
                      academy={academy}
                      item={item}
                      onEdit={() => {
                        setEditor({ mode: 'edit', id: item.id });
                      }}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {editorOpen && editor !== null && (
        <PackageEditor
          key={editor.mode === 'edit' ? editor.id : 'new'}
          academy={academy}
          mode={editor.mode}
          initial={editor.mode === 'edit' ? editing : undefined}
          onClose={handleEditorClose}
        />
      )}

      <Toast message={toast} />
    </div>
  );
}
