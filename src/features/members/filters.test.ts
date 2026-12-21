import { describe, expect, it } from 'vitest';

import {
  hasActiveFilters,
  matchesFilters,
  membersHref,
  paginate,
  parseMemberFilters,
  sortMembers,
  statusOf,
} from '@/features/members/filters';
import type { MemberOverview } from '@/features/members/schema';

const TODAY = '2026-12-21';

function member(over: Partial<MemberOverview> = {}): MemberOverview {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Sara',
    member_id: 'cf1',
    program: 'Ladies',
    notes: null,
    created_at: '2026-01-01T00:00:00Z',
    contact_id: '00000000-0000-4000-8000-000000000002',
    phone: '201015336450',
    phone_valid: true,
    package_name: '1 month',
    start_date: '2026-11-21',
    end_date: '2026-12-21',
    ...over,
  };
}

describe('parseMemberFilters', () => {
  it('uses defaults for an empty or unknown address', () => {
    const f = parseMemberFilters({ view: 'grid', status: 'x', ends: '99', sort: '??' });
    expect(f).toMatchObject({ view: 'list', status: null, endsWithin: null, sort: 'name' });
  });
  it('reads valid values and the old bad-phone link', () => {
    const f = parseMemberFilters({ view: 'board', ends: '15', filter: 'bad-phone', q: ' ali ' });
    expect(f).toMatchObject({ view: 'board', endsWithin: 15, problem: 'bad-phone', q: 'ali' });
  });
  it('takes the first value of a repeated param', () => {
    expect(parseMemberFilters({ status: ['expired', 'active'] }).status).toBe('expired');
  });
});

describe('statusOf', () => {
  it('has no membership without an end date', () => {
    expect(statusOf(member({ end_date: null }), TODAY)).toBe('none');
  });
  it('uses the 30 day and 7 day boundaries', () => {
    expect(statusOf(member({ end_date: '2027-01-20' }), TODAY)).toBe('expiring_soon');
    expect(statusOf(member({ end_date: '2027-01-21' }), TODAY)).toBe('active');
    expect(statusOf(member({ end_date: '2026-12-15' }), TODAY)).toBe('expired');
    expect(statusOf(member({ end_date: '2026-12-14' }), TODAY)).toBe('inactive');
  });
});

describe('matchesFilters', () => {
  const none = parseMemberFilters({});
  it('matches everything by default', () => {
    expect(matchesFilters(member(), none, TODAY)).toBe(true);
  });
  it('filters by ends within, including today and excluding expired', () => {
    const f = parseMemberFilters({ ends: '7' });
    expect(matchesFilters(member({ end_date: TODAY }), f, TODAY)).toBe(true);
    expect(matchesFilters(member({ end_date: '2026-12-28' }), f, TODAY)).toBe(true);
    expect(matchesFilters(member({ end_date: '2026-12-29' }), f, TODAY)).toBe(false);
    expect(matchesFilters(member({ end_date: '2026-12-20' }), f, TODAY)).toBe(false);
    expect(matchesFilters(member({ end_date: null }), f, TODAY)).toBe(false);
  });
  it('filters by program, package and problems', () => {
    expect(matchesFilters(member(), parseMemberFilters({ program: 'Mixed' }), TODAY)).toBe(false);
    expect(matchesFilters(member(), parseMemberFilters({ package: '3 months' }), TODAY)).toBe(
      false,
    );
    expect(
      matchesFilters(
        member({ phone_valid: false }),
        parseMemberFilters({ problem: 'bad-phone' }),
        TODAY,
      ),
    ).toBe(true);
    expect(
      matchesFilters(member({ member_id: null }), parseMemberFilters({ problem: 'no-id' }), TODAY),
    ).toBe(true);
    expect(matchesFilters(member(), parseMemberFilters({ problem: 'no-id' }), TODAY)).toBe(false);
  });
});

describe('sortMembers', () => {
  const a = member({ id: 'a', name: 'Zed', end_date: '2026-12-30', created_at: '2026-01-02' });
  const b = member({ id: 'b', name: 'ali', end_date: null, created_at: '2026-03-01' });
  const c = member({ id: 'c', name: 'Mona', end_date: '2026-12-25', created_at: '2026-02-01' });
  it('sorts by name ignoring case', () => {
    expect(sortMembers([a, b, c], 'name').map((m) => m.id)).toEqual(['b', 'c', 'a']);
  });
  it('sorts by end date with no-date last', () => {
    expect(sortMembers([a, b, c], 'end').map((m) => m.id)).toEqual(['c', 'a', 'b']);
  });
  it('sorts newest first and does not change the input', () => {
    const input = [a, b, c];
    expect(sortMembers(input, 'newest').map((m) => m.id)).toEqual(['b', 'c', 'a']);
    expect(input[0]).toBe(a);
  });
});

describe('membersHref', () => {
  it('keeps other filters and removes with null', () => {
    const f = parseMemberFilters({ q: 'ali', status: 'expired' });
    expect(membersHref(f, { view: 'cards' })).toBe('/members?q=ali&status=expired&view=cards');
    expect(membersHref(f, { status: null, q: null })).toBe('/members');
  });
  it('maps pkg and endsWithin to their address names', () => {
    const f = parseMemberFilters({});
    expect(membersHref(f, { pkg: '1 month', endsWithin: 7 })).toBe(
      '/members?package=1+month&ends=7',
    );
  });
});

