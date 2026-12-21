import { PhoneCall, Plus } from 'lucide-react';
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
        'w-[232px] shrink-0 flex-col bg-surface px-4 py-6 text-ink',
        inline
          ? 'flex rounded-card'
          : 'hidden border-r border-line lg:sticky lg:top-0 lg:flex lg:h-screen',
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-[38px] rotate-[-8deg] items-center justify-center rounded-[13px] bg-accent text-accent-ink">
          <PhoneCall aria-hidden size={20} strokeWidth={2} />
        </span>
        <span className="font-display text-[21px] font-extrabold text-ink">Sales CRM</span>
      </div>

      <div className="mt-[22px] mb-[18px]">
        <AcademySwitch value={academy} onChange={onAcademyChange} />
      </div>

      <nav aria-label="Main">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === activeHref;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-[16px] px-[14px] py-3 text-[15px] font-bold',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                    active ? 'bg-hero text-hero-ink' : 'text-ink',
                  )}
                >
                  <Icon
                    aria-hidden
                    size={21}
                    strokeWidth={2}
                    className={active ? 'text-hero-ink' : 'text-ink-muted'}
                  />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Link
        href="/members/new"
        className="mt-auto inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-accent px-4 text-[15px] font-bold text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <Plus aria-hidden size={18} strokeWidth={2.4} />
        Add member
      </Link>
      {footer !== undefined && <div className="mt-2">{footer}</div>}
    </aside>
  );
}
