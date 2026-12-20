import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { FixPhoneForm } from '@/features/members/fix-phone-form';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

const contactId = '3f1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d';

describe('FixPhoneForm', () => {
  it('shows why the phone is flagged and sends the new number', async () => {
    const user = userEvent.setup();
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(<FixPhoneForm contactId={contactId} note="wrong length - check" action={action} />);
    expect(screen.getByText(/wrong length - check/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Correct phone'), '01015336450');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(action).toHaveBeenCalledWith({ contactId, phone: '01015336450' });
    expect(refresh).toHaveBeenCalled();
  });

  it('shows the error when the phone is refused', async () => {
    const user = userEvent.setup();
    const action = vi
      .fn()
      .mockResolvedValue({ ok: false, message: 'This phone already belongs to Mona.' });
    render(<FixPhoneForm contactId={contactId} note={null} action={action} />);
    await user.type(screen.getByLabelText('Correct phone'), '01015336450');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('This phone already belongs to Mona.')).toBeInTheDocument();
  });
});
