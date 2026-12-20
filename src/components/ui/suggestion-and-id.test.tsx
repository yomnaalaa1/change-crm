import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { IdConfirmCard } from '@/components/ui/id-confirm-card';
import { SuggestionCard } from '@/components/ui/suggestion-card';

describe('SuggestionCard', () => {
  it('shows the package and price and lets Yomna accept or change it', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();
    const onChange = vi.fn();
    render(
      <SuggestionCard
        packageName="6 months"
        price={12000}
        reason="Most bought in Ladies"
        onAccept={onAccept}
        onChange={onChange}
      />,
    );
    expect(screen.getByText('Suggested for your target')).toBeInTheDocument();
    expect(screen.getByText('6 months')).toBeInTheDocument();
    expect(screen.getByText('12,000')).toBeInTheDocument();
    expect(screen.getByText('Most bought in Ladies')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Accept' }));
    await user.click(screen.getByRole('button', { name: 'Change' }));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe('IdConfirmCard', () => {
  it('shows the suggested ID and waits for the confirm tap', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<IdConfirmCard suggestedId="cf600" inGolds onConfirm={onConfirm} />);
    expect(screen.getByText('Next ID — please confirm')).toBeInTheDocument();
    expect(screen.getByText('cf600')).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Confirm cf600' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('reminds Yomna about Gold’s only for Change', () => {
    const { rerender } = render(<IdConfirmCard suggestedId="cf600" inGolds onConfirm={vi.fn()} />);
    expect(screen.getByText(/never writes to Gold/)).toBeInTheDocument();
    rerender(<IdConfirmCard suggestedId="x1" inGolds={false} onConfirm={vi.fn()} />);
    expect(screen.queryByText(/never writes to Gold/)).not.toBeInTheDocument();
  });

  it('can be disabled after confirming', () => {
    render(<IdConfirmCard suggestedId="x1" inGolds={false} onConfirm={vi.fn()} disabled />);
    expect(screen.getByRole('button', { name: 'Confirm x1' })).toBeDisabled();
  });
});
