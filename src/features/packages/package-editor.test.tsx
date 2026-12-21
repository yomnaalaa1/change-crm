import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PackageEditor } from './package-editor';
import type { ManagedPackage } from './types';

const actions = vi.hoisted(() => ({
  createPackageAction: vi.fn(),
  updatePackageAction: vi.fn(),
  deletePackageAction: vi.fn(),
  setPackageSoldAction: vi.fn(),
}));

vi.mock('@/features/packages/actions', () => actions);

const basePackage: ManagedPackage = {
  id: 'p1',
  name: '1 month',
  priceEgp: 4000,
  duration: '1 month',
  peopleCount: 1,
  perPerson: false,
  sold: true,
  totalEgp: 4000,
};

beforeEach(() => {
  vi.clearAllMocks();
  actions.createPackageAction.mockResolvedValue({ ok: true });
  actions.updatePackageAction.mockResolvedValue({ ok: true });
  actions.deletePackageAction.mockResolvedValue({ ok: true });
  actions.setPackageSoldAction.mockResolvedValue({ ok: true });
});

afterEach(() => {
  window.history.replaceState(null, '');
  document.body.style.overflow = '';
});

describe('PackageEditor add', () => {
  it('keeps Save disabled until the details are valid, previews live and saves', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'New package' });
    const save = within(dialog).getByRole('button', { name: 'Save package' });
    expect(save).toBeDisabled();

    await user.type(within(dialog).getByLabelText('Name'), 'Offer 30%');
    expect(save).toBeDisabled();

    await user.type(within(dialog).getByLabelText('Price (EGP)'), '13,600');
    expect(save).toBeEnabled();
    expect(within(dialog).getByText('Offer 30%')).toBeInTheDocument();
    expect(within(dialog).getByText('13,600')).toBeInTheDocument();
    expect(within(dialog).getByText('12,920 EGP')).toBeInTheDocument();
    expect(within(dialog).getByText('12,240 EGP')).toBeInTheDocument();
    expect(within(dialog).getByText('11,560 EGP')).toBeInTheDocument();
    expect(within(dialog).getByText('10,880 EGP')).toBeInTheDocument();

    await user.click(save);
    expect(actions.createPackageAction).toHaveBeenCalledWith({
      name: 'Offer 30%',
      priceEgp: 13600,
      duration: '1 month',
      peopleCount: 1,
      perPerson: false,
      sold: true,
    });
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith({ type: 'saved' });
    });
  });

  it('handles couples per person or one price, and steps the group size', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'New package' });

    await user.click(within(dialog).getByRole('radio', { name: /Couple/ }));
    expect(within(dialog).getByRole('radio', { name: /Couple/ })).toBeChecked();
    await user.type(within(dialog).getByLabelText('Price (EGP)'), '13600');
    expect(within(dialog).getByText('13,600 EGP in total for 2 people')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Per person' }));
    expect(within(dialog).getByLabelText('Price per person (EGP)')).toBeInTheDocument();
    expect(within(dialog).getByText('13,600 x 2 people = 27,200 EGP in total')).toBeInTheDocument();
    expect(within(dialog).getByText('27,200')).toBeInTheDocument();
    expect(within(dialog).getByText('13,600 each')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('radio', { name: /Group/ }));
    expect(within(dialog).getByRole('button', { name: 'Fewer people' })).toBeDisabled();
    await user.click(within(dialog).getByRole('button', { name: 'More people' }));
    expect(within(dialog).getByText('4 people')).toBeInTheDocument();
    expect(within(dialog).getByText('13,600 x 4 people = 54,400 EGP in total')).toBeInTheDocument();
    expect(within(dialog).getByText('Group of 4 people')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Name'), 'Squad');
    await user.click(within(dialog).getByRole('button', { name: 'Save package' }));
    expect(actions.createPackageAction).toHaveBeenCalledWith({
      name: 'Squad',
      priceEgp: 13600,
      duration: '1 month',
      peopleCount: 4,
      perPerson: true,
      sold: true,
    });
  });

  it('builds a custom duration in Other and rejects an invalid one', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'New package' });

    await user.type(within(dialog).getByLabelText('Name'), 'Custom');
    await user.type(within(dialog).getByLabelText('Price (EGP)'), '1000');
    expect(within(dialog).getByRole('button', { name: '1 month' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Other…' }));
    const length = within(dialog).getByLabelText('Length');
    const unit = within(dialog).getByLabelText('Unit');
    expect(length).toHaveValue('1');
    expect(unit).toHaveValue('months');

    await user.selectOptions(unit, 'weeks');
    await user.clear(length);
    await user.type(length, '1.5');
    await user.tab();
    expect(await within(dialog).findByText('Use a whole number of weeks.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Save package' })).toBeDisabled();

    await user.selectOptions(unit, 'months');
    expect(within(dialog).getByText('1.5 months')).toBeInTheDocument();
    const save = within(dialog).getByRole('button', { name: 'Save package' });
    expect(save).toBeEnabled();
    await user.click(save);
    expect(actions.createPackageAction).toHaveBeenCalledWith(
      expect.objectContaining({ duration: '1.5 months' }),
    );
  });

  it('saves No expiry and a preset duration', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'New package' });
    await user.type(within(dialog).getByLabelText('Name'), 'Open ended');
    await user.type(within(dialog).getByLabelText('Price (EGP)'), '500');

    await user.click(within(dialog).getByRole('button', { name: 'No expiry' }));
    expect(within(dialog).getByRole('button', { name: 'No expiry' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(dialog).getAllByText('No expiry')).toHaveLength(2);
    await user.click(within(dialog).getByRole('button', { name: 'Save package' }));
    expect(actions.createPackageAction).toHaveBeenCalledWith(
      expect.objectContaining({ duration: '' }),
    );
  });
});

