import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PackageManager } from './package-manager';
import type { ManagedPackage } from './types';

const actions = vi.hoisted(() => ({
  createPackageAction: vi.fn(),
  updatePackageAction: vi.fn(),
  deletePackageAction: vi.fn(),
  setPackageSoldAction: vi.fn(),
}));
const refresh = vi.hoisted(() => vi.fn());

vi.mock('@/features/packages/actions', () => actions);
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh }),
}));

const oneMonth: ManagedPackage = {
  id: 'p1',
  name: '1 month',
  priceEgp: 4000,
  duration: '1 month',
  peopleCount: 1,
  perPerson: false,
  sold: true,
  totalEgp: 4000,
};
const annual: ManagedPackage = {
  id: 'p2',
  name: 'Annual',
  priceEgp: 17000,
  duration: '12 months',
  peopleCount: 1,
  perPerson: false,
  sold: true,
  totalEgp: 17000,
};
const couples: ManagedPackage = {
  id: 'p3',
  name: 'Couples',
  priceEgp: 13600,
  duration: '12 months',
  peopleCount: 2,
  perPerson: true,
  sold: true,
  totalEgp: 27200,
};
const group: ManagedPackage = {
  id: 'p4',
  name: 'Group of 3',
  priceEgp: 11900,
  duration: '12 months',
  peopleCount: 3,
  perPerson: true,
  sold: true,
  totalEgp: 35700,
};
const privateEight: ManagedPackage = {
  id: 'p5',
  name: 'Private 8 sessions',
  priceEgp: 5500,
  duration: '1 month',
  peopleCount: 1,
  perPerson: false,
  sold: true,
  totalEgp: 5500,
};
const oldHidden: ManagedPackage = {
  id: 'p6',
  name: '12 sessions',
  priceEgp: 0,
  duration: '',
  peopleCount: 1,
  perPerson: false,
  sold: false,
  totalEgp: 0,
};
const packages: readonly ManagedPackage[] = [
  oneMonth,
  annual,
  couples,
  group,
  privateEight,
  oldHidden,
];

beforeEach(() => {
  vi.clearAllMocks();
  actions.setPackageSoldAction.mockResolvedValue({ ok: true });
});

afterEach(() => {
  window.history.replaceState(null, '');
  document.body.style.overflow = '';
});

function cardFor(name: string): HTMLElement {
  const edit = screen.getByRole('button', { name: `Edit ${name}` });
  const li = edit.closest('li');
  if (li === null) throw new Error(`No card for ${name}`);
  return li;
}

