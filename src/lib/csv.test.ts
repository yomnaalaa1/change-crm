import { describe, expect, it } from 'vitest';

import { csvCell, toCsv } from '@/lib/csv';

describe('csvCell', () => {
  it('leaves plain text and numbers alone, and empties null', () => {
    expect(csvCell('Sara')).toBe('Sara');
    expect(csvCell(4000)).toBe('4000');
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
  });
  it('quotes commas, quotes and new lines', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('a\nb')).toBe('"a\nb"');
  });
  it('defuses formulas but keeps plain negative numbers', () => {
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('+201015336450x')).toBe("'+201015336450x");
    expect(csvCell('-5')).toBe('-5');
  });
});

describe('toCsv', () => {
  it('writes a header and rows with CRLF', () => {
    expect(toCsv(['a', 'b'], [[1, 'x,y']])).toBe('a,b\r\n1,"x,y"\r\n');
  });
});
