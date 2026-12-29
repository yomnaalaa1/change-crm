/**
 * The call queue: open leads, newest first. A lead with a next call date in the future
 * waits until that day. The place in the queue travels in the page address.
 */
import { z } from 'zod';

import type { LeadStatus } from '@/lib/lead-statuses';

/** Statuses that never come up in the queue. */
export const CLOSED_FOR_QUEUE: readonly LeadStatus[] = ['Paid', 'Not interested', 'Far'];

export interface QueueCursor {
  id: string;
  createdAt: string;
}

export interface QueueState {
  called: number;
  skipped: number;
  /** The lead saved just before this one, so Yomna can open it again. */
  saved: string | null;
}

export type QueueParams = Partial<Record<'called' | 'skipped' | 'saved', string | string[]>>;

/** Database filter for "comes after this lead" (older, or same moment with a smaller id). */
export function olderThanFilter({ id, createdAt }: QueueCursor): string {
  return `created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt.${id})`;
}

const count = z.coerce.number().int().min(0).max(100_000).catch(0);
const paramsSchema = z.object({
  called: count,
  skipped: count,
  saved: z.uuid().nullable().catch(null),
});

export function parseQueueParams(params: QueueParams): QueueState {
  return paramsSchema.parse(params);
}

/** The page to open next. `null` means there is nobody left. */
export function queueHref(leadId: string | null, state: QueueState): string {
  const query = `called=${state.called}&skipped=${state.skipped}`;
  if (leadId === null) return `/leads/queue-done?${query}`;
  return `/leads/${leadId}?${query}${state.saved === null ? '' : `&saved=${state.saved}`}`;
}

/** "Lead 3 of 10": what is done, this lead, and those still after it. */
export function queuePosition(
  state: Pick<QueueState, 'called' | 'skipped'>,
  remainingAfter: number,
): { position: number; total: number; done: number } {
  const done = state.called + state.skipped;
  return { done, position: done + 1, total: done + 1 + remainingAfter };
}
