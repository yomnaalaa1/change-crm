import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MemberActions, MembershipCell, StatusTag } from './member-parts';
import type { MemberOverview } from './schema';

const member: MemberOverview = {
  id: '5b1f3a0e-1111-4222-8333-944455556666',
  name: 'Karim Sherif',
  member_id: 'cf601',
  program: 'Mixed',
  notes: null,
  created_at: '2026-01-01',
  contact_id: '5b1f3a0e-1111-4222-8333-944455556667',
  phone: '201015336450',
  phone_valid: true,
  package_name: '1 month',
  start_date: '2026-11-25',
  end_date: '2026-12-24',
};

describe('member parts', () => {
  it('shows the status label', () => {
    render(<StatusTag status="expiring_soon" />);
    expect(screen.getByText('Expiring soon')).toBeInTheDocument();
  });

  it('shows the range and days left', () => {
    render(<MembershipCell member={member} today="2026-12-21" />);
    expect(screen.getByText('25 Nov to 24 Dec')).toBeInTheDocument();
    expect(screen.getByText('3 days left')).toBeInTheDocument();
  });

  it('offers WhatsApp and Call for a valid phone', () => {
    render(<MemberActions member={member} />);
    expect(screen.getByRole('link', { name: 'WhatsApp Karim Sherif' })).toHaveAttribute(
      'href',
      'https://wa.me/201015336450',
    );
    expect(screen.getByRole('link', { name: 'Call Karim Sherif' })).toHaveAttribute(
      'href',
      'tel:+201015336450',
    );
  });

  it('shows Check phone for a bad phone', () => {
    render(<MemberActions member={{ ...member, phone_valid: false }} />);
    expect(screen.getByText('Check phone')).toBeInTheDocument();
  });
});
