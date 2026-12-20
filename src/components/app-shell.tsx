'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

import { useAcademy } from '@/components/academy-provider';
import { AcademySwitch } from '@/components/academy-switch';
import { BottomNav } from '@/components/bottom-nav';
import { NavHistoryProvider } from '@/components/nav-history';
import { activeNavHref } from '@/components/nav-items';
import { Sidebar } from '@/components/sidebar';
import { SignOutButton } from '@/components/sign-out-button';

/**
 * The frame around every private page.
 * Phone: academy switch + "+" at the top, bottom bar with 5 items.
 * Laptop: sidebar on the left.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { academy, setAcademy: chooseAcademy } = useAcademy();
  const router = useRouter();
  const setAcademy = (next: typeof academy) => {
    chooseAcademy(next);
    router.refresh();
  };
  const activeHref = activeNavHref(pathname) ?? '';

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar
        activeHref={activeHref}
        academy={academy}
        onAcademyChange={setAcademy}
        footer={<SignOutButton />}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-surface px-4 py-2 lg:hidden">
          <div className="min-w-0 flex-1">
            <AcademySwitch value={academy} onChange={setAcademy} />
          </div>
          <Link
            href="/members/new"
            aria-label="Add member"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-button bg-brand text-brand-ink"
          >
            <Plus aria-hidden size={20} strokeWidth={2} />
          </Link>
          <SignOutButton variant="icon" />
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-4 pb-24 lg:px-6 lg:pt-6 lg:pb-8">
          <NavHistoryProvider>{children}</NavHistoryProvider>
        </main>
      </div>

      <BottomNav activeHref={activeHref} />
    </div>
  );
}
