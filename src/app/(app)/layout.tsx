import type { ReactNode } from 'react';

import { AppShell } from '@/components/app-shell';
import { requireOwner } from '@/lib/supabase/session';

export default async function PrivateLayout({
  children,
  modal,
}: {
  children: ReactNode;
  modal: ReactNode;
}) {
  await requireOwner();
  return (
    <AppShell>
      {children}
      {modal}
    </AppShell>
  );
}
