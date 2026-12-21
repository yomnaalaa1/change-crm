import { describe, expect, it } from 'vitest';

import { classifyRows, parseImportText } from './parse';

describe('parseImportText', () => {
  it('reads name and number in different shapes', () => {
    const rows = parseImportText(
      [
        'name,phone',
        'Mona Ali, 0101 533 6450',
        '01112223334 Sara',
        'Hana;+20 122 333 4455',
        '01015550000',
        '',
      ].join('\n'),
    );
    expect(rows.map((r) => [r.name, r.phone, r.valid])).toEqual([
      ['Mona Ali', '201015336450', true],
      ['Sara', '201112223334', true],
      ['Hana', '201223334455', true],
      ['', '201015550000', true],
    ]);
  });

  it('keeps the line number, skipping the header', () => {
    const rows = parseImportText('name,phone\nMona,01015336450');
    expect(rows[0]?.line).toBe(2);
  });

  it('reads Arabic digits', () => {
    const rows = parseImportText('منى ٠١٠١٥٣٣٦٤٥٠');
    expect(rows[0]?.phone).toBe('201015336450');
    expect(rows[0]?.name).toBe('منى');
  });

  it('marks a bad number instead of guessing', () => {
    const rows = parseImportText('Omar 12345678');
    expect(rows[0]?.valid).toBe(false);
    expect(rows[0]?.reason).not.toBeNull();
  });

  it('stops at 1000 rows', () => {
    const text = Array.from({ length: 1200 }, (_, i) => `01015${String(100000 + i).slice(1)}`).join(
      '\n',
    );
    expect(parseImportText(text)).toHaveLength(1000);
  });
});

describe('classifyRows', () => {
  it('labels each row', () => {
    const rows = parseImportText(
      ['A 01015336450', 'B 01112223334', 'C 01223334455', 'D 01015336450', 'E 123456789'].join(
        '\n',
      ),
    );
    const out = classifyRows(rows, {
      leads: new Set(['201112223334']),
      members: new Set(['201223334455']),
    });
    expect(out.map((r) => r.label)).toEqual([
      'new',
      'existing_lead',
      'existing_member',
      'duplicate_in_list',
      'needs_checking',
    ]);
  });

  it('a member beats a lead', () => {
    const rows = parseImportText('A 01015336450');
    const both = new Set(['201015336450']);
    expect(classifyRows(rows, { leads: both, members: both })[0]?.label).toBe('existing_member');
  });
});
