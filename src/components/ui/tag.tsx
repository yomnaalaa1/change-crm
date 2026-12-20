import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

export type TagTone =
  'neutral' | 'ladies' | 'mixed' | 'juniors' | 'success' | 'info' | 'warning' | 'danger' | 'purple';

const TONES: Record<TagTone, string> = {
  neutral: 'bg-divider text-ink-muted',
  ladies: 'bg-tag-ladies text-tag-ladies-ink',
  mixed: 'bg-tag-mixed text-tag-mixed-ink',
  juniors: 'bg-tag-juniors text-tag-juniors-ink',
  success: 'bg-success-soft text-success',
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  purple: 'bg-purple-soft text-purple',
};

interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: TagTone;
}

/** A small coloured label (program, source, days left). It always has text. */
export function Tag({ tone = 'neutral', className, ...props }: TagProps) {
  return (
    <span
      className={cn(
        'inline-block rounded-tag px-2 py-0.5 text-xs font-bold whitespace-nowrap',
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
