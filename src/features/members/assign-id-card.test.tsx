import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AcademyProvider } from '@/components/academy-provider';
import type { AssignIdResult } from '@/features/members/actions';
import { AssignIdCard } from '@/features/members/assign-id-card';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

const personId = '3f1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d';

type Action = (input: unknown) => Promise<AssignIdResult>;

function mockAction(result: AssignIdResult) {
  return vi.fn<Action>().mockResolvedValue(result);
}

function setup(action: Action) {
  render(
    <AcademyProvider>
      <AssignIdCard personId={personId} suggestedId="cf600" action={action} />
    </AcademyProvider>,
  );
}

describe('AssignIdCard', () => {
  it('shows the suggested ID and saves only after Confirm', async () => {
    const user = userEvent.setup();
    const action = mockAction({ status: 'saved' });
    setup(action);
    expect(screen.getByText('cf600')).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Confirm cf600' }));
    expect(action).toHaveBeenCalledWith({ personId, memberId: 'cf600', manual: false });
    expect(refresh).toHaveBeenCalled();
  });

  it('keeps the suggestion and lets Yomna type an ID herself', async () => {
    const user = userEvent.setup();
    const action = mockAction({ status: 'saved' });
    setup(action);
    await user.click(screen.getByRole('button', { name: 'Type an ID myself' }));
    expect(screen.getByRole('button', { name: 'Confirm cf600' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Type the ID yourself'), 'cf650');
    await user.click(screen.getByRole('button', { name: 'Save ID' }));
    expect(action).toHaveBeenCalledWith({ personId, memberId: 'cf650', manual: true });
  });

  it('asks again when the next ID changed', async () => {
    const user = userEvent.setup();
    setup(mockAction({ status: 'id-changed', suggestedId: 'cf601' }));
    await user.click(screen.getByRole('button', { name: 'Confirm cf600' }));
    expect(await screen.findByText(/changed to cf601/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm cf601' })).toBeInTheDocument();
  });

  it('shows an error from the server', async () => {
    const user = userEvent.setup();
    setup(
      vi.fn().mockResolvedValue({ status: 'error', message: 'This member already has an ID.' }),
    );
    await user.click(screen.getByRole('button', { name: 'Confirm cf600' }));
    expect(await screen.findByText('This member already has an ID.')).toBeInTheDocument();
  });
});
