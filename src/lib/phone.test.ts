import { describe, expect, it } from 'vitest';

import { normalizePhone } from './phone';

describe('normalizePhone', () => {
  describe('valid numbers', () => {
    it('turns a local 01 number into 20 + 10 digits', () => {
      expect(normalizePhone('01015336450')).toEqual({
        value: '201015336450',
        valid: true,
        reason: null,
      });
    });

    it('removes +, spaces and dashes', () => {
      expect(normalizePhone('+20 101 533 6450').value).toBe('201015336450');
      expect(normalizePhone('010-1533-6450').value).toBe('201015336450');
      expect(normalizePhone('(+20) 10 1533 6450').valid).toBe(true);
    });

    it('removes hidden characters', () => {
      const withHidden = '\u200F01015336450\u200E\u00A0';
      expect(normalizePhone(withHidden)).toEqual({
        value: '201015336450',
        valid: true,
        reason: null,
      });
    });

    it('keeps an already correct number as it is', () => {
      expect(normalizePhone('201015336450').value).toBe('201015336450');
    });

    it('accepts all four mobile prefixes: 10, 11, 12, 15', () => {
      for (const local of ['01012345678', '01112345678', '01212345678', '01512345678']) {
        expect(normalizePhone(local).valid).toBe(true);
      }
    });

    it('converts Arabic-Indic digits', () => {
      expect(normalizePhone('٠١٠١٥٣٣٦٤٥٠').value).toBe('201015336450');
    });
  });

  describe('repair rules from DOMAIN.md', () => {
    it('drops a repeated country code (2020…, 14 digits)', () => {
      expect(normalizePhone('20201010308643')).toEqual({
        value: '201010308643',
        valid: true,
        reason: null,
      });
    });

    it('drops the extra 0 after 20 (200…, 13 digits)', () => {
      expect(normalizePhone('2001122263330')).toEqual({
        value: '201122263330',
        valid: true,
        reason: null,
      });
    });

    it('removes an extra trailing 0 (13 digits)', () => {
      expect(normalizePhone('2012204432140')).toEqual({
        value: '201220443214',
        valid: true,
        reason: null,
      });
    });

    it('removes several trailing zeros down to 12 digits', () => {
      expect(normalizePhone('20122044321400').value).toBe('201220443214');
    });
  });

  describe('needs checking (never guess)', () => {
    it('flags a foreign number and keeps the digits', () => {
      const result = normalizePhone('13369787644');
      expect(result.valid).toBe(false);
      expect(result.value).toBe('13369787644');
      expect(result.reason).toMatch(/check/i);
    });

    it('flags a number that is too short', () => {
      const result = normalizePhone('20115483531');
      expect(result.valid).toBe(false);
      expect(result.value).toBe('20115483531');
    });

    it('flags a 10-digit number without the leading 0', () => {
      expect(normalizePhone('1015336450').valid).toBe(false);
    });

    it('flags an unknown mobile prefix (013)', () => {
      expect(normalizePhone('01312345678').valid).toBe(false);
    });

    it('flags a repair that still does not give a valid number', () => {
      expect(normalizePhone('2019999999999').valid).toBe(false);
    });

    it('does not strip trailing zeros below 12 digits', () => {
      expect(normalizePhone('2010153364500').value).toBe('201015336450');
      expect(normalizePhone('20101533600').valid).toBe(false);
    });
  });

  describe('empty and bad input', () => {
    it('handles an empty string', () => {
      expect(normalizePhone('')).toEqual({
        value: '',
        valid: false,
        reason: 'Phone number is empty.',
      });
    });

    it('handles only spaces and symbols', () => {
      expect(normalizePhone('  - + ').valid).toBe(false);
    });

    it('rejects letters', () => {
      const result = normalizePhone('abc');
      expect(result.valid).toBe(false);
      expect(result.reason).toMatch(/letters/i);
    });

    it('rejects a number mixed with letters', () => {
      expect(normalizePhone('call 01015336450').valid).toBe(false);
    });

    it('handles null and undefined without crashing', () => {
      expect(normalizePhone(null).valid).toBe(false);
      expect(normalizePhone(undefined).valid).toBe(false);
    });
  });
});
