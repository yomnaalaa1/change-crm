'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Tag } from '@/components/ui/tag';
import { setPackageSoldAction } from '@/features/packages/actions';
import { formatDuration, packageGroupKey, peopleLabel } from '@/features/packages/display';
import { GROUP_STYLE } from '@/features/packages/package-group-style';
import type { ManagedPackage } from '@/features/packages/types';
import { cn } from '@/lib/cn';
import type { Academy } from '@/lib/ids';
import { formatEGP } from '@/lib/money';

interface PackageCardProps {
  academy: Academy;
  item: ManagedPackage;
  onEdit: () => void;
}

/** One package in the price list. Tapping the card edits it; the switch hides or shows it. */
export function PackageCard({ academy, item, onEdit }: PackageCardProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const group = packageGroupKey(academy, item);
  const style = GROUP_STYLE[group];
  const Icon = style.icon;
  const each = item.perPerson && item.peopleCount > 1;

  function toggleSold(next: boolean) {
    setError(null);
    startTransition(async () => {
      const result = await setPackageSoldAction({ id: item.id, sold: next });
      if (!result.ok) setError(result.message);
      else router.refresh();
    });
  }

  return (
    <li>
      <Card className={cn('relative h-full', !item.sold && 'border-dashed')}>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${item.name}`}
          className="absolute inset-0 rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        />
        <div className="pointer-events-none relative z-10 flex h-full flex-col gap-3">
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className={cn(
                'flex size-11 shrink-0 -rotate-6 items-center justify-center rounded-button',
                item.sold ? style.tile : 'bg-divider text-ink-muted',
              )}
            >
              <Icon size={22} strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  'text-base leading-snug font-extrabold break-words',
                  item.sold ? 'text-ink' : 'text-ink-muted',
                )}
              >
                {item.name}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Tag>{formatDuration(item.duration)}</Tag>
                {item.peopleCount > 1 && <Tag>{peopleLabel(item.peopleCount)}</Tag>}
                {!item.sold && <Tag>Hidden</Tag>}
              </div>
            </div>
            <span className="pointer-events-auto relative z-20 shrink-0">
              <Switch
                checked={item.sold}
                onCheckedChange={toggleSold}
                disabled={pending}
                aria-label={`${item.name} on sale`}
              />
            </span>
          </div>
          <div className="mt-auto">
            <p
              className={cn(
                'text-lg font-extrabold tabular-nums',
                item.sold ? 'text-ink' : 'text-ink-muted',
              )}
            >
              {formatEGP(item.totalEgp)}{' '}
              <span className="text-xs font-semibold text-ink-muted">EGP</span>
            </p>
            {each && (
              <p className="text-xs font-semibold text-ink-muted tabular-nums">
                {formatEGP(item.priceEgp)} each
              </p>
            )}
          </div>
        </div>
      </Card>
      {error !== null && (
        <p role="alert" className="mt-1.5 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </li>
  );
}
