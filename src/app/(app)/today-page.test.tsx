import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AcademyProvider } from '@/components/academy-provider';
import { TodayView, type TodayData } from '@/components/today-view';
import type { LeadOverview } from '@/features/leads/schema';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

const base: TodayData = {
  academyLabel: 'Change',
  target: 200000,
  achieved: 62000,
  expected: 40000,
  callsDue: [],
  newLeads: 3,
  endingThisWeek: 5,
  recover: 12,
};

function callLead(overrides: Partial<LeadOverview> = {}): LeadOverview {
  return {
    id: 'lead-1',
    name: 'Mona K.',
    status: 'Interested',
    source: 'Meta ad',
    program: 'Mixed',
    expected_egp: 4000,
    next_follow_up: '2026-12-21',
    notes: null,
    created_at: '2026-12-19T10:00:00Z',
    person_id: null,
    contact_id: 'contact-1',
    phone: '201015336450',
    phone_valid: true,
    package_id: null,
    package_name: null,
    package_price_egp: null,
    ...overrides,
  };
}

function renderToday(data: TodayData) {
  return render(
    <AcademyProvider>
      <TodayView data={data} />
    </AcademyProvider>,
  );
}

describe('Today view', () => {
  it('shows the title, the numbers and an empty call list', () => {
    renderToday(base);
    expect(screen.getByRole('heading', { level: 1, name: 'Today · Change' })).toBeInTheDocument();
    expect(screen.getByText('Ending this week')).toBeInTheDocument();
    expect(screen.getByText('Nobody to call right now')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the style guide' })).toHaveAttribute(
      'href',
      '/styleguide',
    );
  });

  it('asks for a target when none is set', () => {
    renderToday({ ...base, target: null });
    expect(screen.getByRole('link', { name: 'Set the target' })).toHaveAttribute('href', '/money');
  });

  it('shows the greeting, hero numbers and lane links', () => {
    renderToday({
      ...base,
      today: '2026-12-21',
      dateLabel: 'Monday 21 December',
      monthLabel: 'December · Change',
      greeting: 'Good evening, Yomna',
    });
    expect(screen.getByText('Monday 21 December')).toBeInTheDocument();
    expect(screen.getByText('Good evening, Yomna')).toBeInTheDocument();
    expect(screen.getByText('December · Change')).toBeInTheDocument();
    expect(screen.getByText(/98,000 EGP still needed/)).toBeInTheDocument();
    expect(screen.getByText('Expected')).toBeInTheDocument();
    expect(screen.getByText('Still needed')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /See all 3/ })).toHaveAttribute(
      'href',
      '/leads?status=New',
    );
    expect(screen.getByRole('link', { name: /See all 5/ })).toHaveAttribute('href', '/renewals');
    expect(screen.getByRole('link', { name: /See all 12/ })).toHaveAttribute(
      'href',
      '/renewals?tab=recover',
    );
    expect(screen.getByRole('link', { name: /See all 0/ })).toHaveAttribute(
      'href',
      '/leads?sort=call',
    );
  });

  it('shows lane previews and phone call actions', () => {
    renderToday({
      ...base,
      today: '2026-12-21',
      callsDue: [callLead()],
      newLeads: 0,
      endingThisWeek: 1,
      recover: 0,
      newLeadItems: [
        {
          id: 'lead-2',
          href: '/leads/lead-2',
          name: 'Reem S.',
          phone: null,
          phoneValid: false,
          detail: 'Meta ad, Ladies',
        },
      ],
      endingItems: [
        {
          id: 'member-1',
          href: '/members/member-1',
          name: 'Laila M.',
          phone: '201015336450',
          phoneValid: true,
          detail: 'Renews at 4,000 EGP',
          badge: '2 days',
        },
      ],
    });
    expect(screen.getAllByText('Follow-up due today, Mixed')).not.toHaveLength(0);
    expect(screen.getByText('Meta ad, Ladies')).toBeInTheDocument();
    expect(screen.getByText('Renews at 4,000 EGP')).toBeInTheDocument();
    expect(screen.getByText('2 days')).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: 'Call Mona K.' })) {
      expect(link).toHaveAttribute('href', 'tel:+201015336450');
    }
    expect(screen.getByRole('link', { name: 'Open Mona K.' })).toHaveAttribute(
      'href',
      '/leads/lead-1',
    );
    expect(screen.getByRole('link', { name: 'Call Reem S.' })).toHaveAttribute(
      'href',
      '/leads/lead-2',
    );
  });
});
