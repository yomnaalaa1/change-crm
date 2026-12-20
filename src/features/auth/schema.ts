import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Type a valid email address.')),
  password: z.string().min(1, 'Type your password.'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export interface LoginState {
  error: string | null;
}

/** First error message in plain English. */
export function firstLoginError(input: unknown): string | null {
  const result = loginSchema.safeParse(input);
  return result.success ? null : (result.error.issues[0]?.message ?? 'Check your details.');
}
