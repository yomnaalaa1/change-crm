'use client';

import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

import { useAcademy } from '@/components/academy-provider';
import { BottomNav } from '@/components/bottom-nav';
import { NavHistoryProvider } from '@/components/nav-history';
import { activeNavHref } from '@/components/nav-items';
import { Sidebar } from '@/components/sidebar';
import { SignOutButton } from '@/components/sign-out-button';

/**
 * The frame around every private page.
 * Laptop: sidebar on the left.
 * Phone: bottom bar with 5 items; pages show their own header and academy switch.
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
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-[18px] pb-[102px] lg:px-8 lg:pt-7 lg:pb-8">
          <NavHistoryProvider>{children}</NavHistoryProvider>
        </main>
      </div>

      <BottomNav activeHref={activeHref} />
    </div>
  );
}
