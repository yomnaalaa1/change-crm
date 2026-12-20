import { Plus } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { AcademySwitch } from '@/components/academy-switch';
import { NAV_ITEMS } from '@/components/nav-items';
import { cn } from '@/lib/cn';
import type { Academy } from '@/lib/ids';

interface SidebarProps {
  activeHref: string;
  academy: Academy;
  onAcademyChange: (next: Academy) => void;
  /** Show it in the page flow, at any width (for the style guide). */
  inline?: boolean;
  /** Placed at the bottom, for example the Sign out button. */
  footer?: ReactNode;
}

/** Laptop sidebar: logo, academy switch, 5 menu items, "+ Add member". */
export function Sidebar({
  activeHref,
  academy,
  onAcademyChange,
  inline = false,
  footer,
}: SidebarProps) {
  return (
    <aside
      className={cn(
        'w-56 shrink-0 flex-col gap-5 bg-brand-sidebar p-4 text-white',
        inline ? 'flex rounded-card' : 'hidden lg:sticky lg:top-0 lg:flex lg:h-screen',
      )}
    >
      <p className="text-lg font-extrabold">Sales CRM</p>
      <AcademySwitch value={academy} onChange={onAcademyChange} tone="onDark" />

      <nav aria-label="Main">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === activeHref;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-button px-3 text-sm',
                    active ? 'bg-white/15 font-extrabold' : 'font-semibold text-white/80',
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

      <Link
        href="/members/new"
        className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-button bg-brand-soft px-4 text-sm font-bold text-brand-soft-ink"
      >
        <Plus aria-hidden size={18} strokeWidth={2} />
        Add member
      </Link>
      {footer}
    </aside>
  );
}
