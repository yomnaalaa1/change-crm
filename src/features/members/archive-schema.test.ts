import { describe, expect, it } from 'vitest';

import { archiveMembersSchema } from '@/features/members/schema';

const ID = '00000000-0000-4000-8000-000000000001';

describe('archiveMembersSchema', () => {
  it('accepts one to 500 ids', () => {
    expect(archiveMembersSchema.safeParse({ ids: [ID] }).success).toBe(true);
    expect(archiveMembersSchema.safeParse({ ids: Array(500).fill(ID) }).success).toBe(true);
  });
  it('rejects none, too many, and things that are not ids', () => {
    expect(archiveMembersSchema.safeParse({ ids: [] }).success).toBe(false);
    expect(archiveMembersSchema.safeParse({ ids: Array(501).fill(ID) }).success).toBe(false);
    expect(archiveMembersSchema.safeParse({ ids: ['1; drop table people'] }).success).toBe(false);
    expect(archiveMembersSchema.safeParse({}).success).toBe(false);
  });
});
