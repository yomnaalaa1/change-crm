'use server';

import { redirect } from 'next/navigation';

import { firstLoginError, loginSchema, type LoginState } from '@/features/auth/schema';
import { MISSING_ENV_MESSAGE } from '@/lib/env';
import { createClient } from '@/lib/supabase/server';

function text(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value : '';
}

export async function signIn(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const input = { email: text(formData.get('email')), password: text(formData.get('password')) };

  const problem = firstLoginError(input);
  if (problem !== null) {
    return { error: problem };
  }

  const parsed = loginSchema.parse(input);

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed);
    if (error !== null) {
      return { error: 'Email or password is wrong. Try again.' };
    }
  } catch {
    return { error: MISSING_ENV_MESSAGE };
  }

  redirect('/');
}
