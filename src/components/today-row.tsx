import { MessageSquare, Phone } from 'lucide-react';
import Link from 'next/link';

import type { PreviewRow } from '@/features/today/preview';
import { cn } from '@/lib/cn';
import { initials } from '@/lib/initials';

const AVATAR_TONES = [
  'bg-avatar-1',
  'bg-avatar-2',
  'bg-avatar-3',
  'bg-avatar-4',
  'bg-avatar-5',
] as const;

function avatarToneClass(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length] ?? 'bg-avatar-1';
}

export function Avatar({
  name,
  seed,
  large = false,
}: {
  name: string;
  seed: string;
  large?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex flex-none items-center justify-center rounded-full font-bold text-avatar-ink',
        large ? 'size-11 text-[14px]' : 'size-9 text-[12px]',
        avatarToneClass(seed),
      )}
    >
      {initials(name)}
    </span>
  );
}

/** Round call button: dials a valid phone, otherwise opens the person's page. */
export function CallLink({
  row,
  large = false,
}: {
  row: Pick<PreviewRow, 'name' | 'phone' | 'phoneValid' | 'href'>;
  large?: boolean;
}) {
  const digits = row.phone?.replace(/\D/g, '') ?? '';
  const callable = row.phoneValid && digits !== '';
  const className = cn(
    'flex flex-none items-center justify-center rounded-full bg-hero text-hero-ink',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
    large ? 'size-[42px]' : 'size-9',
  );
  const icon = <Phone aria-hidden size={large ? 19 : 17} strokeWidth={2} />;
  const label = `Call ${row.name}`;

  if (callable) {
    return (
      <a href={`tel:+${digits}`} aria-label={label} className={className}>
        {icon}
      </a>
    );
  }
  return (
    <Link href={row.href} aria-label={label} className={className}>
      {icon}
    </Link>
  );
}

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

      {row.badge === undefined && <CallLink row={row} large={phoneList} />}
    </div>
  );
}
