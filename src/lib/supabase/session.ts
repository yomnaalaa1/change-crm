import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

/**
 * Use at the top of every private layout.
 * - Not signed in: go to the login page.
 * - Signed in but not the owner: sign out and go to the login page with a message.
 */
export async function requireOwner(): Promise<void> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims == null) {
    redirect('/login');
  }

  const { data: isOwner, error } = await supabase.rpc('is_owner');
  if (error !== null || isOwner !== true) {
    redirect('/auth/not-allowed');
  }
}
