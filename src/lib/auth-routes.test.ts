import { describe, expect, it } from 'vitest';

import { decideAccess, isPublicPath } from './auth-routes';

describe('isPublicPath', () => {
  it('knows the public pages', () => {
    expect(isPublicPath('/login')).toBe(true);
    expect(isPublicPath('/styleguide')).toBe(true);
    expect(isPublicPath('/auth/sign-out')).toBe(true);
  });

  it('keeps every other page private', () => {
    for (const path of ['/', '/leads', '/members/new', '/money', '/loginx', '/authors']) {
      expect(isPublicPath(path)).toBe(false);
    }
  });
});

describe('decideAccess', () => {
  it('sends a visitor who is not signed in to the login page', () => {
    expect(decideAccess('/', false)).toEqual({ type: 'redirect', to: '/login' });
    expect(decideAccess('/members/new', false)).toEqual({ type: 'redirect', to: '/login' });
  });

  it('lets a visitor open the public pages', () => {
    expect(decideAccess('/login', false)).toEqual({ type: 'allow' });
    expect(decideAccess('/styleguide', false)).toEqual({ type: 'allow' });
  });

  it('lets a signed-in user open the app', () => {
    expect(decideAccess('/', true)).toEqual({ type: 'allow' });
    expect(decideAccess('/leads', true)).toEqual({ type: 'allow' });
  });

  it('sends a signed-in user away from the login page', () => {
    expect(decideAccess('/login', true)).toEqual({ type: 'redirect', to: '/' });
  });
});