describe('PackageManager list', () => {
  it('shows stats, groups in order, hidden styling and per-person totals', () => {
    render(<PackageManager academy="change" packages={packages} />);

    expect(screen.getByText('Average on-sale price (EGP)')).toBeInTheDocument();
    expect(screen.getByText('17,880')).toBeInTheDocument();

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Memberships', 'Shared', 'Private']);

    const hiddenCard = cardFor('12 sessions');
    expect(within(hiddenCard).getByText('Hidden')).toBeInTheDocument();
    expect(within(hiddenCard).getByText('No expiry')).toBeInTheDocument();
    expect(within(hiddenCard).getByRole('switch', { name: '12 sessions on sale' })).toHaveAttribute(
      'aria-checked',
      'false',
    );

    const couplesCard = cardFor('Couples');
    expect(within(couplesCard).getByText('2 people')).toBeInTheDocument();
    expect(within(couplesCard).getByText('27,200')).toBeInTheDocument();
    expect(within(couplesCard).getByText('13,600 each')).toBeInTheDocument();

    const annualCard = cardFor('Annual');
    expect(within(annualCard).getByText('17,000')).toBeInTheDocument();
    expect(within(annualCard).queryByText(/each/)).not.toBeInTheDocument();
  });

  it('filters by on sale and hidden with counts', async () => {
    const user = userEvent.setup();
    render(<PackageManager academy="change" packages={packages} />);

    const all = screen.getByRole('button', { name: /^All/ });
    const onSale = screen.getByRole('button', { name: /^On sale/ });
    const hidden = screen.getByRole('button', { name: /^Hidden/ });
    expect(all).toHaveAttribute('aria-pressed', 'true');
    expect(onSale).toHaveTextContent('5');
    expect(hidden).toHaveTextContent('1');

    await user.click(onSale);
    expect(onSale).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: 'Edit 12 sessions' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit 1 month' })).toBeInTheDocument();

    await user.click(hidden);
    expect(screen.getByRole('button', { name: 'Edit 12 sessions' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit 1 month' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Memberships' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Shared' })).not.toBeInTheDocument();

    await user.click(all);
    expect(screen.getByRole('button', { name: 'Edit Couples' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit 12 sessions' })).toBeInTheDocument();
  });

  it('shows a filter empty state with a way back to all packages', async () => {
    const user = userEvent.setup();
    render(<PackageManager academy="change" packages={[oneMonth]} />);

    await user.click(screen.getByRole('button', { name: /^Hidden/ }));
    expect(screen.getByText('No hidden packages')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show all packages' }));
    expect(screen.getByRole('button', { name: 'Edit 1 month' })).toBeInTheDocument();
  });

  it('shows an empty state when the academy has no packages yet', () => {
    render(<PackageManager academy="xfit" packages={[]} />);
    expect(screen.getByText('No packages yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a package' })).toBeInTheDocument();
  });

  it('uses X Fit grouping for the same card data', () => {
    const xfit: ManagedPackage[] = [
      { ...oneMonth, id: 'x1', name: '1 session' },
      { ...oneMonth, id: 'x2', name: 'Open gym 1 week' },
      { ...oneMonth, id: 'x3', name: 'Private 8 sessions' },
    ];
    render(<PackageManager academy="xfit" packages={xfit} />);
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Sessions', 'Open gym', 'Private']);
  });
});

describe('PackageManager card switch', () => {
  it('hides a package from the switch and refreshes', async () => {
    const user = userEvent.setup();
    render(<PackageManager academy="change" packages={packages} />);

    const sw = screen.getByRole('switch', { name: '1 month on sale' });
    expect(sw).toHaveAttribute('aria-checked', 'true');
    await user.click(sw);
    expect(actions.setPackageSoldAction).toHaveBeenCalledWith({ id: 'p1', sold: false });
    await waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
  });

  it('shows the error under the card when the switch fails', async () => {
    const user = userEvent.setup();
    actions.setPackageSoldAction.mockResolvedValue({
      ok: false,
      message: 'Could not save. Check your internet and try again.',
    });
    render(<PackageManager academy="change" packages={packages} />);

    await user.click(screen.getByRole('switch', { name: '1 month on sale' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save. Check your internet and try again.',
    );
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('PackageManager editor', () => {
  it('opens the full add screen from the add button', async () => {
    const user = userEvent.setup();
    render(<PackageManager academy="change" packages={packages} />);

    await user.click(screen.getByRole('button', { name: 'Add a package' }));
    expect(screen.getByRole('dialog', { name: 'New package' })).toBeInTheDocument();
  });

  it('opens the editor from a card and closes without changes', async () => {
    const user = userEvent.setup();
    render(<PackageManager academy="change" packages={packages} />);

    await user.click(screen.getByRole('button', { name: 'Edit 1 month' }));
    expect(screen.getByRole('dialog', { name: 'Edit package' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close package editor' }));
    expect(screen.queryByRole('dialog', { name: 'Edit package' })).not.toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('saves a new package, closes the editor, refreshes and shows a toast', async () => {
    const user = userEvent.setup();
    actions.createPackageAction.mockResolvedValue({ ok: true });
    render(<PackageManager academy="change" packages={packages} />);

    await user.click(screen.getByRole('button', { name: 'Add a package' }));
    const dialog = screen.getByRole('dialog', { name: 'New package' });
    await user.type(within(dialog).getByLabelText('Name'), 'Offer 30%');
    await user.type(within(dialog).getByLabelText('Price (EGP)'), '11900');
    await user.click(within(dialog).getByRole('button', { name: 'Save package' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'New package' })).not.toBeInTheDocument();
    });
    expect(actions.createPackageAction).toHaveBeenCalledWith({
      name: 'Offer 30%',
      priceEgp: 11900,
      duration: '1 month',
      peopleCount: 1,
      perPerson: false,
      sold: true,
    });
    expect(refresh).toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });
});
