import { describe, expect, it } from 'vitest';

import { readSupabaseEnv } from './env';

describe('readSupabaseEnv', () => {
  it('accepts a URL and a key', () => {
    expect(
      readSupabaseEnv({
        NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
      }),
    ).toEqual({
      NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
    });
  });

  it('returns null when something is missing or empty', () => {
    expect(readSupabaseEnv({})).toBeNull();
    expect(
      readSupabaseEnv({
        NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '',
      }),
    ).toBeNull();
  });

  it('returns null when the URL is not a URL', () => {
    expect(
      readSupabaseEnv({
        NEXT_PUBLIC_SUPABASE_URL: 'not a url',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'k',
      }),
    ).toBeNull();
  });
});
