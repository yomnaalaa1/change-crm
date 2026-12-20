'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MouseEvent, ReactNode } from 'react';

import { useNavHistory } from '@/components/nav-history';

interface BackLinkProps {
  /** Where to go if there is no earlier app page (for example after a refresh). */
  fallbackHref: string;
  children: ReactNode;
}

/**
 * "← Back". Goes to the page Yomna came from, so filters and scroll position stay.
 * If she opened this page directly, it goes to `fallbackHref` instead.
 */
export function BackLink({ fallbackHref, children }: BackLinkProps) {
  const router = useRouter();
  const { canGoBack } = useNavHistory();

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    if (!canGoBack()) return; // Let the normal link go to the fallback.
    event.preventDefault();
    router.back();
  };

  return (
    <Link
      href={fallbackHref}
      onClick={onClick}
      className="inline-flex min-h-11 items-center text-sm font-bold text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <span aria-hidden>←&nbsp;</span>
      {children}
    </Link>
  );
}
