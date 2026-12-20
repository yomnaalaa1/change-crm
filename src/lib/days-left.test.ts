import { describe, expect, it } from 'vitest';

import { daysLeftInfo } from './days-left';

describe('daysLeftInfo', () => {
  it('is danger at 3 days or less', () => {
    expect(daysLeftInfo(3)).toEqual({ tone: 'danger', label: '3 days left' });
    expect(daysLeftInfo(1)).toEqual({ tone: 'danger', label: '1 day left' });
  });

  it('is warning from 4 to 15 days', () => {
    expect(daysLeftInfo(4).tone).toBe('warning');
    expect(daysLeftInfo(15).tone).toBe('warning');
  });

  it('is neutral above 15 days', () => {
    expect(daysLeftInfo(16)).toEqual({ tone: 'neutral', label: '16 days left' });
  });

  it('says "Ends today" on the last day', () => {
    expect(daysLeftInfo(0)).toEqual({ tone: 'danger', label: 'Ends today' });
  });

  it('says how long ago it expired', () => {
    expect(daysLeftInfo(-1)).toEqual({ tone: 'danger', label: 'Expired 1 day ago' });
    expect(daysLeftInfo(-5)).toEqual({ tone: 'danger', label: 'Expired 5 days ago' });
  });
});
