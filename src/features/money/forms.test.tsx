import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { RecordSaleForm } from '@/features/money/record-sale-form';
import { SetTargetForm } from '@/features/money/set-target-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

const personId = '3f1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d';
const options = [
  { id: 'a', name: '1 month', totalEgp: 4000 },
  { id: 'b', name: 'Annual', totalEgp: 17000 },
];

describe('RecordSaleForm', () => {
  it('prefills the current package price and sends the sale', async () => {
    const user = userEvent.setup();
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(
      <RecordSaleForm
        personId={personId}
        options={options}
        defaultPackageId="a"
        defaultStart="2026-12-20"
        action={action}
      />,
    );
    expect(screen.getByLabelText(/Amount paid/)).toHaveValue('4000');
    await user.click(screen.getByRole('button', { name: /Annual/ }));
    expect(screen.getByLabelText(/Amount paid/)).toHaveValue('17000');
    await user.click(screen.getByRole('button', { name: 'Cash' }));
    await user.click(screen.getByRole('button', { name: 'Save payment' }));
    expect(action).toHaveBeenCalledWith({
      personId,
      packageId: 'b',
      startDate: '2026-12-20',
      amountEgp: 17000,
      method: 'Cash',
      receiptNo: '',
    });
  });

  it('asks for the payment method first', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    render(
      <RecordSaleForm
        personId={personId}
        options={options}
        defaultPackageId="a"
        defaultStart="2026-12-20"
        action={action}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Save payment' }));
    expect(await screen.findByText('Pick how they paid.')).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });
});

describe('SetTargetForm', () => {
  it('saves the target as a whole number', async () => {
    const user = userEvent.setup();
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(<SetTargetForm month="2026-12" current={null} action={action} />);
    await user.type(screen.getByLabelText(/Target for this month/), '200,000');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(action).toHaveBeenCalledWith({ month: '2026-12', amountEgp: 200000 });
    expect(await screen.findByText('Target saved.')).toBeInTheDocument();
  });
});
