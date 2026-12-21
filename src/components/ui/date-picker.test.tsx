import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { DatePicker, DatePickerField } from '@/components/ui/date-picker';

function Harness({ initial = '', min }: { initial?: string; min?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <label htmlFor="d">Start date</label>
      <DatePicker
        id="d"
        value={value}
        onValueChange={setValue}
        min={min}
        placeholder="Today"
        clearable
      />
      <output data-testid="value">{value}</output>
    </>
  );
}

describe('DatePicker', () => {
  it('shows the placeholder, then the picked day in plain words', async () => {
    const user = userEvent.setup();
    render(<Harness initial="2026-12-20" />);
    const trigger = screen.getByRole('button', { name: /start date/i });
    expect(trigger).toHaveTextContent('20 Dec 2026');

    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: /December 21st/i }));
    expect(screen.getByTestId('value')).toHaveTextContent('2026-12-21');
    expect(trigger).toHaveTextContent('21 Dec 2026');
  });

  it('shows the placeholder when empty', () => {
    render(<Harness />);
    expect(screen.getByRole('button', { name: /start date/i })).toHaveTextContent('Today');
  });

  it('cannot pick a day before the minimum', async () => {
    const user = userEvent.setup();
    render(<Harness initial="2026-12-20" min="2026-12-20" />);
    await user.click(screen.getByRole('button', { name: /start date/i }));
    expect(screen.getByRole('button', { name: /December 19th/i })).toBeDisabled();
  });

  it('clears the date', async () => {
    const user = userEvent.setup();
    render(<Harness initial="2026-12-20" />);
    await user.click(screen.getByRole('button', { name: /start date/i }));
    await user.click(screen.getByRole('button', { name: /clear date/i }));
    expect(screen.getByTestId('value')).toBeEmptyDOMElement();
  });
});

describe('DatePickerField', () => {
  it('sends its value in a plain form', () => {
    const { container } = render(
      <form>
        <DatePickerField id="f" name="from" defaultValue="2026-12-05" />
      </form>,
    );
    const hidden = container.querySelector<HTMLInputElement>('input[type="hidden"][name="from"]');
    expect(hidden?.value).toBe('2026-12-05');
  });
});
