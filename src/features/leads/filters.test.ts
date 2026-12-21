import { describe, expect, it } from 'vitest';

import {
  applyLeadFilters,
  countByFilter,
  hasActiveFilters,
  leadsHref,
  matchesFollowUp,
  matchesSearch,
  matchesStatusFilter,
  paginate,
  parseLeadFilters,
  sortLeads,
  type LeadFilters,
} from './filters';

const DEFAULTS: LeadFilters = {
  status: 'open',
  q: '',
  view: 'auto',
  program: null,
  source: null,
  followUp: 'any',
  sort: 'newest',
  page: 1,
};

describe('parseLeadFilters', () => {
  it('defaults to open leads and no search', () => {
    expect(parseLeadFilters({})).toEqual(DEFAULTS);
  });

  it('reads a status and a search', () => {
    expect(parseLeadFilters({ status: 'Interested', q: ' marwa ' })).toEqual({
      ...DEFAULTS,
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

  it('reads the page, keeps it 1 or more and falls back to 1 for junk', () => {
    expect(parseLeadFilters({ page: '3' }).page).toBe(3);
    expect(parseLeadFilters({ page: '0' }).page).toBe(1);
    expect(parseLeadFilters({ page: '-4' }).page).toBe(1);
    expect(parseLeadFilters({ page: 'abc' }).page).toBe(1);
    expect(parseLeadFilters({ page: '2.9' }).page).toBe(2);
    expect(parseLeadFilters({ page: '999999999' }).page).toBe(10_000);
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

describe('parseLeadFilters — view, program, source, next call, sort', () => {
  it('reads every new choice', () => {
    expect(
      parseLeadFilters({
        view: 'list',
        program: 'Ladies',
        source: 'Meta ad',
        followUp: 'overdue',
        sort: 'money',
      }),
    ).toEqual({
      ...DEFAULTS,
      view: 'list',
      program: 'Ladies',
      source: 'Meta ad',
      followUp: 'overdue',
      sort: 'money',
    });
  });

  it('falls back to the defaults for unknown values', () => {
    expect(
      parseLeadFilters({
        view: 'grid',
        program: 'Kick Boxing',
        source: 'TikTok',
        followUp: 'later',
        sort: 'random',
      }),
    ).toEqual(DEFAULTS);
  });
});

describe('matchesFollowUp', () => {
  const today = '2026-12-21';
  const on = (next_follow_up: string | null) => ({ next_follow_up });

  it('any matches everything', () => {
    expect(matchesFollowUp(on(null), 'any', today)).toBe(true);
    expect(matchesFollowUp(on('2030-01-01'), 'any', today)).toBe(true);
  });

  it('overdue is before today only', () => {
    expect(matchesFollowUp(on('2026-12-20'), 'overdue', today)).toBe(true);
    expect(matchesFollowUp(on('2026-12-21'), 'overdue', today)).toBe(false);
    expect(matchesFollowUp(on(null), 'overdue', today)).toBe(false);
  });

  it('today is exactly today', () => {
    expect(matchesFollowUp(on('2026-12-21'), 'today', today)).toBe(true);
    expect(matchesFollowUp(on('2026-12-22'), 'today', today)).toBe(false);
  });

  it('week is today up to 7 days ahead, across a month end', () => {
    expect(matchesFollowUp(on('2026-12-21'), 'week', today)).toBe(true);
    expect(matchesFollowUp(on('2026-12-28'), 'week', today)).toBe(true);
    expect(matchesFollowUp(on('2026-12-29'), 'week', today)).toBe(false);
    expect(matchesFollowUp(on('2026-12-20'), 'week', today)).toBe(false);
    expect(matchesFollowUp(on('2027-01-03'), 'week', '2026-12-30')).toBe(true);
  });

  it('none is a lead without a date', () => {
    expect(matchesFollowUp(on(null), 'none', today)).toBe(true);
    expect(matchesFollowUp(on('2026-12-21'), 'none', today)).toBe(false);
  });
});

describe('applyLeadFilters', () => {
  const base = {
    phone: '201015336450',
    next_follow_up: null,
    source: 'Manual' as const,
    program: null,
  };
  const leads = [
    { ...base, name: 'Sara', program: 'Ladies' as const, source: 'Meta ad' as const },
    { ...base, name: 'Omar', program: 'Mixed' as const },
    { ...base, name: 'Nour', program: 'Ladies' as const, next_follow_up: '2026-12-20' },
  ];
  const today = '2026-12-21';

  it('does nothing with default choices', () => {
    expect(applyLeadFilters(leads, DEFAULTS, today)).toHaveLength(3);
  });

  it('narrows by program, source and next call together', () => {
    expect(applyLeadFilters(leads, { ...DEFAULTS, program: 'Ladies' }, today)).toHaveLength(2);
    expect(
      applyLeadFilters(leads, { ...DEFAULTS, program: 'Ladies', source: 'Meta ad' }, today).map(
        (lead) => lead.name,
      ),
    ).toEqual(['Sara']);
    expect(
      applyLeadFilters(leads, { ...DEFAULTS, followUp: 'overdue' }, today).map((l) => l.name),
    ).toEqual(['Nour']);
  });

  it('keeps the search working with the other choices', () => {
    expect(applyLeadFilters(leads, { ...DEFAULTS, q: 'omar', program: 'Ladies' }, today)).toEqual(
      [],
    );
  });
});

describe('sortLeads', () => {
  const leads = [
    { name: 'bravo', expected_egp: 100, next_follow_up: '2026-12-25' },
    { name: 'Alpha', expected_egp: 900, next_follow_up: null },
    { name: 'charlie', expected_egp: 0, next_follow_up: '2026-12-22' },
  ];

  it('newest keeps the database order and does not change the input', () => {
    const copy = [...leads];
    expect(sortLeads(leads, 'newest').map((l) => l.name)).toEqual(['bravo', 'Alpha', 'charlie']);
    expect(leads).toEqual(copy);
  });

  it('sorts by name ignoring letter case', () => {
    expect(sortLeads(leads, 'name').map((l) => l.name)).toEqual(['Alpha', 'bravo', 'charlie']);
  });

  it('sorts by expected money, highest first', () => {
    expect(sortLeads(leads, 'money').map((l) => l.name)).toEqual(['Alpha', 'bravo', 'charlie']);
  });

  it('sorts by next call, soonest first, no date last', () => {
    expect(sortLeads(leads, 'call').map((l) => l.name)).toEqual(['charlie', 'bravo', 'Alpha']);
  });
});

describe('hasActiveFilters', () => {
  it('is false for the defaults, even with a view or status chosen', () => {
    expect(hasActiveFilters(DEFAULTS)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULTS, view: 'board', status: 'Came' })).toBe(false);
  });

  it('is true when anything is narrowed', () => {
    expect(hasActiveFilters({ ...DEFAULTS, q: 'a' })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULTS, program: 'Mixed' })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULTS, sort: 'name' })).toBe(true);
  });
});

describe('leadsHref', () => {
  it('builds the address and leaves defaults out', () => {
    expect(leadsHref(DEFAULTS)).toBe('/leads');
    expect(leadsHref(DEFAULTS, { status: 'Came' })).toBe('/leads?status=Came');
    expect(leadsHref({ ...DEFAULTS, q: 'marwa' })).toBe('/leads?q=marwa');
    expect(leadsHref({ ...DEFAULTS, q: 'a b' }, { status: 'closed' })).toBe(
      '/leads?status=closed&q=a+b',
    );
  });

  it('keeps every other choice when one changes', () => {
    const filters: LeadFilters = {
      ...DEFAULTS,
      view: 'list',
      program: 'Ladies',
      source: 'Walk-in',
      followUp: 'today',
      sort: 'call',
    };
    expect(leadsHref(filters, { status: 'New' })).toBe(
      '/leads?status=New&view=list&program=Ladies&source=Walk-in&followUp=today&sort=call',
    );
    expect(leadsHref(filters, { view: 'auto' })).toBe(
      '/leads?program=Ladies&source=Walk-in&followUp=today&sort=call',
    );
  });

  it('adds the page only when asked and goes back to page 1 on any other change', () => {
    const filters: LeadFilters = { ...DEFAULTS, q: 'sara', page: 1 };
    expect(leadsHref(filters, { page: 2 })).toBe('/leads?q=sara&page=2');
    expect(leadsHref(filters, { page: 1 })).toBe('/leads?q=sara');
    expect(leadsHref({ ...filters, page: 2 }, { status: 'New' })).toBe('/leads?status=New&q=sara');
    expect(leadsHref({ ...filters, page: 2 }, { sort: 'name' })).toBe('/leads?q=sara&sort=name');
  });
});

describe('paginate', () => {
  const list = Array.from({ length: 52 }, (_, index) => index + 1);

  it('cuts the list into 25 per page', () => {
    expect(paginate(list, 1)).toMatchObject({
      page: 1,
      pageCount: 3,
      from: 1,
      to: 25,
      items: list.slice(0, 25),
    });
    expect(paginate(list, 2).items).toEqual(list.slice(25, 50));
    expect(paginate(list, 3)).toMatchObject({ page: 3, from: 51, to: 52, items: [51, 52] });
  });

  it('clamps a page past the end to the last page and a page below 1 to the first', () => {
    expect(paginate(list, 99)).toMatchObject({ page: 3, items: [51, 52] });
    expect(paginate(list, 0).page).toBe(1);
  });

  it('handles an empty list', () => {
    expect(paginate([], 1)).toMatchObject({
      items: [],
      page: 1,
      pageCount: 1,
      from: 0,
      to: 0,
    });
  });
});
