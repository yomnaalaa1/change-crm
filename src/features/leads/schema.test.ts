import { describe, expect, it } from 'vitest';

import {
  academyProblem,
  confirmPackageSchema,
  createLeadSchema,
  logCallSchema,
  packageRowSchema,
} from './schema';

const ID = '3f1c2a52-6f0e-4a35-9c61-0c9d5a0a1b11';

describe('createLeadSchema', () => {
  const valid = {
    name: ' Marwa Samir ',
    phone: '0101 533 6450',
    source: 'Meta ad',
    program: 'Ladies',
    notes: '',
    contactId: null,
  };

  it('accepts a normal lead and trims the name', () => {
    const result = createLeadSchema.parse(valid);
    expect(result.name).toBe('Marwa Samir');
    expect(result.phone).toBe('0101 533 6450');
  });

  it('allows an empty phone (X Fit has many missing phones)', () => {
    expect(createLeadSchema.safeParse({ ...valid, phone: '' }).success).toBe(true);
  });

  it('needs a name', () => {
    const result = createLeadSchema.safeParse({ ...valid, name: '   ' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Type the name.');
  });

  it('refuses an unknown source or program', () => {
    expect(createLeadSchema.safeParse({ ...valid, source: 'Newspaper' }).success).toBe(false);
    expect(createLeadSchema.safeParse({ ...valid, program: 'Seniors' }).success).toBe(false);
  });

  it('accepts a contact id only if it is an id', () => {
    expect(createLeadSchema.safeParse({ ...valid, contactId: ID }).success).toBe(true);
    expect(createLeadSchema.safeParse({ ...valid, contactId: 'abc' }).success).toBe(false);
  });
});

describe('academyProblem', () => {
  it('X Fit has no programs', () => {
    expect(academyProblem({ program: 'Ladies', source: 'Manual' }, 'xfit')).toBe(
      'X Fit has no programs.',
    );
    expect(academyProblem({ program: null, source: 'Guest/Tour' }, 'xfit')).toBeNull();
  });

  it('Guest / tour is only for X Fit', () => {
    expect(academyProblem({ program: null, source: 'Guest/Tour' }, 'change')).toBe(
      'Guest / tour is only for X Fit.',
    );
    expect(academyProblem({ program: 'Mixed', source: 'Walk-in' }, 'change')).toBeNull();
  });
});

describe('logCallSchema', () => {
  it('accepts a call with a next date', () => {
    const result = logCallSchema.safeParse({
      leadId: ID,
      result: 'Interested',
      nextDate: '2026-12-21',
      note: ' hi ',
    });
    expect(result.success).toBe(true);
    expect(result.data?.note).toBe('hi');
  });

  it('asks for a next date after a result that needs one', () => {
    const result = logCallSchema.safeParse({
      leadId: ID,
      result: 'No answer',
      nextDate: null,
      note: '',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Pick the next call date.');
  });

  it('does not need a next date for a closed lead', () => {
    expect(
      logCallSchema.safeParse({ leadId: ID, result: 'Far', nextDate: null, note: '' }).success,
    ).toBe(true);
  });

  it('refuses Paid and New as call results', () => {
    for (const result of ['Paid', 'New']) {
      expect(
        logCallSchema.safeParse({ leadId: ID, result, nextDate: '2026-12-21', note: '' }).success,
      ).toBe(false);
    }
  });

  it('refuses an impossible date', () => {
    expect(
      logCallSchema.safeParse({ leadId: ID, result: 'Thinking', nextDate: '2026-02-30', note: '' })
        .success,
    ).toBe(false);
  });
});

describe('confirmPackageSchema and packageRowSchema', () => {
  it('needs two ids', () => {
    expect(confirmPackageSchema.safeParse({ leadId: ID, packageId: ID }).success).toBe(true);
    expect(confirmPackageSchema.safeParse({ leadId: ID, packageId: 'x' }).success).toBe(false);
  });

  it('reads a package row from the database', () => {
    expect(
      packageRowSchema.safeParse({
        id: ID,
        name: '6 months',
        price_egp: 12000,
        duration: '6 months',
        people_count: 1,
        per_person: false,
        sold: true,
        sort_order: 30,
      }).success,
    ).toBe(true);
  });
});
