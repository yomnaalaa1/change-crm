/** Lead statuses and what they mean (docs/DOMAIN.md). */

export const LEAD_STATUSES = [
  'New',
  'No answer',
  'Interested',
  'Invited',
  'Trial booked',
  'Came',
  'Thinking',
  'Paid',
  'Not interested',
  'Far',
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

/** What Yomna can pick after a call. "New" is the start, and "Paid" comes from a payment. */
export const CALL_RESULTS = [
  'No answer',
  'Interested',
  'Invited',
  'Trial booked',
  'Came',
  'Thinking',
  'Not interested',
  'Far',
] as const;

export type CallResult = (typeof CALL_RESULTS)[number];

const GOOD_RESULTS: readonly LeadStatus[] = ['Interested', 'Invited', 'Trial booked', 'Came'];
const CLOSED_STATUSES: readonly LeadStatus[] = ['Not interested', 'Far'];

/** A good call triggers a package suggestion. */
export function isGoodResult(status: LeadStatus): boolean {
  return GOOD_RESULTS.includes(status);
}

/** Closed leads never show in the call lists again (but are kept). */
export function isClosedStatus(status: LeadStatus): boolean {
  return CLOSED_STATUSES.includes(status);
}

/** Open leads (good results + Thinking) count as "expected" money. */
export function countsAsExpected(status: LeadStatus): boolean {
  return isGoodResult(status) || status === 'Thinking';
}

/** After this result Yomna must pick a next call date. */
export function needsFollowUp(status: LeadStatus): boolean {
  return !isClosedStatus(status) && status !== 'Paid';
}

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** The colour family of a status chip. The status name is always written too. */
export function statusTone(status: LeadStatus): StatusTone {
  switch (status) {
    case 'New':
      return 'info';
    case 'No answer':
      return 'neutral';
    case 'Thinking':
      return 'warning';
    case 'Not interested':
    case 'Far':
      return 'danger';
    case 'Interested':
    case 'Invited':
    case 'Trial booked':
    case 'Came':
    case 'Paid':
      return 'success';
  }
}

/** The statuses shown as columns on the laptop board. Closed and Paid leads are not on it. */
export const BOARD_STATUSES: readonly LeadStatus[] = [
  'New',
  'No answer',
  'Interested',
  'Invited',
  'Trial booked',
  'Came',
  'Thinking',
];
