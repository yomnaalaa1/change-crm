import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { LeadActionsPanel } from '@/features/leads/lead-actions-panel';

const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
}));

function renderPanel(ok: boolean) {
  render(
    <LeadActionsPanel
      leadId="3f1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d"
      suggestion={null}
      packages={[]}
      confirmedName={null}
      afterSaveHref="/leads/next?called=1&skipped=0"
      skipHref="/leads/next?called=0&skipped=1"
      nextName="Sara Ahmed"
      logCall={() => Promise.resolve(ok ? { ok: true } : { ok: false, message: 'No' })}
      confirmPackage={() => Promise.resolve({ ok: true })}
    />,
  );
}

async function saveNotInterested() {
  await userEvent.click(screen.getByRole('button', { name: 'Not interested' }));
  await userEvent.click(screen.getByRole('button', { name: 'Save and next →' }));
}

describe('LeadActionsPanel in the queue', () => {
  it('opens the next lead after a saved call', async () => {
    replace.mockClear();
    renderPanel(true);
    await saveNotInterested();
    expect(replace).toHaveBeenCalledWith('/leads/next?called=1&skipped=0');
  });

  it('stays on the lead when saving fails', async () => {
    replace.mockClear();
    renderPanel(false);
    await saveNotInterested();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('has a Skip link and shows who is next', () => {
    renderPanel(true);
    expect(screen.getByRole('link', { name: 'Skip' })).toHaveAttribute(
      'href',
      '/leads/next?called=0&skipped=1',
    );
    expect(screen.getByText('Next: Sara Ahmed')).toBeInTheDocument();
  });
});
