import { describe, expect, it } from 'vitest';

import {
  countByFilter,
  leadsHref,
  matchesSearch,
  matchesStatusFilter,
  parseLeadFilters,
} from './filters';

describe('parseLeadFilters', () => {
  it('defaults to open leads and no search', () => {
    expect(parseLeadFilters({})).toEqual({ status: 'open', q: '' });
  });

  it('reads a status and a search', () => {
    expect(parseLeadFilters({ status: 'Interested', q: ' marwa ' })).toEqual({
      status: 'Interested',
      q: 'marwa',
    });
    expect(parseLeadFilters({ status: 'closed' }).status).toBe('closed');
  });

  it('ignores unknown statuses and takes the first value of a list', () => {
    expect(parseLeadFilters({ status: 'Hacked' }).status).toBe('open');
    expect(parseLeadFilters({ status: ['Came', 'Far'] }).status).toBe('Came');
  });

  it('does not show a single closed status, only the closed group', () => {
    expect(parseLeadFilters({ status: 'Far' }).status).toBe('open');
  });

  it('cuts a very long search', () => {
    expect(parseLeadFilters({ q: 'a'.repeat(200) }).q).toHaveLength(80);
  });
});

describe('matchesStatusFilter', () => {
  it('open means everything except closed and paid', () => {
    expect(matchesStatusFilter('New', 'open')).toBe(true);
    expect(matchesStatusFilter('Thinking', 'open')).toBe(true);
    expect(matchesStatusFilter('Far', 'open')).toBe(false);
    expect(matchesStatusFilter('Not interested', 'open')).toBe(false);
    expect(matchesStatusFilter('Paid', 'open')).toBe(false);
  });

  it('closed means Not interested and Far', () => {
    expect(matchesStatusFilter('Far', 'closed')).toBe(true);
    expect(matchesStatusFilter('Came', 'closed')).toBe(false);
  });

  it('a status filter matches only that status', () => {
    expect(matchesStatusFilter('Came', 'Came')).toBe(true);
    expect(matchesStatusFilter('Invited', 'Came')).toBe(false);
  });
});

describe('matchesSearch', () => {
  const lead = { name: 'Marwa Samir', phone: '201015336450' };

  it('matches everything when the search is empty', () => {
    expect(matchesSearch(lead, '')).toBe(true);
    expect(matchesSearch(lead, '   ')).toBe(true);
  });

  it('matches part of the name, in any letter case', () => {
    expect(matchesSearch(lead, 'marw')).toBe(true);
    expect(matchesSearch(lead, 'SAMIR')).toBe(true);
    expect(matchesSearch(lead, 'omar')).toBe(false);
  });

  it('matches part of the phone, even when typed with spaces or a leading 0', () => {
    expect(matchesSearch(lead, '1533')).toBe(true);
    expect(matchesSearch(lead, '101 533')).toBe(true);
    expect(matchesSearch(lead, '999')).toBe(false);
  });

  it('does not match a phone with only 1 or 2 digits typed', () => {
    expect(matchesSearch(lead, '20')).toBe(false);
  });

  it('handles a lead without a phone', () => {
    expect(matchesSearch({ name: 'No Phone', phone: null }, '123')).toBe(false);
    expect(matchesSearch({ name: 'No Phone', phone: null }, 'phone')).toBe(true);
  });
});

describe('countByFilter', () => {
  it('counts per status, open and closed', () => {
    const counts = countByFilter([
      { status: 'New' },
      { status: 'New' },
      { status: 'Interested' },
      { status: 'Far' },
      { status: 'Paid' },
    ]);
    expect(counts.New).toBe(2);
    expect(counts.Interested).toBe(1);
    expect(counts.open).toBe(3);
    expect(counts.closed).toBe(1);
    expect(counts.Came).toBe(0);
  });
});

describe('leadsHref', () => {
  it('builds the address and keeps the search text', () => {
    expect(leadsHref('open', '')).toBe('/leads');
    expect(leadsHref('Came', '')).toBe('/leads?status=Came');
    expect(leadsHref('open', 'marwa')).toBe('/leads?q=marwa');
    expect(leadsHref('closed', 'a b')).toBe('/leads?status=closed&q=a+b');
  });
});
