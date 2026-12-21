import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createPackageAction, updatePackageAction } from './actions';

const mocks = vi.hoisted(() => {
  const secondEq = vi.fn();
  const firstEq = vi.fn(() => ({ eq: secondEq }));
  return {
    insert: vi.fn(),
    update: vi.fn(() => ({ eq: firstEq })),
    firstEq,
    secondEq,
    listPackages: vi.fn(),
    revalidatePath: vi.fn(),
  };
});

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock('@/lib/academy-server', () => ({ getAcademy: () => Promise.resolve('change') }));
vi.mock('@/features/leads/queries', () => ({ listPackages: mocks.listPackages }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: () =>
    Promise.resolve({
      from: () => ({ insert: mocks.insert, update: mocks.update }),
    }),
}));

const id = '8f14e45f-ceea-4e67-9a4b-3f6a2b1c9d10';
const fields = {
  name: 'Offer 30%',
  priceEgp: 11900,
  duration: '12 months',
  peopleCount: 2,
  perPerson: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.insert.mockResolvedValue({ error: null });
  mocks.secondEq.mockResolvedValue({ error: null });
  mocks.listPackages.mockResolvedValue([]);
});

describe('createPackageAction', () => {
  it('saves a hidden package with sold false', async () => {
    const result = await createPackageAction({ ...fields, sold: false });
    expect(result).toEqual({ ok: true });
    expect(mocks.insert).toHaveBeenCalledWith({
      academy: 'change',
      name: 'Offer 30%',
      price_egp: 11900,
      duration: '12 months',
      people_count: 2,
      per_person: true,
      sold: false,
      sort_order: 10,
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/money/packages');
  });

  it('does not save without the sale switch', async () => {
    const result = await createPackageAction(fields);
    expect(result.ok).toBe(false);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});

describe('updatePackageAction', () => {
  it('updates the package fields and sale switch together', async () => {
    const result = await updatePackageAction({ id, ...fields, sold: false });
    expect(result).toEqual({ ok: true });
    expect(mocks.update).toHaveBeenCalledWith({
      name: 'Offer 30%',
      price_egp: 11900,
      duration: '12 months',
      people_count: 2,
      per_person: true,
      sold: false,
    });
    expect(mocks.firstEq).toHaveBeenCalledWith('id', id);
    expect(mocks.secondEq).toHaveBeenCalledWith('academy', 'change');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/money/packages');
  });

  it('does not update without the sale switch', async () => {
    const result = await updatePackageAction({ id, ...fields });
    expect(result.ok).toBe(false);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
