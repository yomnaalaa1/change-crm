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
        !inline && 'fixed inset-x-0 bottom-0 z-10 lg:hidden',
      )}
    >
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === activeHref;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs',
                  active ? 'font-extrabold text-brand' : 'font-semibold text-ink-muted',
                )}
              >
                <Icon aria-hidden size={20} strokeWidth={2} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
