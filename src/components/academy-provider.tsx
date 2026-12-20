'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import { ACADEMY_COOKIE, parseAcademy } from '@/lib/academy';
import type { Academy } from '@/lib/ids';

const CHANGE_EVENT = 'academy-change';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

interface AcademyContextValue {
  academy: Academy;
  setAcademy: (next: Academy) => void;
}

const AcademyContext = createContext<AcademyContextValue | null>(null);

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

// The <html data-academy="..."> attribute is the single source of truth.
function getSnapshot(): Academy {
  return parseAcademy(document.documentElement.dataset.academy);
}

function getServerSnapshot(): Academy {
  return 'change';
}

/** Holds the chosen academy, changes the look, and remembers the choice in a cookie. */
export function AcademyProvider({ children }: { children: ReactNode }) {
  const academy = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setAcademy = useCallback((next: Academy) => {
    document.documentElement.dataset.academy = next;
    document.cookie = `${ACADEMY_COOKIE}=${next}; path=/; max-age=${String(ONE_YEAR_SECONDS)}; SameSite=Lax`;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const value = useMemo(() => ({ academy, setAcademy }), [academy, setAcademy]);

  return <AcademyContext value={value}>{children}</AcademyContext>;
}

export function useAcademy(): AcademyContextValue {
  const context = useContext(AcademyContext);
  if (context === null) {
    throw new Error('useAcademy must be used inside AcademyProvider');
  }
  return context;
}
