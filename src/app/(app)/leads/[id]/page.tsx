import { MessageCircle, Phone } from 'lucide-react';
import { notFound } from 'next/navigation';
import { z } from 'zod';

import { buttonClassName } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Tag } from '@/components/ui/tag';
import { Timeline } from '@/components/ui/timeline';
import { confirmPackageAction, logCallAction, renameLeadAction } from '@/features/leads/actions';
import { LeadActionsPanel, type SuggestionView } from '@/features/leads/lead-actions-panel';
import { LeadName } from '@/features/leads/lead-name';
import {
  findInQueue,
  getLead,
  listPackages,
  listTimeline,
  suggestForLead,
  toPackageInfo,
  type QueueStep,
} from '@/features/leads/queries';
import {
  parseQueueParams,
  queueHref,
  queuePosition,
  type QueueParams,
} from '@/features/leads/queue';
import { QueueHeader, SavedNotice } from '@/features/leads/queue-header';
import type { LeadOverview, PackageRow, TimelineRow } from '@/features/leads/schema';
import { getAcademy } from '@/lib/academy-server';
import { cairoDateString, formatDateLong, todayInCairo } from '@/lib/dates';
import { statusTone } from '@/lib/lead-statuses';
import { packageTotal } from '@/lib/suggestion';

interface LeadPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<QueueParams>;
}

interface LoadedLead {
  lead: LeadOverview;
  sold: PackageRow[];
  timeline: TimelineRow[];
  suggestion: SuggestionView | null;
  queue: QueueStep;
  saved: LeadOverview | null;
}

export default async function LeadPage({ params, searchParams }: LeadPageProps) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const academy = await getAcademy();
  const state = parseQueueParams(await searchParams);

  let loaded: LoadedLead | null = null;
  let failed = false;
  try {
    const lead = await getLead(academy, id);
    if (lead !== null) {
      const [packages, timeline, queue, saved] = await Promise.all([
        listPackages(academy),
        listTimeline(id),
        findInQueue(academy, todayInCairo(), { id, createdAt: lead.created_at }),
        state.saved === null ? null : getLead(academy, state.saved),
      ]);
      const found = await suggestForLead(academy, lead, packages);
      loaded = {
        lead,
        sold: packages.filter((item) => item.sold),
        timeline,
        queue,
        saved,
        suggestion:
          found === null
            ? null
            : {
                packageId: found.package.id,
                packageName: found.package.name,
                totalEgp: found.totalEgp,
                reason: found.reason,
              },
      };
    }
  } catch {
    failed = true;
  }

  if (failed) {
    return (
      <ErrorState message="Could not load this lead. Check your internet and refresh the page." />
    );
  }
  if (loaded === null) notFound();

  const { lead, sold, timeline, suggestion, queue, saved } = loaded;
  const nextId = queue.next?.id ?? null;
  const { position, total, done } = queuePosition(state, queue.waiting);
  const afterSaveHref = queueHref(nextId, { ...state, called: state.called + 1, saved: lead.id });
  const skipHref = queueHref(nextId, { ...state, skipped: state.skipped + 1, saved: null });
  const validPhone = lead.phone_valid && lead.phone !== null ? lead.phone : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <QueueHeader position={position} total={total} done={done} />

      {saved !== null && (
        <SavedNotice
          name={saved.name}
          status={saved.status}
          href={queueHref(saved.id, {
            called: Math.max(0, state.called - 1),
            skipped: state.skipped,
            saved: null,
          })}
        />
      )}

      <header className="space-y-2">
        <LeadName
          key={lead.id}
          leadId={lead.id}
          name={lead.name}
          phone={lead.phone}
          renameLead={renameLeadAction}
        />
        <div className="flex flex-wrap gap-1.5">
          <Tag tone={statusTone(lead.status)}>{lead.status}</Tag>
          <Tag>{lead.source}</Tag>
          {lead.program !== null && <Tag>{lead.program}</Tag>}
        </div>
        <p className="text-sm font-medium text-ink-muted tabular-nums">
          {validPhone ?? 'No valid phone yet'}
        </p>
        {lead.next_follow_up !== null && (
          <p className="text-sm font-semibold text-ink">
            Next call: {formatDateLong(lead.next_follow_up)}
          </p>
        )}
        {validPhone !== null && (
          <div className="flex gap-2">
            <a href={`tel:+${validPhone}`} className={buttonClassName('secondary', 'flex-1')}>
              <Phone aria-hidden size={18} /> Call
            </a>
            <a
              href={`https://wa.me/${validPhone}`}
              target="_blank"
              rel="noreferrer"
              className={buttonClassName('whatsapp', 'flex-1')}
            >
              <MessageCircle aria-hidden size={18} /> WhatsApp
            </a>
          </div>
        )}
        {lead.notes !== null && lead.notes !== '' && (
          <p className="text-sm font-medium text-ink-muted">{lead.notes}</p>
        )}
      </header>

      <LeadActionsPanel
        key={lead.id}
        afterSaveHref={afterSaveHref}
        skipHref={skipHref}
        nextName={queue.next?.name ?? null}
        leadId={lead.id}
        suggestion={suggestion}
        packages={sold.map((item) => ({
          id: item.id,
          name: item.name,
          totalEgp: packageTotal(toPackageInfo(item)),
        }))}
        confirmedName={lead.package_name}
        logCall={logCallAction}
        confirmPackage={confirmPackageAction}
      />

      <Card>
        <h2 className="mb-3 text-base font-extrabold text-ink">History</h2>
        {timeline.length === 0 ? (
          <p className="text-sm font-medium text-ink-muted">Nothing yet.</p>
        ) : (
          <Timeline
            items={timeline.map((row) => ({
              title: row.title,
              ...(row.note !== null && row.note !== '' ? { note: row.note } : {}),
              date: formatDateLong(cairoDateString(new Date(row.occurred_at))),
            }))}
          />
        )}
      </Card>
    </div>
  );
}
