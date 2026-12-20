import { ACADEMY_LABELS } from '@/lib/academy';
import { cn } from '@/lib/cn';
import type { Academy } from '@/lib/ids';

interface AcademySwitchProps {
  value: Academy;
  onChange: (next: Academy) => void;
  /** Use "onDark" inside the dark sidebar. */
  tone?: 'default' | 'onDark';
}

const ACADEMIES: readonly Academy[] = ['change', 'xfit'];

/** Segmented control: Change / X Fit. */
export function AcademySwitch({ value, onChange, tone = 'default' }: AcademySwitchProps) {
  const onDark = tone === 'onDark';

  return (
    <div
      role="group"
      aria-label="Academy"
      className={cn(
        'inline-flex w-full rounded-button p-1',
        onDark ? 'bg-white/10' : 'border border-line bg-divider',
      )}
    >
      {ACADEMIES.map((academy) => {
        const selected = academy === value;
        return (
          <button
            key={academy}
            type="button"
            aria-pressed={selected}
            onClick={() => {
              onChange(academy);
            }}
            className={cn(
              'min-h-11 flex-1 rounded-[10px] px-3 text-sm font-bold transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              selected
                ? onDark
                  ? 'bg-brand-soft text-brand-soft-ink'
                  : 'bg-brand text-brand-ink'
                : onDark
                  ? 'text-white/80'
                  : 'text-ink-muted',
            )}
          >
            {ACADEMY_LABELS[academy]}
          </button>
        );
      })}
    </div>
  );
}
