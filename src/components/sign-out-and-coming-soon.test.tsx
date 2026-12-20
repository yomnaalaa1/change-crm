import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ComingSoon } from '@/components/coming-soon';
import { SignOutButton } from '@/components/sign-out-button';

describe('SignOutButton', () => {
  it('posts to the sign out address', () => {
    const { container } = render(<SignOutButton />);
    const form = container.querySelector('form');
    expect(form).toHaveAttribute('action', '/auth/sign-out');
    expect(form).toHaveAttribute('method', 'post');
    expect(screen.getByRole('button', { name: 'Sign out' })).toHaveAttribute('type', 'submit');
  });

  it('the icon version still has a name for screen readers', () => {
    render(<SignOutButton variant="icon" />);
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });
});

describe('ComingSoon', () => {
  it('shows the page title and the phase', () => {
    render(<ComingSoon title="Leads" phase="Phase 5" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Leads' })).toBeInTheDocument();
    expect(screen.getByText('Leads is coming in Phase 5')).toBeInTheDocument();
  });
});
