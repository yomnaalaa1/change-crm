import { cn } from '@/lib/cn';

interface IdBadgeProps {
  /** For example cf512, 10618 or x14. */
  id: string;
  className?: string;
}

export function IdBadge({ id, className }: IdBadgeProps) {
  return (
    <span
      className={cn(
        'inline-block rounded-tag bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-soft-ink tabular-nums',
        className,
      )}
    >
      {id}
    </span>
  );
}
