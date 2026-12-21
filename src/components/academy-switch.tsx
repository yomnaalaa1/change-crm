import { ACADEMY_LABELS } from '@/lib/academy';
import { cn } from '@/lib/cn';
import type { Academy } from '@/lib/ids';

interface AcademySwitchProps {
  value: Academy;
  onChange: (next: Academy) => void;
  /** Kept for the dark sidebar callers. The tokens already handle both themes. */
  tone?: 'default' | 'onDark';
}

const ACADEMIES: readonly Academy[] = ['change', 'xfit'];

/** Segmented control: Change / X Fit. */
export function AcademySwitch({ value, onChange }: AcademySwitchProps) {
  return (
    <div
      role="group"
      aria-label="Academy"
      className="inline-flex w-full rounded-full bg-switch-track p-1"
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
              'min-h-10 flex-1 rounded-full px-4 py-2 text-[13px] font-bold transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              selected ? 'bg-hero text-hero-ink' : 'text-ink-muted',
            )}
          >
            {ACADEMY_LABELS[academy]}
          </button>
        );
      })}
    </div>
  );
}
