import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BackLink } from '@/components/back-link';
import { NavHistoryProvider } from '@/components/nav-history';

const nav = vi.hoisted(() => ({ pathname: '/renewals', back: vi.fn() }));

vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ back: nav.back, replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
}));

beforeEach(() => {
  nav.pathname = '/renewals';
  nav.back.mockClear();
});

function tree() {
  return (
    <NavHistoryProvider>
      <BackLink fallbackHref="/members">Back</BackLink>
    </NavHistoryProvider>
  );
}

function renderBack() {
  const view = render(tree());
  return { ...view, again: () => view.rerender(tree()) };
}

describe('BackLink', () => {
  it('links to the fallback page', () => {
    renderBack();
    expect(screen.getByRole('link', { name: /back/i })).toHaveAttribute('href', '/members');
  });

  it('opened directly: does not call router.back, lets the fallback link work', async () => {
    const user = userEvent.setup();
    renderBack();
    await user.click(screen.getByRole('link', { name: /back/i }));
    expect(nav.back).not.toHaveBeenCalled();
  });

  it('after moving between app pages: goes back to the page she came from', async () => {
    const user = userEvent.setup();
    const { again } = renderBack();
    nav.pathname = '/members/abc';
    await act(async () => {
      again();
    });
    await user.click(screen.getByRole('link', { name: /back/i }));
    expect(nav.back).toHaveBeenCalledTimes(1);
  });

  it('after the browser Back button: has nothing earlier to go to', async () => {
    const user = userEvent.setup();
    const { again } = renderBack();
    nav.pathname = '/members/abc';
    await act(async () => {
      again();
    });
    nav.pathname = '/renewals';
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate'));
      again();
    });
    await user.click(screen.getByRole('link', { name: /back/i }));
    expect(nav.back).not.toHaveBeenCalled();
  });
});
