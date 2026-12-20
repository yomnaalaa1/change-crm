import { describe, expect, it } from 'vitest';

import { firstLoginError, loginSchema } from './schema';

describe('loginSchema', () => {
  it('accepts an email and a password', () => {
    const result = loginSchema.parse({ email: 'yomna@example.com', password: 'secret' });
    expect(result).toEqual({ email: 'yomna@example.com', password: 'secret' });
  });

  it('trims spaces and lowercases the email', () => {
    expect(loginSchema.parse({ email: '  Yomna@Example.COM ', password: 'x' }).email).toBe(
      'yomna@example.com',
    );
  });

  it('does not change the password', () => {
    expect(loginSchema.parse({ email: 'a@b.co', password: ' spaced ' }).password).toBe(' spaced ');
  });
});

describe('firstLoginError', () => {
  it('is null when everything is fine', () => {
    expect(firstLoginError({ email: 'a@b.co', password: 'x' })).toBeNull();
  });

  it('asks for a valid email', () => {
    expect(firstLoginError({ email: 'nope', password: 'x' })).toBe('Type a valid email address.');
    expect(firstLoginError({ email: '', password: 'x' })).toBe('Type a valid email address.');
  });

  it('asks for the password', () => {
    expect(firstLoginError({ email: 'a@b.co', password: '' })).toBe('Type your password.');
  });

  it('handles missing values', () => {
    expect(firstLoginError({})).not.toBeNull();
    expect(firstLoginError(null)).not.toBeNull();
  });
});
