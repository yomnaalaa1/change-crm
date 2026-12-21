import { describe, expect, it } from 'vitest';

import { initials } from './initials';

describe('initials', () => {
  it('uses the first and last name', () => {
    expect(initials('Mona Kamal')).toBe('MK');
    expect(initials('Omar H.')).toBe('OH');
    expect(initials('  Nada   Rashad  ')).toBe('NR');
  });

  it('uses one or two letters for a single name', () => {
    expect(initials('Salma')).toBe('SA');
    expect(initials('X')).toBe('X');
    expect(initials('')).toBe('?');
    expect(initials('   ')).toBe('?');
  });

  it('handles Arabic names', () => {
    expect(initials('منى كمال')).toBe('مك');
  });
});
