import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AcademySwitch } from '@/components/academy-switch';
import { BottomNav } from '@/components/bottom-nav';
import { NAV_ITEMS } from '@/components/nav-items';
import { Sidebar } from '@/components/sidebar';

describe('navigation items', () => {
  it('has the 5 items in the agreed order', () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual([
      'Today',
      'Leads',
      'Members',
      'Renewals',
      'Money',
    ]);
  });
});

describe('BottomNav', () => {
  it('shows 5 links and marks the current page', () => {
    render(<BottomNav activeHref="/members" inline />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('link')).toHaveLength(5);
    expect(within(nav).getByRole('link', { name: 'Members' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current');
  });

  it('is hidden on laptop screens unless inline', () => {
    const { rerender } = render(<BottomNav activeHref="/" />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveClass('lg:hidden');
    rerender(<BottomNav activeHref="/" inline />);
    expect(screen.getByRole('navigation', { name: 'Main' })).not.toHaveClass('lg:hidden');
  });
});

describe('AcademySwitch', () => {
  it('shows both academies and marks the chosen one', () => {
    render(<AcademySwitch value="xfit" onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'X Fit' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Change' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('tells the parent which academy was picked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<AcademySwitch value="change" onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'X Fit' }));
    expect(onChange).toHaveBeenCalledWith('xfit');
  });
});

describe('Sidebar', () => {
  it('has the logo, the switch, 5 menu items and the Add member button', () => {
    render(<Sidebar activeHref="/leads" academy="change" onAcademyChange={vi.fn()} inline />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('link')).toHaveLength(5);
    expect(within(nav).getByRole('link', { name: 'Leads' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('group', { name: 'Academy' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add member' })).toBeInTheDocument();
  });
});
