import { describe, expect, it } from 'vitest';

import { nextAcademyId } from './ids';

describe('nextAcademyId — Change', () => {
  it('suggests cf600 when the last used ID is cf599', () => {
    expect(nextAcademyId('change', ['cf597', 'cf598', 'cf599'])).toBe('cf600');
  });

  it('suggests cf600 when there are no IDs yet', () => {
    expect(nextAcademyId('change', [])).toBe('cf600');
  });

  it('uses the highest number, not the last one in the list', () => {
    expect(nextAcademyId('change', ['cf610', 'cf601', 'cf605'])).toBe('cf611');
  });

  it('ignores Gold’s 10xxx IDs', () => {
    expect(nextAcademyId('change', ['10618', '10999', 'cf599'])).toBe('cf600');
    expect(nextAcademyId('change', ['10618'])).toBe('cf600');
  });

  it('is case-insensitive', () => {
    expect(nextAcademyId('change', ['CF600', 'Cf601'])).toBe('cf602');
  });

  it('ignores spaces around an ID', () => {
    expect(nextAcademyId('change', [' cf600 '])).toBe('cf601');
  });

  it('ignores X Fit IDs and other junk', () => {
    expect(nextAcademyId('change', ['x14', 'cf599', 'cfabc', '', 'hello'])).toBe('cf600');
  });

  it('never goes below cf600, even if only old low numbers exist', () => {
    expect(nextAcademyId('change', ['cf12'])).toBe('cf600');
  });

  it('never reuses an ID, even with gaps', () => {
    const existing = ['cf599', 'cf601'];
    const next = nextAcademyId('change', existing);
    expect(next).toBe('cf602');
    expect(existing).not.toContain(next);
  });

  it('does not change the list it was given', () => {
    const existing = ['cf599'];
    nextAcademyId('change', existing);
    expect(existing).toEqual(['cf599']);
  });
});

describe('nextAcademyId — X Fit', () => {
  it('suggests x1 when there are no IDs yet', () => {
    expect(nextAcademyId('xfit', [])).toBe('x1');
  });

  it('adds one to the highest number', () => {
    expect(nextAcademyId('xfit', ['x1', 'x2', 'x9'])).toBe('x10');
  });

  it('compares numbers, not text (x10 is higher than x9)', () => {
    expect(nextAcademyId('xfit', ['x9', 'x10'])).toBe('x11');
  });

  it('is case-insensitive', () => {
    expect(nextAcademyId('xfit', ['X3'])).toBe('x4');
  });

  it('ignores Change and Gold’s IDs', () => {
    expect(nextAcademyId('xfit', ['cf599', '10618'])).toBe('x1');
  });
});

describe('manual ids', () => {
  it("accepts cf and x numbers only, never new Gold's numbers", async () => {
    const { isValidManualId } = await import('@/lib/ids');
    expect(isValidManualId('change', ' CF700 ')).toBe(true);
    expect(isValidManualId('change', '10744')).toBe(false);
    expect(isValidManualId('change', 'cf0600')).toBe(false);
    expect(isValidManualId('change', 'cf99999999999')).toBe(false);
    expect(isValidManualId('xfit', 'x12')).toBe(true);
    expect(isValidManualId('xfit', 'cf600')).toBe(false);
  });
});
