import type { ButtonHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

/** Class names for a filter pill, so a link can look like a chip. */
export function chipClassName(selected: boolean, className?: string): string {
  return cn(
    'inline-flex min-h-11 items-center gap-2 rounded-chip border px-4 text-sm font-semibold',
    'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
    selected ? 'border-brand bg-brand text-brand-ink' : 'border-line bg-surface text-ink',
    className,
  );
}

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  count?: number;
}

/** A filter or choice pill. Selected = brand fill. */
export function Chip({
  selected = false,
  count,
  className,
  type = 'button',
  children,
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={chipClassName(selected, className)}
      {...props}
    >
      {children}
      {count !== undefined && (
        <span className="text-xs font-bold tabular-nums opacity-90">{count}</span>
      )}
    </button>
  );
}
