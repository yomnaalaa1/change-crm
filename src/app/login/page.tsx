import type { Metadata } from 'next';

import { LogoMark } from '@/components/logo-mark';
import { Card } from '@/components/ui/card';
import { signIn } from '@/features/auth/actions';
import { LoginForm } from '@/features/auth/login-form';

export const metadata: Metadata = {
  title: 'Sign in — Change & X Fit CRM',
};

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;
  const notice =
    error === 'not-allowed'
      ? 'This account is not allowed to use the CRM. Sign in as the owner.'
      : null;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-5 px-4 py-10">
      <div>
        <div className="mb-4 flex gap-3">
          <LogoMark academy="change" size={52} />
          <LogoMark academy="xfit" size={52} />
        </div>
        <h1 className="text-2xl font-extrabold text-ink">Change &amp; X Fit CRM</h1>
        <p className="mt-1 text-sm font-medium text-ink-muted">Sign in to continue.</p>
      </div>
      <Card>
        <LoginForm action={signIn} notice={notice} />
      </Card>
    </main>
  );
}
