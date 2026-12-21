import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Switch } from '@/components/ui/switch';

describe('Switch', () => {
  it('shows its state and toggles when clicked', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    const { rerender } = render(
      <Switch checked={false} onCheckedChange={onCheckedChange}>
        On sale
      </Switch>,
    );
    const control = screen.getByRole('switch', { name: 'On sale' });
    expect(control).toHaveAttribute('aria-checked', 'false');
    await user.click(control);
    expect(onCheckedChange).toHaveBeenCalledWith(true);

    rerender(
      <Switch checked onCheckedChange={onCheckedChange}>
        On sale
      </Switch>,
    );
    expect(control).toHaveAttribute('aria-checked', 'true');
    await user.click(control);
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  });

  it('works with an aria-label and does nothing while disabled', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Switch checked disabled onCheckedChange={onCheckedChange} aria-label="1 month on sale" />,
    );
    const control = screen.getByRole('switch', { name: '1 month on sale' });
    expect(control).toBeDisabled();
    await user.click(control);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});
