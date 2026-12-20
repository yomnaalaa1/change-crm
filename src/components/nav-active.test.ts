import { describe, expect, it } from 'vitest';

import { activeNavHref } from './nav-items';

describe('activeNavHref', () => {
  it('matches each menu item', () => {
    expect(activeNavHref('/')).toBe('/');
    expect(activeNavHref('/leads')).toBe('/leads');
    expect(activeNavHref('/members')).toBe('/members');
    expect(activeNavHref('/renewals')).toBe('/renewals');
    expect(activeNavHref('/money')).toBe('/money');
  });

  it('keeps the parent item active on a sub page', () => {
    expect(activeNavHref('/members/new')).toBe('/members');
    expect(activeNavHref('/leads/123')).toBe('/leads');
  });

  it('does not match a page that only starts with the same letters', () => {
    expect(activeNavHref('/leadsx')).toBeNull();
  });

  it('has no active item on pages outside the menu', () => {
    expect(activeNavHref('/login')).toBeNull();
    expect(activeNavHref('/styleguide')).toBeNull();
  });
});
