'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface SwitchProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onChange' | 'role' | 'type' | 'children'
> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Visible label. Leave it out and pass aria-label when the label is shown elsewhere. */
  children?: ReactNode;
}

/** An accessible on/off switch with a 44px touch target. */
export function Switch({
  checked,
  onCheckedChange,
  disabled = false,
  className,
  children,
  onClick,
  ...props
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onCheckedChange(!checked);
      }}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-button text-sm font-bold text-ink',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      {...props}
    >
      {children !== undefined && <span>{children}</span>}
      <span
        aria-hidden
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition-colors motion-reduce:transition-none',
          checked ? 'border-brand bg-brand' : 'border-ink-muted bg-surface',
        )}
      >
        <span
          className={cn(
            'absolute top-1/2 size-4 -translate-y-1/2 rounded-full transition-transform motion-reduce:transition-none',
            checked ? 'left-[calc(100%-1.125rem)] bg-brand-ink' : 'left-0.5 bg-ink-muted',
          )}
        />
      </span>
    </button>
  );
}
