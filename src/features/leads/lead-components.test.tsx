import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { FilterBar } from '@/features/leads/filter-bar';
import type { LeadFilters } from '@/features/leads/filters';
import { LeadBoard } from '@/features/leads/lead-board';
import { LeadCard } from '@/features/leads/lead-card';
import { LeadList } from '@/features/leads/lead-list';
import type { LeadOverview } from '@/features/leads/schema';
import { StatusChips } from '@/features/leads/status-chips';
import { ViewToggle } from '@/features/leads/view-toggle';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/leads',
}));

const lead: LeadOverview = {
  id: '3f1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d',
  name: 'Sara Ahmed',
  status: 'New',
  source: 'Meta ad',
  program: 'Ladies',
  expected_egp: 4500,
  next_follow_up: '2026-12-22',
  notes: null,
  created_at: '2026-12-20T10:00:00Z',
  person_id: null,
  contact_id: '9a1c2b1e-8a4e-4b2e-9d57-2f6f0a1b2c3d',
  phone: '201015336450',
  phone_valid: true,
  package_id: null,
  package_name: null,
  package_price_egp: null,
};

describe('LeadCard', () => {
  it('links to the lead and shows the key facts', () => {
    render(<LeadCard lead={lead} />);
    expect(screen.getByRole('link')).toHaveAttribute('href', `/leads/${lead.id}`);
    expect(screen.getByText('Sara Ahmed')).toBeInTheDocument();
    expect(screen.getByText('201015336450')).toBeInTheDocument();
    expect(screen.getByText('Ladies')).toBeInTheDocument();
    expect(screen.getByText(/22 Dec 2026/)).toBeInTheDocument();
  });

  it('says so when the phone is not valid', () => {
    render(<LeadCard lead={{ ...lead, phone: null, phone_valid: false }} />);
    expect(screen.getByText('No valid phone yet')).toBeInTheDocument();
  });
});

const filters: LeadFilters = {
  status: 'open',
  q: '',
  view: 'auto',
  program: null,
  source: null,
  followUp: 'any',
  sort: 'newest',
};

describe('StatusChips', () => {
  it('marks the active chip and keeps the search text in the links', () => {
    const counts = { open: 3, closed: 1, New: 2 } as never;
    render(<StatusChips filters={{ ...filters, status: 'New', q: 'sara' }} counts={counts} />);
    const active = screen.getByRole('link', { name: /^New/ });
    expect(active).toHaveAttribute('aria-current', 'page');
    expect(active).toHaveAttribute('href', '/leads?status=New&q=sara');
    expect(screen.getByRole('link', { name: /^Open/ })).toHaveAttribute('href', '/leads?q=sara');
  });
});

describe('LeadBoard', () => {
  it('puts each lead in its status column', () => {
    render(<LeadBoard leads={[lead]} />);
    const column = screen.getByRole('region', { name: 'New' });
    expect(column).toHaveTextContent('Sara Ahmed');
    expect(screen.getByRole('region', { name: 'Interested' })).not.toHaveTextContent('Sara');
  });
});

describe('LeadBoard columns', () => {
  it('shows a no-leads note in an empty column and can show a single column', () => {
    render(<LeadBoard leads={[lead]} statuses={['New', 'Came']} />);
    expect(screen.getAllByRole('region')).toHaveLength(2);
    expect(screen.getByRole('region', { name: 'Came' })).toHaveTextContent('No leads here');
  });

  it('leaves the status tag off the cards because the column says it', () => {
    render(<LeadBoard leads={[lead]} statuses={['New']} />);
    // "New" appears once: the column heading. The card has no "New" tag.
    expect(within(screen.getByRole('region', { name: 'New' })).getAllByText('New')).toHaveLength(1);
  });
});

describe('LeadList', () => {
  it('shows one linked row per lead with the key facts', () => {
    render(<LeadList leads={[lead]} />);
    const row = screen.getByRole('link', { name: /Sara Ahmed/ });
    expect(row).toHaveAttribute('href', `/leads/${lead.id}`);
    expect(row).toHaveTextContent('201015336450');
    expect(row).toHaveTextContent('New');
    expect(row).toHaveTextContent('Meta ad');
    expect(row).toHaveTextContent('4,500 EGP');
  });
});

describe('ViewToggle', () => {
  it('marks the chosen view and keeps the other choices in the links', () => {
    render(<ViewToggle filters={{ ...filters, view: 'list', q: 'sara' }} />);
    expect(screen.getByRole('link', { name: 'List' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Board' })).toHaveAttribute(
      'href',
      '/leads?q=sara&view=board',
    );
  });
});

describe('FilterBar', () => {
  it('hides the program filter at X Fit and the Guest/Tour source at Change', () => {
    const { rerender } = render(<FilterBar filters={filters} academy="change" />);
    expect(screen.getByLabelText('Program')).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Guest/Tour' })).not.toBeInTheDocument();
    rerender(<FilterBar filters={filters} academy="xfit" />);
    expect(screen.queryByLabelText('Program')).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Guest/Tour' })).toBeInTheDocument();
  });

  it('offers Clear filters only when something is chosen', () => {
    const { rerender } = render(<FilterBar filters={filters} academy="change" />);
    expect(screen.queryByRole('link', { name: 'Clear filters' })).not.toBeInTheDocument();
    rerender(
      <FilterBar filters={{ ...filters, program: 'Ladies', view: 'board' }} academy="change" />,
    );
    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute(
      'href',
      '/leads?view=board',
    );
  });
});

describe('AddLeadForm', async () => {
  const { AddLeadForm } = await import('@/features/leads/add-lead-form');
  const { AcademyProvider } = await import('@/components/academy-provider');

  it('shows who owns the phone when it is a duplicate, then adds a family member', async () => {
    const user = userEvent.setup();
    const action = vi
      .fn()
      .mockResolvedValueOnce({
        status: 'duplicate',
        match: {
          contactId: lead.contact_id,
          people: [{ id: 'p1', name: 'Mona Ali', memberId: 'cf120' }],
          leads: [],
        },
      })
      .mockResolvedValueOnce({ status: 'created', leadId: lead.id });
    render(
      <AcademyProvider>
        <AddLeadForm action={action} />
      </AcademyProvider>,
    );
    await user.type(screen.getByLabelText(/^Name/), 'Nour');
    await user.type(screen.getByLabelText(/^Phone/), '01015336450');
    await user.click(screen.getByRole('button', { name: 'Save lead' }));
    expect(await screen.findByText(/already in the CRM/)).toBeInTheDocument();
    expect(screen.getByText(/Mona Ali \(cf120\)/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'New family member' }));
    expect(action).toHaveBeenLastCalledWith(
      expect.objectContaining({ contactId: lead.contact_id }),
    );
  });

  it('shows the error from the server', async () => {
    const user = userEvent.setup();
    const action = vi.fn().mockResolvedValue({ status: 'error', message: 'Type the name.' });
    render(
      <AcademyProvider>
        <AddLeadForm action={action} />
      </AcademyProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Save lead' }));
    expect(await screen.findByText('Type the name.')).toBeInTheDocument();
  });
});