describe('PackageEditor edit', () => {
  it('only enables Save for a valid change and saves the On sale switch with it', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="edit" initial={basePackage} onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'Edit package' });
    const save = within(dialog).getByRole('button', { name: 'Save changes' });
    expect(save).toBeDisabled();
    expect(within(dialog).getByText('No changes yet.')).toBeInTheDocument();

    const name = within(dialog).getByLabelText('Name');
    await user.type(name, ' Plus');
    expect(save).toBeEnabled();
    await user.clear(name);
    await user.type(name, '1 month');
    expect(save).toBeDisabled();

    const price = within(dialog).getByLabelText('Price (EGP)');
    await user.clear(price);
    await user.type(price, '4000.5');
    await user.tab();
    expect(await within(dialog).findByText('Type the price in whole EGP.')).toBeInTheDocument();
    expect(save).toBeDisabled();

    await user.clear(price);
    await user.type(price, '4000');
    const sale = within(dialog).getByRole('switch', { name: 'On sale' });
    expect(sale).toHaveAttribute('aria-checked', 'true');
    await user.click(sale);
    expect(sale).toHaveAttribute('aria-checked', 'false');
    expect(within(dialog).getByText('Hidden')).toBeInTheDocument();
    expect(save).toBeEnabled();

    await user.click(save);
    await user.click(
      within(screen.getByRole('alertdialog', { name: 'Save changes to this package?' })).getByRole(
        'button',
        { name: 'Save changes' },
      ),
    );
    expect(actions.updatePackageAction).toHaveBeenCalledWith({
      id: 'p1',
      name: '1 month',
      priceEgp: 4000,
      duration: '1 month',
      peopleCount: 1,
      perPerson: false,
      sold: false,
    });
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith({ type: 'saved' });
    });
  });

  it('reopens a custom saved duration in Other and can switch it to No expiry', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const custom: ManagedPackage = {
      ...basePackage,
      priceEgp: 4950,
      duration: '1.5 months',
      totalEgp: 4950,
    };
    render(<PackageEditor academy="change" mode="edit" initial={custom} onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'Edit package' });
    expect(within(dialog).getByRole('button', { name: 'Other…' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(dialog).getByLabelText('Length')).toHaveValue('1.5');
    expect(within(dialog).getByLabelText('Unit')).toHaveValue('months');
    expect(within(dialog).getByText('1.5 months')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'No expiry' }));
    expect(within(dialog).queryByLabelText('Length')).not.toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'No expiry' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(dialog).getAllByText('No expiry')).toHaveLength(2);
    const save = within(dialog).getByRole('button', { name: 'Save changes' });
    expect(save).toBeEnabled();
    await user.click(save);
    await user.click(
      within(screen.getByRole('alertdialog', { name: 'Save changes to this package?' })).getByRole(
        'button',
        { name: 'Save changes' },
      ),
    );
    expect(actions.updatePackageAction).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'p1', duration: '' }),
    );
  });
});

