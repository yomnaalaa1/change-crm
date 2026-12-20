import { describe, expect, it } from 'vitest';

import { ACADEMY_LABELS, parseAcademy } from './academy';

describe('parseAcademy', () => {
  it('accepts the two academies', () => {
    expect(parseAcademy('change')).toBe('change');
    expect(parseAcademy('xfit')).toBe('xfit');
  });

  it('falls back to Change for anything else', () => {
    expect(parseAcademy('')).toBe('change');
    expect(parseAcademy(null)).toBe('change');
    expect(parseAcademy(undefined)).toBe('change');
    expect(parseAcademy('XFIT')).toBe('change');
    expect(parseAcademy('<script>')).toBe('change');
  });

  it('has a short label for each academy', () => {
    expect(ACADEMY_LABELS.change).toBe('Change');
    expect(ACADEMY_LABELS.xfit).toBe('X Fit');
  });
});
