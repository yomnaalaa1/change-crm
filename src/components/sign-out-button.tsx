import { LogOut } from 'lucide-react';

interface SignOutButtonProps {
  /** "icon" is for the phone header. "full" is for the sidebar. */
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
          className="inline-flex size-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <LogOut aria-hidden size={20} strokeWidth={2} />
        </button>
      ) : (
        <button
          type="submit"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-line px-4 text-sm font-bold text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <LogOut aria-hidden size={18} strokeWidth={2} />
          Sign out
        </button>
      )}
    </form>
  );
}
