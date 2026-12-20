import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TodayView, type TodayData } from '@/components/today-view';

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

describe('Today view', () => {
  it('shows the title, the numbers and an empty call list', () => {
    render(<TodayView data={base} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Today · Change' })).toBeInTheDocument();
    expect(screen.getByText('Ending this week')).toBeInTheDocument();
    expect(screen.getByText('Nobody to call right now')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the style guide' })).toHaveAttribute(
      'href',
      '/styleguide',
    );
  });

  it('asks for a target when none is set', () => {
    render(<TodayView data={{ ...base, target: null }} />);
    expect(screen.getByRole('link', { name: 'Set the target' })).toHaveAttribute('href', '/money');
  });
});
