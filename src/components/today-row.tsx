import { MessageSquare } from 'lucide-react';
import Link from 'next/link';

import { Avatar } from '@/components/avatar';
import { CallLink } from '@/components/call-link';
import type { PreviewRow } from '@/features/today/preview';
import { cn } from '@/lib/cn';

export { Avatar, CallLink };

/** One person in a desktop lane (compact) or in the phone call list (large, with note button). */
export function PersonRow({
  row,
  size = 'lane',
  showNote = false,
}: {
  row: PreviewRow;
  size?: 'lane' | 'phone';
  showNote?: boolean;
}) {
  const phoneList = size === 'phone';
  return (
    <div
      className={cn(
        'flex items-center',
        phoneList
          ? 'gap-3 rounded-[24px] bg-surface px-[14px] py-3 shadow-card'
          : 'gap-2.5 rounded-[20px] bg-row px-3 py-2.5',
      )}
    >
      <Avatar name={row.name} seed={row.id} large={phoneList} />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'truncate font-display font-extrabold text-ink',
            phoneList ? 'text-[16px]' : 'text-[15px]',
          )}
        >
          {row.name}
        </p>
        <p
          className={cn(
            'truncate font-semibold text-ink-muted',
            phoneList ? 'text-[12px]' : 'text-[12px] leading-[1.3]',
          )}
        >
          {row.detail}
        </p>
      </div>

      {row.badge !== undefined && (
        <span className="rounded-full bg-lane-ending-pill px-[9px] py-1 text-[12px] font-bold whitespace-nowrap text-lane-ending-pill-ink">
          {row.badge}
        </span>
      )}

      {showNote && (
        <Link
          href={row.href}
          aria-label={`Open ${row.name}`}
          className="flex size-[42px] flex-none items-center justify-center rounded-full bg-note text-note-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <MessageSquare aria-hidden size={19} strokeWidth={2} />
        </Link>
      )}

      {row.badge === undefined && (
        <CallLink
          name={row.name}
          phone={row.phone}
          phoneValid={row.phoneValid}
          fallbackHref={row.href}
          large={phoneList}
        />
      )}
    </div>
  );
}
