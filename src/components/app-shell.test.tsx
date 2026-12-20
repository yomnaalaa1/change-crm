import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AcademyProvider } from '@/components/academy-provider';
import { AppShell } from '@/components/app-shell';

const navigation = vi.hoisted(() => ({ pathname: '/leads' }));

vi.mock('next/navigation', () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

afterEach(() => {
  navigation.pathname = '/leads';
  delete document.documentElement.dataset.academy;
  document.cookie = 'academy=; max-age=0; path=/';
});

function renderShell() {
  return render(
    <AcademyProvider>
      <AppShell>
        <h1>Page content</h1>
      </AppShell>
    </AcademyProvider>,
  );
}

describe('AppShell', () => {
  it('shows the page content', () => {
    renderShell();
    expect(screen.getByRole('heading', { name: 'Page content' })).toBeInTheDocument();
  });

  it('has the bottom bar with the current page marked', () => {
    renderShell();
    const navs = screen.getAllByRole('navigation', { name: 'Main' });
    // One is the sidebar (laptop) and one is the bottom bar (phone).
    expect(navs).toHaveLength(2);
    for (const nav of navs) {
      expect(within(nav).getByRole('link', { name: 'Leads' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(within(nav).getAllByRole('link')).toHaveLength(5);
    }
  });

  it('marks Members as current on the add member page', () => {
    navigation.pathname = '/members/new';
    renderShell();
    const [nav] = screen.getAllByRole('navigation', { name: 'Main' });
    expect(within(nav as HTMLElement).getByRole('link', { name: 'Members' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('has a "+" link to add a member and a way to sign out', () => {
    renderShell();
    const add = screen.getAllByRole('link', { name: 'Add member' });
    for (const link of add) {
      expect(link).toHaveAttribute('href', '/members/new');
    }
    // One in the sidebar (laptop) and one in the top bar (phone).
    expect(screen.getAllByRole('button', { name: 'Sign out' }).length).toBeGreaterThanOrEqual(1);
  });

  it('switching academy changes the theme', async () => {
    const user = userEvent.setup();
    renderShell();
    const [xfit] = screen.getAllByRole('button', { name: 'X Fit' });
    await user.click(xfit as HTMLElement);
    expect(document.documentElement.dataset.academy).toBe('xfit');
  });
});
