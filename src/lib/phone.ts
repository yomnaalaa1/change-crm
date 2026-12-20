/**
 * Phone rules from docs/DOMAIN.md.
 * A valid phone is always `20` + 10 digits, e.g. 201015336450.
 * If a number cannot be fixed with the agreed rules, we keep it and mark it
 * "needs checking". We never guess.
 */

export interface PhoneResult {
  /** The cleaned number. If it is not valid, this is just the digits we found. */
  value: string;
  valid: boolean;
  /** Plain-English reason when the number is not valid, otherwise null. */
  reason: string | null;
}

const VALID_PHONE = /^201[0125]\d{8}$/;
const VALID_LENGTH = 12;

const ARABIC_INDIC_ZERO = 0x0660;
const EXTENDED_ARABIC_INDIC_ZERO = 0x06f0;

function toLatinDigits(input: string): string {
  return input.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (char) => {
    const code = char.charCodeAt(0);
    const base =
      code >= EXTENDED_ARABIC_INDIC_ZERO ? EXTENDED_ARABIC_INDIC_ZERO : ARABIC_INDIC_ZERO;
    return String(code - base);
  });
}

function isValid(digits: string): boolean {
  return VALID_PHONE.test(digits);
}

function ok(value: string): PhoneResult {
  return { value, valid: true, reason: null };
}

function needsChecking(value: string): PhoneResult {
  return {
    value,
    valid: false,
    reason: 'Phone number needs checking. It should be 20 + 10 digits.',
  };
}

export function normalizePhone(input: string | null | undefined): PhoneResult {
  const raw = toLatinDigits(input ?? '');

  if (/[a-z]/i.test(raw)) {
    return {
      value: raw.replace(/\D/g, ''),
      valid: false,
      reason: 'Phone number has letters. Check it.',
    };
  }

  // Remove +, spaces, dashes, brackets and hidden characters.
  const digits = raw.replace(/\D/g, '');

  if (digits === '') {
    return { value: '', valid: false, reason: 'Phone number is empty.' };
  }

  if (isValid(digits)) {
    return ok(digits);
  }

  // Local format: 01XXXXXXXXX -> 201XXXXXXXXX
  if (digits.length === 11 && digits.startsWith('0')) {
    const fixed = `20${digits.slice(1)}`;
    return isValid(fixed) ? ok(fixed) : needsChecking(digits);
  }

  // Country code written twice: 2020… (14 digits) -> drop the first 20
  if (digits.length === 14 && digits.startsWith('2020')) {
    const fixed = digits.slice(2);
    return isValid(fixed) ? ok(fixed) : needsChecking(digits);
  }

  // Extra 0 after the country code: 200… (13 digits) -> drop that 0
  if (digits.length === 13 && digits.startsWith('200')) {
    const fixed = `20${digits.slice(3)}`;
    return isValid(fixed) ? ok(fixed) : needsChecking(digits);
  }

  // Extra trailing zeros making the number longer than 12 digits
  if (digits.length > VALID_LENGTH && digits.endsWith('0')) {
    let fixed = digits;
    while (fixed.length > VALID_LENGTH && fixed.endsWith('0')) {
      fixed = fixed.slice(0, -1);
    }
    return isValid(fixed) ? ok(fixed) : needsChecking(digits);
  }

  return needsChecking(digits);
}
