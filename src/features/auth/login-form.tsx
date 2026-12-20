'use client';

import { useActionState, useId } from 'react';

import { Button } from '@/components/ui/button';
import type { LoginState } from '@/features/auth/schema';

interface LoginFormProps {
  /** The Server Action that signs in. It is passed in so the form can be tested. */
  action: (previous: LoginState, formData: FormData) => Promise<LoginState>;
  /** A message from the page, for example when the account is not allowed. */
  notice?: string | null;
}

const INPUT_CLASS =
  'min-h-11 w-full rounded-button border border-line bg-surface px-3 text-base font-medium text-ink';

export function LoginForm({ action, notice = null }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  const emailId = useId();
  const passwordId = useId();
  const message = state.error ?? notice;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div>
        <label htmlFor={emailId} className="mb-1 block text-sm font-bold text-ink">
          Email
        </label>
        <input
          id={emailId}
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <label htmlFor={passwordId} className="mb-1 block text-sm font-bold text-ink">
          Password
        </label>
        <input
          id={passwordId}
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={INPUT_CLASS}
        />
      </div>

      {message !== null && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {message}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}
