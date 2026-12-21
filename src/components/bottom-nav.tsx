import Link from 'next/link';

import { NAV_ITEMS } from '@/components/nav-items';
import { cn } from '@/lib/cn';

interface BottomNavProps {
  /** The href of the current page. */
  activeHref: string;
  /** Show it in the page flow instead of fixed to the bottom (for the style guide). */
  inline?: boolean;
}

/** Phone bottom bar with 5 items. Hidden on laptop screens. */
export function BottomNav({ activeHref, inline = false }: BottomNavProps) {
  return (
    <nav
      aria-label="Main"
      className={cn(
        'border-t border-line bg-surface',
        !inline && 'fixed inset-x-0 bottom-0 z-10 h-[78px] px-1.5 lg:hidden',
      )}
    >
      <ul className="grid h-full grid-cols-5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === activeHref;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-full min-h-16 flex-col items-center justify-center gap-[3px] text-[11px] font-bold',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                  active ? 'text-ink' : 'text-ink-muted',
                )}
              >
                <span
                  className={cn(
                    'flex h-8 w-[54px] items-center justify-center rounded-full',
                    active && 'bg-hero text-hero-ink',
                  )}
                >
                  <Icon aria-hidden size={21} strokeWidth={2} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
