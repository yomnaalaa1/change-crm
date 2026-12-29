import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { LeadName } from '@/features/leads/lead-name';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh }),
}));

const LEAD_ID = '3f1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d';
const PHONE = '201116858204';

function renderName(name: string, ok = true) {
  const renameLead = vi.fn(() =>
    Promise.resolve(ok ? { ok: true as const } : { ok: false as const, message: 'No' }),
  );
  render(<LeadName leadId={LEAD_ID} name={name} phone={PHONE} renameLead={renameLead} />);
  return renameLead;
}

describe('LeadName', () => {
  it('saves a name for a lead that only has a number', async () => {
    refresh.mockClear();
    const renameLead = renderName(PHONE);
    await userEvent.click(screen.getByRole('button', { name: 'Add name' }));
    expect(screen.getByLabelText('Name')).toHaveValue('');
    await userEvent.type(screen.getByLabelText('Name'), '  Sara Ahmed ');
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }));
    expect(renameLead).toHaveBeenCalledWith({ leadId: LEAD_ID, name: 'Sara Ahmed' });
    expect(refresh).toHaveBeenCalled();
  });

  it('starts from the current name when editing', async () => {
    renderName('Sara');
    await userEvent.click(screen.getByRole('button', { name: 'Edit name' }));
    expect(screen.getByLabelText('Name')).toHaveValue('Sara');
  });

  it('does not save an empty name', async () => {
    const renameLead = renderName(PHONE);
    await userEvent.click(screen.getByRole('button', { name: 'Add name' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Type the name.');
    expect(renameLead).not.toHaveBeenCalled();
  });

  it('keeps the form open when saving fails', async () => {
    renderName('Sara', false);
    await userEvent.click(screen.getByRole('button', { name: 'Edit name' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }));
    expect(screen.getByRole('alert')).toHaveTextContent('No');
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });
});
