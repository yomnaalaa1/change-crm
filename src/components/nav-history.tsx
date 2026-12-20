'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';

interface NavHistory {
  /** True when Yomna opened this page from another page inside the app. */
  canGoBack: () => boolean;
}

const NavHistoryContext = createContext<NavHistory>({ canGoBack: () => false });

/**
 * Remembers if there is an earlier app page to go back to.
 * A page opened directly (a refresh, a bookmark) has none, so "Back" uses a safe fallback.
 */
export function NavHistoryProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const depth = useRef(0);
  const lastPath = useRef(pathname);
  const poppedByBrowser = useRef(false);

  useEffect(() => {
    const onPop = () => {
      poppedByBrowser.current = true;
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  useEffect(() => {
    if (pathname === lastPath.current) return;
    lastPath.current = pathname;
    if (poppedByBrowser.current) {
      // Browser back/forward moved us. Back is the common case, so step down.
      poppedByBrowser.current = false;
      depth.current = Math.max(0, depth.current - 1);
    } else {
      depth.current += 1;
    }
  }, [pathname]);

  const value = useMemo<NavHistory>(() => ({ canGoBack: () => depth.current > 0 }), []);
  return <NavHistoryContext.Provider value={value}>{children}</NavHistoryContext.Provider>;
}

export function useNavHistory(): NavHistory {
  return useContext(NavHistoryContext);
}

/**
 * For a form opened from a page (Edit, Renew): after saving, go back to that page
 * and reload it, so Back does not show the same page twice.
 * If there is no earlier app page, open `href` instead.
 */
export function useFinishTo(href: string): () => void {
  const router = useRouter();
  const { canGoBack } = useNavHistory();
  return () => {
    if (canGoBack()) {
      router.back();
      router.refresh();
    } else {
      router.replace(href);
      router.refresh();
    }
  };
}
