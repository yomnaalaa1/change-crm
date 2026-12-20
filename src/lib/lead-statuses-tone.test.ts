import { describe, expect, it } from 'vitest';

import { BOARD_STATUSES, LEAD_STATUSES, isClosedStatus, statusTone } from './lead-statuses';

describe('statusTone', () => {
  it('has a tone for every status', () => {
    for (const status of LEAD_STATUSES) {
      expect(['neutral', 'info', 'success', 'warning', 'danger']).toContain(statusTone(status));
    }
  });

  it('uses danger for closed leads and success for good results', () => {
    expect(statusTone('Far')).toBe('danger');
    expect(statusTone('Not interested')).toBe('danger');
    expect(statusTone('Interested')).toBe('success');
    expect(statusTone('Paid')).toBe('success');
    expect(statusTone('Thinking')).toBe('warning');
    expect(statusTone('New')).toBe('info');
  });
});

describe('BOARD_STATUSES', () => {
  it('has no closed or paid leads', () => {
    for (const status of BOARD_STATUSES) {
      expect(isClosedStatus(status)).toBe(false);
      expect(status).not.toBe('Paid');
    }
    expect(BOARD_STATUSES).toHaveLength(7);
  });
});
