import Link from 'next/link';

import { buttonClassName } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { parseQueueParams, type QueueParams } from '@/features/leads/queue';

export default async function QueueDonePage({
  searchParams,
}: {
  searchParams: Promise<QueueParams>;
}) {
  const { called, skipped } = parseQueueParams(await searchParams);

  return (
    <div className="mx-auto max-w-2xl">
      <Card className="flex flex-col items-center gap-3 py-10 text-center">
        <h1 className="text-2xl font-extrabold text-ink">Queue finished</h1>
        <p className="text-sm font-medium text-ink-muted">No more leads to call right now.</p>
        <p className="text-base font-extrabold text-ink">
          {called} called, {skipped} skipped
        </p>
        <Link href="/leads" className={buttonClassName('primary')}>
          Back to Leads
        </Link>
      </Card>
    </div>
  );
}
