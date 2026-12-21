'use client';

// shadcn/ui Calendar (react-day-picker), using this project's colours (DESIGN.md tokens).
// Every day button is at least 44px tall so it is easy to tap on the iPhone.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker, type DayPickerProps } from 'react-day-picker';

import { cn } from '@/lib/cn';

export type CalendarProps = DayPickerProps;

function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      weekStartsOn={6}
      className={cn('p-1', className)}
      classNames={{
        months: 'relative flex flex-col',
        month: 'flex flex-col gap-2',
        month_caption: 'flex h-11 items-center justify-center px-12',
        caption_label: 'text-sm font-extrabold text-ink',
        nav: 'absolute inset-x-0 top-0 flex h-11 items-center justify-between',
        button_previous:
          'inline-flex size-11 items-center justify-center rounded-button text-ink hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand',
        button_next:
          'inline-flex size-11 items-center justify-center rounded-button text-ink hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand',
        month_grid: 'border-collapse',
        weekdays: 'flex',
        weekday: 'size-11 text-center text-xs leading-11 font-bold text-ink-muted',
        week: 'flex',
        day: 'size-11 p-0 text-center text-sm',
        day_button:
          'inline-flex size-11 items-center justify-center rounded-button font-semibold text-ink hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand',
        selected: '[&>button]:bg-brand [&>button]:text-brand-ink [&>button]:hover:bg-brand',
        today: '[&>button]:border [&>button]:border-brand [&>button]:font-extrabold',
        outside: '[&>button]:text-ink-muted',
        disabled:
          '[&>button]:cursor-not-allowed [&>button]:opacity-40 [&>button]:hover:bg-transparent',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: iconClass }) =>
          orientation === 'left' ? (
            <ChevronLeft aria-hidden className={cn('size-5', iconClass)} />
          ) : (
            <ChevronRight aria-hidden className={cn('size-5', iconClass)} />
          ),
      }}
      {...props}
    />
  );
}

export { Calendar };
