'use client';

// Date picker: a button that opens a calendar. Replaces the browser's own <input type="date">.
// The value is always text like `2026-12-20` (same as the old input), or '' when empty.
import { CalendarDays } from 'lucide-react';
import { useState } from 'react';

import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/cn';
import { dateFromString, dateToString } from '@/lib/date-picker-value';
import { formatDateLong, todayInCairo } from '@/lib/dates';

interface DatePickerProps {
  /** Put the same id on the <label htmlFor>. */
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  /** When set, a hidden field with this name is added so a plain <form> still sends the date. */
  name?: string;
  /** Earliest date that can be picked (`2026-12-20`). */
  min?: string;
  placeholder?: string;
  /** Shows a Clear button for fields that may stay empty. */
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
}

function DatePicker({
  id,
  value,
  onValueChange,
  name,
  min,
  placeholder = 'Pick a date',
  clearable = false,
  disabled = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = dateFromString(value);
  const minDate = dateFromString(min);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          className={cn(
            'inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-button border border-line bg-surface px-3 text-left text-base font-medium',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60',
            selected ? 'text-ink' : 'text-ink-muted',
            className,
          )}
        >
          <span>{selected ? formatDateLong(value) : placeholder}</span>
          <CalendarDays aria-hidden className="size-5 shrink-0 text-ink-muted" />
        </button>
      </PopoverTrigger>
      <PopoverContent>
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? minDate}
          today={dateFromString(todayInCairo())}
          disabled={minDate ? { before: minDate } : undefined}
          onSelect={(date) => {
            if (date) {
              onValueChange(dateToString(date));
              setOpen(false);
            }
          }}
        />
        {clearable && selected && (
          <button
            type="button"
            onClick={() => {
              onValueChange('');
              setOpen(false);
            }}
            className="mt-1 min-h-11 w-full rounded-button text-sm font-bold text-ink-muted hover:bg-brand-soft"
          >
            Clear date
          </button>
        )}
      </PopoverContent>
      {name !== undefined && <input type="hidden" name={name} value={value} />}
    </Popover>
  );
}

/** For plain <form> pages (like the members filters): keeps its own value and sends it under `name`. */
function DatePickerField({
  defaultValue = '',
  ...props
}: Omit<DatePickerProps, 'value' | 'onValueChange' | 'clearable'> & {
  name: string;
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  return <DatePicker {...props} value={value} onValueChange={setValue} clearable />;
}

export { DatePicker, DatePickerField };
export type { DatePickerProps };
