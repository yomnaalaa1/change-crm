import type { ReactNode } from 'react';

import { AppShell } from '@/components/app-shell';
import { requireOwner } from '@/lib/supabase/session';

export default async function PrivateLayout({ children }: { children: ReactNode }) {
  await requireOwner();
  return <AppShell>{children}</AppShell>;
}
