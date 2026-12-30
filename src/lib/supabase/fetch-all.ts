/**
 * Supabase returns at most 1000 rows per request (the project setting), even when `.limit()` asks
 * for more. This reads page by page until the end or `max` rows, so lists and money totals are
 * never cut short without a warning.
 */
const PAGE = 1000;

interface Page<T> {
  data: T[] | null;
  error: unknown;
}

export async function fetchAllRows<T>(
  page: (from: number, to: number) => PromiseLike<Page<T>>,
  max: number,
): Promise<{ rows: T[]; failed: boolean }> {
  const rows: T[] = [];
  for (let from = 0; from < max; from += PAGE) {
    const to = Math.min(from + PAGE, max) - 1;
    const { data, error } = await page(from, to);
    if (error !== null && error !== undefined) return { rows: [], failed: true };
    const chunk = data ?? [];
    rows.push(...chunk);
    if (chunk.length < to - from + 1) break;
  }
  return { rows, failed: false };
}
