import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { DaysLeftBadge } from '@/components/ui/days-left-badge';
import { IdBadge } from '@/components/ui/id-badge';
import { PersonRow } from '@/components/ui/person-row';
import { StatTile } from '@/components/ui/stat-tile';
import { Tag } from '@/components/ui/tag';

describe('Button', () => {
  it('is a real button that does not submit forms by accident', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'button');
  });

  it('calls onClick and can be disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Go</Button>);
    await user.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} disabled>
        Go
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Go' })).toBeDisabled();
  });

  it('has a touch target of at least 44px (min-h-11)', () => {
    render(<Button>Tap</Button>);
    expect(screen.getByRole('button', { name: 'Tap' })).toHaveClass('min-h-11');
  });
});

describe('Chip', () => {
  it('tells screen readers if it is selected', () => {
    const { rerender } = render(<Chip>New</Chip>);
    expect(screen.getByRole('button', { name: 'New' })).toHaveAttribute('aria-pressed', 'false');
    rerender(<Chip selected>New</Chip>);
    expect(screen.getByRole('button', { name: 'New' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows a count', () => {
    render(<Chip count={12}>Interested</Chip>);
    expect(screen.getByText('12')).toBeInTheDocument();
  });
});

describe('Tag, IdBadge and DaysLeftBadge', () => {
  it('Tag shows its text with the chosen tone', () => {
    render(<Tag tone="ladies">Ladies</Tag>);
    expect(screen.getByText('Ladies')).toHaveClass('bg-tag-ladies');
  });

  it('IdBadge shows the ID as it is', () => {
    render(<IdBadge id="cf512" />);
    expect(screen.getByText('cf512')).toBeInTheDocument();
  });

  it('DaysLeftBadge uses text and the right tone', () => {
    const { rerender } = render(<DaysLeftBadge days={2} />);
    expect(screen.getByText('2 days left')).toHaveClass('text-danger');
    rerender(<DaysLeftBadge days={10} />);
    expect(screen.getByText('10 days left')).toHaveClass('text-warning');
    rerender(<DaysLeftBadge days={30} />);
    expect(screen.getByText('30 days left')).toHaveClass('text-tag-neutral-ink');
  });
});

describe('StatTile', () => {
  it('shows the number and the label', () => {
    render(<StatTile value={12} label="Call today" />);
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('Call today')).toBeInTheDocument();
  });
});

describe('PersonRow "Check phone"', () => {
  it('opens the person page when there is a link', () => {
    render(<PersonRow name="Mona Ali" reason="1 month" phone={null} href="/members/abc" />);
    expect(screen.getByRole('link', { name: 'Check phone of Mona Ali' })).toHaveAttribute(
      'href',
      '/members/abc',
    );
  });

  it('is plain text when there is no link', () => {
    render(<PersonRow name="Mona Ali" reason="1 month" phone={null} />);
    expect(screen.getByText('Check phone')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Check phone/ })).not.toBeInTheDocument();
  });
});
