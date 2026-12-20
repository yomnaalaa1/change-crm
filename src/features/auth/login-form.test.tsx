import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { LoginState } from '@/features/auth/schema';

import { LoginForm } from './login-form';

type Action = (previous: LoginState, formData: FormData) => Promise<LoginState>;

describe('LoginForm', () => {
  it('has labelled email and password fields and a sign in button', () => {
    render(<LoginForm action={vi.fn<Action>().mockResolvedValue({ error: null })} />);
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('sends what was typed to the action', async () => {
    const user = userEvent.setup();
    const action = vi.fn<Action>().mockResolvedValue({ error: null });
    render(<LoginForm action={action} />);

    await user.type(screen.getByLabelText('Email'), 'yomna@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(action).toHaveBeenCalledTimes(1);
    });
    const formData = action.mock.calls[0]?.[1];
    expect(formData?.get('email')).toBe('yomna@example.com');
    expect(formData?.get('password')).toBe('secret');
  });

  it('shows the error from the action in plain English', async () => {
    const user = userEvent.setup();
    const action = vi
      .fn<Action>()
      .mockResolvedValue({ error: 'Email or password is wrong. Try again.' });
    render(<LoginForm action={action} />);

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email or password is wrong. Try again.',
    );
  });

  it('shows a notice from the page when there is no error yet', () => {
    render(
      <LoginForm
        action={vi.fn<Action>().mockResolvedValue({ error: null })}
        notice="This account is not allowed to use the CRM."
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('not allowed');
  });

  it('shows "Signing in…" and disables the button while waiting', async () => {
    const user = userEvent.setup();
    let finish: (state: LoginState) => void = () => undefined;
    const action = vi.fn<Action>(
      () =>
        new Promise<LoginState>((resolve) => {
          finish = resolve;
        }),
    );
    render(<LoginForm action={action} />);

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    const waiting = await screen.findByRole('button', { name: 'Signing in…' });
    expect(waiting).toBeDisabled();

    finish({ error: null });
    await screen.findByRole('button', { name: 'Sign in' });
  });
});
