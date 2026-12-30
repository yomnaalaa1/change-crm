import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EditMemberForm } from '@/features/members/edit-member-form';
import { updateMemberSchema } from '@/features/members/schema';

const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh, back: vi.fn() }) }));

let academyValue: 'change' | 'xfit' = 'change';
vi.mock('@/components/academy-provider', () => ({
  useAcademy: () => ({ academy: academyValue }),
}));

const personId = '3f1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d';
const contactId = '7a1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3e';

const packageId = '9b1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3f';
const threeMonths = '5c1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3a';

function setup(action = vi.fn().mockResolvedValue({ ok: true }), withMembership = true) {
  render(
    <EditMemberForm
      personId={personId}
      contactId={contactId}
      initialName="Ahmed Hakim"
      initialPhone="201001515828"
      initialProgram={null}
      initialMembership={
        withMembership
          ? { packageId, packageName: '1 month', startDate: '2022-09-05', endDate: '2022-10-04' }
          : null
      }
      packages={[
        { id: packageId, name: '1 month', duration: '1 month' },
        { id: threeMonths, name: '3 months', duration: '3 months' },
      ]}
      action={action}
    />,
  );
  return action;
}

describe('EditMemberForm', () => {
  it('starts with the current details and saves the changes', async () => {
    academyValue = 'change';
    const user = userEvent.setup();
    const action = setup();
    expect(screen.getByLabelText(/Name/)).toHaveValue('Ahmed Hakim');
    await user.clear(screen.getByLabelText(/Phone/));
    await user.type(screen.getByLabelText(/Phone/), '01015336450');
    await user.click(screen.getByRole('button', { name: 'Mixed' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(action).toHaveBeenCalledWith({
      personId,
      contactId,
      name: 'Ahmed Hakim',
      phone: '01015336450',
      program: 'Mixed',
      membership: { packageId: null, startDate: '2022-09-05', endDate: '2022-10-04' },
    });
    expect(replace).toHaveBeenCalledWith(`/members/${personId}`);
  });

  it('shows the error when saving is refused', async () => {
    academyValue = 'change';
    const user = userEvent.setup();
    setup(vi.fn().mockResolvedValue({ ok: false, message: 'This phone already belongs to Mona.' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('This phone already belongs to Mona.')).toBeInTheDocument();
  });

  it('hides programs and sends none for X Fit', async () => {
    academyValue = 'xfit';
    const user = userEvent.setup();
    const action = setup();
    expect(screen.queryByText('Program')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(action).toHaveBeenCalledWith(expect.objectContaining({ program: null }));
  });
});

describe('EditMemberForm membership', () => {
  it('picking a new type moves the end date and sends the new package', async () => {
    academyValue = 'change';
    const user = userEvent.setup();
    const action = setup();
    await user.click(screen.getByRole('button', { name: '3 months' }));
    expect(screen.getByRole('button', { name: 'End date' })).toHaveTextContent('5 Dec 2022');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(action).toHaveBeenCalledWith(
      expect.objectContaining({
        membership: { packageId: threeMonths, startDate: '2022-09-05', endDate: '2022-12-05' },
      }),
    );
  });

  it('lets the end date be picked from the calendar', async () => {
    academyValue = 'change';
    const user = userEvent.setup();
    const action = setup();
    await user.click(screen.getByRole('button', { name: 'End date' }));
    await user.click(screen.getByRole('button', { name: /October 20th/ }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(action).toHaveBeenCalledWith(
      expect.objectContaining({
        membership: { packageId: null, startDate: '2022-09-05', endDate: '2022-10-20' },
      }),
    );
  });

  it('shows no membership fields when the member has none', () => {
    academyValue = 'change';
    setup(undefined, false);
    expect(screen.queryByText('Membership type')).not.toBeInTheDocument();
  });
});

describe('updateMemberSchema', () => {
  const valid = {
    personId,
    contactId,
    name: 'Mona',
    phone: '01015336450',
    program: null,
    membership: null,
  };

  it('refuses an end date before the start date', () => {
    const membership = { packageId: null, startDate: '2022-10-05', endDate: '2022-10-04' };
    expect(updateMemberSchema.safeParse({ ...valid, membership }).success).toBe(false);
    const same = { packageId: null, startDate: '2022-10-05', endDate: '2022-10-05' };
    expect(updateMemberSchema.safeParse({ ...valid, membership: same }).success).toBe(true);
  });

  it('accepts a good edit', () => {
    expect(updateMemberSchema.safeParse(valid).success).toBe(true);
  });

  it('refuses an empty name and a bad program, and allows an empty phone', () => {
    expect(updateMemberSchema.safeParse({ ...valid, name: '   ' }).success).toBe(false);
    expect(updateMemberSchema.safeParse({ ...valid, phone: '' }).success).toBe(true);
    expect(updateMemberSchema.safeParse({ ...valid, program: 'Seniors' }).success).toBe(false);
  });
});
