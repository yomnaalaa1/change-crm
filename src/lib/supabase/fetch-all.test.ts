import { describe, expect, it } from 'vitest';

import { fetchAllRows } from './fetch-all';

const source = (n: number) => (from: number, to: number) =>
  Promise.resolve({
    data: Array.from({ length: Math.max(0, Math.min(to + 1, n) - from) }, (_, i) => from + i),
    error: null,
  });

describe('fetchAllRows', () => {
  it('reads past 1000 rows', async () => {
    const { rows, failed } = await fetchAllRows(source(2500), 3000);
    expect(failed).toBe(false);
    expect(rows).toHaveLength(2500);
  });

  it('stops at max', async () => {
    expect((await fetchAllRows(source(5000), 2000)).rows).toHaveLength(2000);
  });

  it('reports an error', async () => {
    const result = await fetchAllRows(
      () => Promise.resolve({ data: null, error: new Error('x') }),
      100,
    );
    expect(result.failed).toBe(true);
  });
});
