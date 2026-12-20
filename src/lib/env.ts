import { z } from 'zod';

const supabaseEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

export type SupabaseEnv = z.infer<typeof supabaseEnvSchema>;

/** Reads the Supabase settings. Returns null if they are missing or wrong. */
export function readSupabaseEnv(source: Record<string, string | undefined>): SupabaseEnv | null {
  const parsed = supabaseEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return parsed.success ? parsed.data : null;
}

export const MISSING_ENV_MESSAGE =
  'The app is not connected to the database. Copy .env.example to .env.local and fill it in.';

/** Same as readSupabaseEnv, but stops with a plain message when settings are missing. */
export function getSupabaseEnv(): SupabaseEnv {
  // Next.js only inlines NEXT_PUBLIC_ values when they are written out in full like this.
  const env = readSupabaseEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  if (env === null) {
    throw new Error(MISSING_ENV_MESSAGE);
  }
  return env;
}
