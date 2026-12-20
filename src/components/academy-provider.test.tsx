import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AcademyProvider, useAcademy } from '@/components/academy-provider';

function Probe() {
  const { academy, setAcademy } = useAcademy();
  return (
    <div>
      <p>Current: {academy}</p>
      <button
        onClick={() => {
          setAcademy('xfit');
        }}
      >
        Go X Fit
      </button>
      <button
        onClick={() => {
          setAcademy('change');
        }}
      >
        Go Change
      </button>
    </div>
  );
}

afterEach(() => {
  delete document.documentElement.dataset.academy;
  document.cookie = 'academy=; max-age=0; path=/';
});

describe('AcademyProvider', () => {
  it('starts with Change', () => {
    render(
      <AcademyProvider>
        <Probe />
      </AcademyProvider>,
    );
    expect(screen.getByText('Current: change')).toBeInTheDocument();
  });

  it('changes the theme attribute, remembers the choice in a cookie and updates the screen', async () => {
    const user = userEvent.setup();
    render(
      <AcademyProvider>
        <Probe />
      </AcademyProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Go X Fit' }));
    expect(document.documentElement.dataset.academy).toBe('xfit');
    expect(document.cookie).toContain('academy=xfit');
    expect(screen.getByText('Current: xfit')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Go Change' }));
    expect(document.documentElement.dataset.academy).toBe('change');
    expect(screen.getByText('Current: change')).toBeInTheDocument();
  });

  it('picks up a theme that was already set before React started', () => {
    document.documentElement.dataset.academy = 'xfit';
    render(
      <AcademyProvider>
        <Probe />
      </AcademyProvider>,
    );
    expect(screen.getByText('Current: xfit')).toBeInTheDocument();
  });

  it('refuses to be used without the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow('useAcademy must be used inside AcademyProvider');
    spy.mockRestore();
  });
});
