import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DeletePackageSheet } from './delete-package-sheet';

const actions = vi.hoisted(() => ({
  deletePackageAction: vi.fn(),
  setPackageSoldAction: vi.fn(),
}));

vi.mock('@/features/packages/actions', () => actions);

const item = { id: 'p1', name: '1 month', sold: true };

beforeEach(() => {
  vi.clearAllMocks();
  actions.deletePackageAction.mockResolvedValue({ ok: true });
  actions.setPackageSoldAction.mockResolvedValue({ ok: true });
});

afterEach(() => {
  document.body.style.overflow = '';
});

function setup(overrides: Partial<typeof item> = {}) {
  const onClose = vi.fn();
  const onDeleted = vi.fn();
  const onHidden = vi.fn();
  render(
    <DeletePackageSheet
      item={{ ...item, ...overrides }}
      onClose={onClose}
      onDeleted={onDeleted}
      onHidden={onHidden}
    />,
  );
  return { onClose, onDeleted, onHidden };
}

describe('DeletePackageSheet', () => {
  it('deletes only after confirmation in the bottom sheet', async () => {
    const user = userEvent.setup();
    const { onClose, onDeleted, onHidden } = setup();
    const sheet = screen.getByRole('alertdialog', { name: 'Delete 1 month?' });
    expect(within(sheet).getByText(/removes the package for good/)).toBeInTheDocument();

    await user.click(within(sheet).getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(actions.deletePackageAction).not.toHaveBeenCalled();

    await user.click(within(sheet).getByRole('button', { name: 'Delete for good' }));
    expect(actions.deletePackageAction).toHaveBeenCalledWith({ id: 'p1' });
    await waitFor(() => {
      expect(onDeleted).toHaveBeenCalledTimes(1);
    });
    expect(onHidden).not.toHaveBeenCalled();
  });

  it('says the package is in use and hides it instead', async () => {
    const user = userEvent.setup();
    actions.deletePackageAction.mockResolvedValue({
      ok: false,
      inUse: true,
      message: 'Members or leads use this package, so it cannot be deleted. Hide it instead.',
    });
    const { onDeleted, onHidden } = setup();

    await user.click(screen.getByRole('button', { name: 'Delete for good' }));
    expect(await screen.findByRole('heading', { name: '1 month is in use' })).toBeInTheDocument();
    expect(screen.getByText(/Members or leads use this package/)).toBeInTheDocument();
    expect(onDeleted).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Hide it instead' }));
    expect(actions.setPackageSoldAction).toHaveBeenCalledWith({ id: 'p1', sold: false });
    await waitFor(() => {
      expect(onHidden).toHaveBeenCalledTimes(1);
    });
  });

  it('does not offer Hide it instead when the in-use package is already hidden', async () => {
    const user = userEvent.setup();
    actions.deletePackageAction.mockResolvedValue({
      ok: false,
      inUse: true,
      message: 'Members or leads use this package, so it cannot be deleted. Hide it instead.',
    });
    const { onClose } = setup({ sold: false });

    await user.click(screen.getByRole('button', { name: 'Delete for good' }));
    expect(await screen.findByRole('heading', { name: '1 month is in use' })).toBeInTheDocument();
    expect(screen.getByText(/already hidden/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hide it instead' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows a delete error in the sheet and lets the user try again', async () => {
    const user = userEvent.setup();
    actions.deletePackageAction
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ ok: true });
    const { onDeleted } = setup();

    await user.click(screen.getByRole('button', { name: 'Delete for good' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not delete the package. Check your internet and try again.',
    );
    expect(onDeleted).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Delete for good' }));
    await waitFor(() => {
      expect(onDeleted).toHaveBeenCalledTimes(1);
    });
  });

  it('shows a server error and keeps the sheet open', async () => {
    const user = userEvent.setup();
    actions.deletePackageAction.mockResolvedValue({
      ok: false,
      message: 'That package was not found.',
    });
    const { onDeleted } = setup();

    await user.click(screen.getByRole('button', { name: 'Delete for good' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That package was not found.');
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('shows a hide error and stays in the in-use state', async () => {
    const user = userEvent.setup();
    actions.deletePackageAction.mockResolvedValue({ ok: false, inUse: true, message: 'In use.' });
    actions.setPackageSoldAction.mockResolvedValue({
      ok: false,
      message: 'Could not save. Check your internet and try again.',
    });
    const { onHidden } = setup();

    await user.click(screen.getByRole('button', { name: 'Delete for good' }));
    await screen.findByRole('heading', { name: '1 month is in use' });
    await user.click(screen.getByRole('button', { name: 'Hide it instead' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save. Check your internet and try again.',
    );
    expect(onHidden).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Hide it instead' })).toBeEnabled();
  });
});
