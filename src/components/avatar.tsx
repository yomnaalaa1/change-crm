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

/** Round initials avatar. The colour comes from the person's id, so it stays the same. */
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
