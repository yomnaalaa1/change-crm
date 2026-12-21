import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

export type TagTone =
  | 'neutral'
  | 'ladies'
  | 'mixed'
  | 'juniors'
  | 'money'
  | 'success'
  | 'info'
  | 'warning'
  | 'danger'
  | 'purple';

const TONES: Record<TagTone, string> = {
  neutral: 'bg-tag-neutral text-tag-neutral-ink',
  ladies: 'bg-tag-ladies text-tag-ladies-ink',
  mixed: 'bg-tag-mixed text-tag-mixed-ink',
  juniors: 'bg-tag-juniors text-tag-juniors-ink',
  money: 'bg-tag-money text-tag-money-ink',
  success: 'bg-success-soft text-success',
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  purple: 'bg-purple-soft text-purple',
};

interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: TagTone;
}

/** A small coloured pill (program, source, days left). It always has text. */
export function Tag({ tone = 'neutral', className, ...props }: TagProps) {
  return (
    <span
      className={cn(
        'inline-block rounded-full px-[9px] py-[3px] text-[12px] leading-[1.35] font-bold whitespace-nowrap',
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
