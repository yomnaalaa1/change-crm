import { LogOut } from 'lucide-react';

interface SignOutButtonProps {
  /** "icon" is for the phone top bar. "full" is for the sidebar. */
  variant?: 'full' | 'icon';
}

/** Posts to /auth/sign-out, which signs out and goes to the login page. */
export function SignOutButton({ variant = 'full' }: SignOutButtonProps) {
  return (
    <form action="/auth/sign-out" method="post">
      {variant === 'icon' ? (
        <button
          type="submit"
          aria-label="Sign out"
          className="inline-flex size-11 items-center justify-center rounded-button text-ink-muted"
        >
          <LogOut aria-hidden size={20} strokeWidth={2} />
        </button>
      ) : (
        <button
          type="submit"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-button bg-white/10 px-4 text-sm font-bold text-white"
        >
          <LogOut aria-hidden size={18} strokeWidth={2} />
          Sign out
        </button>
      )}
    </form>
  );
}
