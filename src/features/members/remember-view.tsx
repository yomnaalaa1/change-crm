'use client';

import { useEffect } from 'react';

import type { MemberView } from '@/features/members/filters';

/** Saves the chosen view on this device for a year, so the page opens the same way next time. */
export function RememberView({ view }: { view: MemberView }) {
  useEffect(() => {
    // A plain cookie: it only holds "list", "cards" or "board".
    document.cookie = `members-view=${view}; path=/; max-age=31536000; samesite=lax`;
  }, [view]);
  return null;
}
