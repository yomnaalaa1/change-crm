import type { TagTone } from '@/components/ui/tag';
import { cn } from '@/lib/cn';

const VALUE_TONES: Partial<Record<TagTone, string>> = {
  success: 'text-success',
  info: 'text-info',
  warning: 'text-warning',
  danger: 'text-danger',
  purple: 'text-purple',
};

interface StatTileProps {
  value: number | string;
  label: string;
  tone?: TagTone;
}

/** A big number with a label (Call today, New leads, Expiring, Recover). */
export function StatTile({ value, label, tone = 'neutral' }: StatTileProps) {
  return (
    <div className="rounded-card border border-line bg-surface p-3.5 shadow-card">
      <p className={cn('text-[28px] leading-none font-extrabold tabular-nums', VALUE_TONES[tone])}>
        {value}
      </p>
      <p className="mt-1.5 text-xs font-semibold text-ink-muted">{label}</p>
    </div>
  );
}