describe('PackageEditor unsaved changes', () => {
  it('closes cleanly without asking', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'New package' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledWith({ type: 'cancel' });
  });

  it('asks before discarding, can keep editing, then discards', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'New package' });
    await user.type(within(dialog).getByLabelText('Name'), 'Draft');

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Discard changes?' });
    expect(onClose).not.toHaveBeenCalled();

    await user.click(within(confirm).getByRole('button', { name: 'Keep editing' }));
    expect(screen.queryByRole('alertdialog', { name: 'Discard changes?' })).not.toBeInTheDocument();
    expect(dialog).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(onClose).toHaveBeenCalledWith({ type: 'cancel' });
  });

  it('asks on Escape when dirty and closes the prompt on the next Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'New package' });
    await user.type(within(dialog).getByLabelText('Name'), 'Draft');

    await user.keyboard('{Escape}');
    expect(screen.getByRole('alertdialog', { name: 'Discard changes?' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog', { name: 'Discard changes?' })).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('asks on browser Back with changes and warns before leaving the tab', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'New package' });

    const cleanEvent = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(cleanEvent);
    expect(cleanEvent.defaultPrevented).toBe(false);

    await user.type(within(dialog).getByLabelText('Name'), 'Draft');
    const dirtyEvent = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirtyEvent);
    expect(dirtyEvent.defaultPrevented).toBe(true);

    // The browser has popped the editor's history entry by the time popstate fires.
    window.history.replaceState(null, '');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByRole('alertdialog', { name: 'Discard changes?' })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes on browser Back without asking when nothing changed', async () => {
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: 'New package' })).toBeInTheDocument();
    // The marker is still on top, so a stale popstate from elsewhere is ignored.
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(onClose).not.toHaveBeenCalled();

    window.history.replaceState(null, '');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(onClose).toHaveBeenCalledWith({ type: 'cancel' });
  });
});

describe('PackageEditor errors and delete', () => {
  it('shows a server error and stays open when saving fails', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    actions.createPackageAction.mockResolvedValue({
      ok: false,
      message: 'A package with this name already exists.',
    });
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'New package' });
    await user.type(within(dialog).getByLabelText('Name'), 'Annual');
    await user.type(within(dialog).getByLabelText('Price (EGP)'), '17000');
    await user.click(within(dialog).getByRole('button', { name: 'Save package' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'A package with this name already exists.',
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(within(dialog).getByRole('button', { name: 'Save package' })).toBeEnabled();
  });

  it('shows a friendly error when the save request fails', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    actions.createPackageAction.mockRejectedValue(new Error('offline'));
    render(<PackageEditor academy="change" mode="add" onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'New package' });
    await user.type(within(dialog).getByLabelText('Name'), 'Annual');
    await user.type(within(dialog).getByLabelText('Price (EGP)'), '17000');
    await user.click(within(dialog).getByRole('button', { name: 'Save package' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Could not save. Check your internet and try again.',
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('deletes from the edit screen after confirming in the sheet', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PackageEditor academy="change" mode="edit" initial={basePackage} onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'Edit package' });

    await user.click(within(dialog).getByRole('button', { name: 'Delete 1 month' }));
    const sheet = screen.getByRole('alertdialog', { name: 'Delete 1 month?' });
    await user.click(within(sheet).getByRole('button', { name: 'Delete for good' }));

    expect(actions.deletePackageAction).toHaveBeenCalledWith({ id: 'p1' });
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith({ type: 'deleted' });
    });
  });

  it('offers Hide it instead when the package is in use', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    actions.deletePackageAction.mockResolvedValue({
      ok: false,
      inUse: true,
      message: 'Members or leads use this package, so it cannot be deleted. Hide it instead.',
    });
    render(<PackageEditor academy="change" mode="edit" initial={basePackage} onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'Edit package' });

    await user.click(within(dialog).getByRole('button', { name: 'Delete 1 month' }));
    const sheet = screen.getByRole('alertdialog', { name: 'Delete 1 month?' });
    await user.click(within(sheet).getByRole('button', { name: 'Delete for good' }));

    expect(await screen.findByRole('heading', { name: '1 month is in use' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hide it instead' }));
    expect(actions.setPackageSoldAction).toHaveBeenCalledWith({ id: 'p1', sold: false });
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith({ type: 'hidden' });
    });
  });
});
