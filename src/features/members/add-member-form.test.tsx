import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AcademyProvider } from '@/components/academy-provider';
import { AddMemberForm } from '@/features/members/add-member-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

function setup(action = vi.fn()) {
  render(
    <AcademyProvider>
      <AddMemberForm suggestedId="cf600" packages={[]} action={action} />
    </AcademyProvider>,
  );
  return action;
}

describe('AddMemberForm', () => {
  it('shows the suggested ID and does not save before it is confirmed', async () => {
    const user = userEvent.setup();
    const action = setup();
    expect(screen.getByText('cf600')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^Name/), 'Mona Ali');
    await user.click(screen.getByRole('button', { name: 'Save member' }));
    expect(await screen.findByText('Confirm the ID first.')).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  it('sends the confirmed ID', async () => {
    const user = userEvent.setup();
    const action = setup(vi.fn().mockResolvedValue({ status: 'created', personId: 'p1' }));
    await user.type(screen.getByLabelText(/^Name/), 'Mona Ali');
    await user.click(screen.getByRole('button', { name: 'Confirm cf600' }));
    await user.click(screen.getByRole('button', { name: 'Save member' }));
    expect(action).toHaveBeenCalledWith(
      expect.objectContaining({ memberId: 'cf600', name: 'Mona Ali' }),
    );
  });

  it('asks again when the next ID changed', async () => {
    const user = userEvent.setup();
    setup(vi.fn().mockResolvedValue({ status: 'id-changed', suggestedId: 'cf601' }));
    await user.type(screen.getByLabelText(/^Name/), 'Mona Ali');
    await user.click(screen.getByRole('button', { name: 'Confirm cf600' }));
    await user.click(screen.getByRole('button', { name: 'Save member' }));
    expect(await screen.findByText(/changed to cf601/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm cf601' })).toBeInTheDocument();
  });
});
