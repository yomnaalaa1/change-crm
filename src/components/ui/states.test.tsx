import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { SkeletonList } from '@/components/ui/skeleton';
import { Toast } from '@/components/ui/toast';

describe('EmptyState', () => {
  it('shows the title, the hint and the main action', () => {
    render(
      <EmptyState title="No follow-ups today" hint="Add a lead" action={<button>Add</button>} />,
    );
    expect(screen.getByText('No follow-ups today')).toBeInTheDocument();
    expect(screen.getByText('Add a lead')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });
});

describe('SkeletonList', () => {
  it('announces loading and draws the rows', () => {
    const { container } = render(<SkeletonList rows={4} />);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThanOrEqual(4);
  });
});

describe('ErrorState', () => {
  it('shows the message as an alert and can try again', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorState message="Could not load. Try again." onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load. Try again.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('has no retry button when there is nothing to retry', () => {
    render(<ErrorState message="Oops" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('Toast', () => {
  it('shows a message and is empty when the message is null', () => {
    const { rerender } = render(<Toast message="Saved" />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    rerender(<Toast message={null} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
