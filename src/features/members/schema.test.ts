import { describe, expect, it } from 'vitest';

import { createMemberSchema } from '@/features/members/schema';

const base = {
  name: ' Mona Ali ',
  phone: '01015336450',
  program: 'Ladies',
  memberId: 'cf600',
  contactId: null,
  packageId: null,
  startDate: null,
};

describe('createMemberSchema', () => {
  it('trims the name', () => {
    expect(createMemberSchema.parse(base).name).toBe('Mona Ali');
  });
  it('needs a name and a confirmed ID', () => {
    expect(createMemberSchema.safeParse({ ...base, name: '  ' }).success).toBe(false);
    expect(createMemberSchema.safeParse({ ...base, memberId: '' }).success).toBe(false);
  });
  it('rejects an impossible start date', () => {
    expect(createMemberSchema.safeParse({ ...base, startDate: '2026-02-30' }).success).toBe(false);
    expect(createMemberSchema.safeParse({ ...base, startDate: '2026-12-20' }).success).toBe(true);
  });
  it('rejects an unknown program', () => {
    expect(createMemberSchema.safeParse({ ...base, program: 'Seniors' }).success).toBe(false);
  });
});
