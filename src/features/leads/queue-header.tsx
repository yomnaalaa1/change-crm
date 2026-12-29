import Link from 'next/link';

/** "Back to Leads", where Yomna is in the queue, and a progress bar. */
export function QueueHeader({
  position,
  total,
  done,
}: {
  position: number;
  total: number;
  done: number;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/leads"
          className="inline-flex min-h-11 items-center text-sm font-bold text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <span aria-hidden>←&nbsp;</span>
          Back to Leads
        </Link>
        <p className="text-sm font-bold text-ink-muted tabular-nums">
          Lead {position} of {total}
        </p>
      </div>
      <div aria-hidden className="h-1.5 rounded-full bg-track">
        <div
          className="h-1.5 rounded-full bg-brand"
          style={{ width: `${Math.round((done / total) * 100)}%` }}
        />
      </div>
    </div>
  );
}

/** Confirms the call just saved, with a way back to fix a mistake. */
export function SavedNotice({
  name,
  status,
  href,
}: {
  name: string;
  status: string;
  href: string;
}) {
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 rounded-button bg-success-soft px-3.5 py-1 text-sm font-bold text-success"
    >
      <p>
        Saved {name}: {status}
      </p>
      <Link href={href} replace className="inline-flex min-h-11 shrink-0 items-center underline">
        Open it again
      </Link>
    </div>
  );
}
