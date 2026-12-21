import { ArrowRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';

import { PersonRow } from '@/components/today-row';
import type { PreviewRow } from '@/features/today/preview';
import { cn } from '@/lib/cn';

interface TodayLaneProps {
  title: string;
  subtitle: string;
  count: number;
  icon: LucideIcon;
  /** Token colour classes for the tilted icon tile. */
  tone: string;
  rows: readonly PreviewRow[];
  href: string;
  emptyText: string;
}

/** One of the four desktop lane cards on Today. */
export function TodayLane({
  title,
  subtitle,
  count,
  icon: Icon,
  tone,
  rows,
  href,
  emptyText,
}: TodayLaneProps) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-2.5 rounded-[32px] bg-surface p-[14px] pt-[18px] shadow-card"
    >
      <div className="flex items-center justify-between px-1">
        <span
          className={cn(
            'flex size-[46px] rotate-[-7deg] items-center justify-center rounded-[16px]',
            tone,
          )}
        >
          <Icon aria-hidden size={24} strokeWidth={2} />
        </span>
        <span className="font-display text-[44px] leading-none font-extrabold text-ink tabular-nums">
          {count}
        </span>
      </div>

      <div className="px-1 pb-1">
        <h2 className="font-display text-[18px] font-extrabold text-ink">{title}</h2>
        <p className="text-[12px] font-semibold text-ink-muted">{subtitle}</p>
      </div>

      {rows.length === 0 ? (
        <p className="px-1 text-[12px] font-semibold text-ink-muted">{emptyText}</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {rows.map((row) => (
            <li key={row.id}>
              <PersonRow row={row} />
            </li>
          ))}
        </ul>
      )}

      <Link
        href={href}
        className="mt-auto flex h-[42px] items-center justify-center gap-1.5 rounded-full border-2 border-line text-[14px] font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        See all {count}
        <ArrowRight aria-hidden size={16} strokeWidth={2} />
      </Link>
    </section>
  );
}
