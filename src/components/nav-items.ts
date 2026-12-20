import { CalendarDays, PhoneCall, RefreshCw, Users, Wallet, type LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** The same 5 items on the phone bottom bar and the laptop sidebar. */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'Today', icon: CalendarDays },
  { href: '/leads', label: 'Leads', icon: PhoneCall },
  { href: '/members', label: 'Members', icon: Users },
  { href: '/renewals', label: 'Renewals', icon: RefreshCw },
  { href: '/money', label: 'Money', icon: Wallet },
];

/** Which menu item is current for a page address. /members/new counts as Members. */
export function activeNavHref(pathname: string): string | null {
  const matches = NAV_ITEMS.filter((item) =>
    item.href === '/'
      ? pathname === '/'
      : pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return matches[0]?.href ?? null;
}
