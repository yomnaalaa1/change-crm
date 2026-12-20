import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CallLogForm, type CallLogInput } from '@/components/call-log-form';

function setup(onSave = vi.fn<(input: CallLogInput) => Promise<void>>().mockResolvedValue()) {
  const user = userEvent.setup();
  render(<CallLogForm onSave={onSave} today="2026-12-20" />);
  return { user, onSave };
}

describe('CallLogForm', () => {
  it('asks for a result first', async () => {
    const { user, onSave } = setup();
    await user.click(screen.getByRole('button', { name: 'Save call' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Pick what happened on the call.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('asks for the next date after a result that needs one', async () => {
    const { user, onSave } = setup();
    await user.click(screen.getByRole('button', { name: 'Interested' }));
    await user.click(screen.getByRole('button', { name: 'Save call' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Pick the next call date.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('saves the result, the next date and the note in 2 taps', async () => {
    const { user, onSave } = setup();
    await user.click(screen.getByRole('button', { name: 'Interested' }));
    await user.click(screen.getByRole('button', { name: 'Tomorrow' }));
    await user.type(screen.getByLabelText('Note (optional)'), '  Wants evenings  ');
    await user.click(screen.getByRole('button', { name: 'Save call' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        result: 'Interested',
        nextDate: '2026-12-21',
        note: 'Wants evenings',
      });
    });
  });

  it('calculates "In 3 days" and "Next week" from today', async () => {
    const { user, onSave } = setup();
    await user.click(screen.getByRole('button', { name: 'No answer' }));
    await user.click(screen.getByRole('button', { name: 'In 3 days' }));
    await user.click(screen.getByRole('button', { name: 'Save call' }));
    await waitFor(() => {
      expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ nextDate: '2026-12-23' }));
    });

    await user.click(screen.getByRole('button', { name: 'No answer' }));
    await user.click(screen.getByRole('button', { name: 'Next week' }));
    await user.click(screen.getByRole('button', { name: 'Save call' }));
    await waitFor(() => {
      expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ nextDate: '2026-12-27' }));
    });
  });

  it('does not ask for a next date when the lead is closed', async () => {
    const { user, onSave } = setup();
    await user.click(screen.getByRole('button', { name: 'Far' }));
    expect(screen.queryByText('Next call')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save call' }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({ result: 'Far', nextDate: null, note: '' });
    });
  });

  it('shows "Saving…" and disables the button while saving', async () => {
    let finish: () => void = () => undefined;
    const pending = vi.fn<(input: CallLogInput) => Promise<void>>(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const { user } = setup(pending);
    await user.click(screen.getByRole('button', { name: 'Not interested' }));
    await user.click(screen.getByRole('button', { name: 'Save call' }));

    const saving = await screen.findByRole('button', { name: 'Saving…' });
    expect(saving).toBeDisabled();

    finish();
    await screen.findByRole('button', { name: 'Save call' });
  });

  it('shows a plain-English error when saving fails and keeps the choices', async () => {
    const failing = vi
      .fn<(input: CallLogInput) => Promise<void>>()
      .mockRejectedValue(new Error('x'));
    const { user } = setup(failing);
    await user.click(screen.getByRole('button', { name: 'Not interested' }));
    await user.click(screen.getByRole('button', { name: 'Save call' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save the call');
    expect(screen.getByRole('button', { name: 'Not interested' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('clears the form after a successful save', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Far' }));
    await user.click(screen.getByRole('button', { name: 'Save call' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Far' })).toHaveAttribute('aria-pressed', 'false');
    });
  });
});