describe('hasActiveFilters', () => {
  it('ignores view and sort', () => {
    expect(hasActiveFilters(parseMemberFilters({ view: 'board', sort: 'end' }))).toBe(false);
    expect(hasActiveFilters(parseMemberFilters({ status: 'active' }))).toBe(true);
  });
});

describe('sort direction and extra filters', () => {
  const a = member({ id: 'a', name: 'Zed', member_id: 'cf380', end_date: '2026-12-30' });
  const b = member({ id: 'b', name: 'ali', member_id: 'cf5', end_date: null });
  const c = member({ id: 'c', name: 'Mona', member_id: null, end_date: '2026-12-25' });
  it('flips the direction and keeps empty values last', () => {
    expect(sortMembers([a, b, c], 'name', 'desc').map((m) => m.id)).toEqual(['a', 'c', 'b']);
    expect(sortMembers([a, b, c], 'end', 'desc').map((m) => m.id)).toEqual(['a', 'c', 'b']);
  });
  it('sorts member IDs by number, not by letters', () => {
    expect(sortMembers([a, b, c], 'id').map((m) => m.id)).toEqual(['b', 'a', 'c']);
  });
  it('reads direction, ID type and dates, and drops bad dates', () => {
    const f = parseMemberFilters({
      dir: 'desc',
      idtype: 'golds',
      endfrom: '2026-02-30',
      endto: '2026-12-31',
    });
    expect(f).toMatchObject({ dir: 'desc', idType: 'golds', endFrom: null, endTo: '2026-12-31' });
  });
  it('filters by ID type and date ranges', () => {
    const golds = member({ member_id: '10618' });
    expect(matchesFilters(golds, parseMemberFilters({ idtype: 'golds' }), TODAY)).toBe(true);
    expect(matchesFilters(member(), parseMemberFilters({ idtype: 'golds' }), TODAY)).toBe(false);
    expect(
      matchesFilters(member({ member_id: null }), parseMemberFilters({ idtype: 'crm' }), TODAY),
    ).toBe(false);
    const range = parseMemberFilters({ endfrom: '2026-12-21', endto: '2026-12-21' });
    expect(matchesFilters(member(), range, TODAY)).toBe(true);
    expect(matchesFilters(member({ end_date: '2026-12-22' }), range, TODAY)).toBe(false);
    expect(matchesFilters(member({ end_date: null }), range, TODAY)).toBe(false);
  });
});

describe('expired in the last N days', () => {
  const f = parseMemberFilters({ expired: '30' });
  it('reads only the preset values', () => {
    expect(f.expiredWithin).toBe(30);
    expect(parseMemberFilters({ expired: '31' }).expiredWithin).toBeNull();
  });
  it('matches yesterday and 30 days ago, not today, 31 days ago, future or no date', () => {
    expect(matchesFilters(member({ end_date: '2026-12-20' }), f, TODAY)).toBe(true);
    expect(matchesFilters(member({ end_date: '2026-11-21' }), f, TODAY)).toBe(true);
    expect(matchesFilters(member({ end_date: '2026-11-20' }), f, TODAY)).toBe(false);
    expect(matchesFilters(member({ end_date: TODAY }), f, TODAY)).toBe(false);
    expect(matchesFilters(member({ end_date: '2027-01-05' }), f, TODAY)).toBe(false);
    expect(matchesFilters(member({ end_date: null }), f, TODAY)).toBe(false);
  });
});

describe('archived', () => {
  it('is on only for archived=1 and survives other changes', () => {
    expect(parseMemberFilters({}).archived).toBe(false);
    expect(parseMemberFilters({ archived: 'yes' }).archived).toBe(false);
    const f = parseMemberFilters({ archived: '1' });
    expect(f.archived).toBe(true);
    expect(membersHref(f, { status: 'active' })).toBe('/members?status=active&archived=1');
  });
});

describe('pagination', () => {
  const list = Array.from({ length: 60 }, (_, i) => i);
  it('cuts pages of 25', () => {
    const p = paginate(list, 2);
    expect(p).toMatchObject({ page: 2, pageCount: 3, from: 26, to: 50 });
    expect(p.items).toHaveLength(25);
  });
  it('shows a short last page and clamps a page past the end', () => {
    expect(paginate(list, 99)).toMatchObject({ page: 3, from: 51, to: 60 });
    expect(paginate(list, 0).page).toBe(1);
  });
  it('shows everything on one page for "all"', () => {
    expect(paginate(list, 1, 'all')).toMatchObject({ page: 1, pageCount: 1, from: 1, to: 60 });
    expect(parseMemberFilters({ size: 'all' }).size).toBe('all');
    expect(parseMemberFilters({ size: '2000' }).size).toBe(2000);
    expect(parseMemberFilters({ size: '7' }).size).toBe(25);
  });
  it('handles an empty list', () => {
    expect(paginate([], 1)).toMatchObject({ page: 1, pageCount: 1, from: 0, to: 0, items: [] });
  });
  it('reads the page from the address and resets it on other changes', () => {
    expect(parseMemberFilters({ page: '3' }).page).toBe(3);
    expect(parseMemberFilters({ page: 'abc' }).page).toBe(1);
    expect(parseMemberFilters({ page: '-4' }).page).toBe(1);
    const f = parseMemberFilters({ page: '3' });
    expect(membersHref(f, { page: 4 })).toBe('/members?page=4');
    expect(membersHref(f, { status: 'active' })).toBe('/members?status=active');
  });
});
