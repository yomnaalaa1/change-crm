import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';

import { BackLink } from '@/components/back-link';
import { Button, buttonClassName } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DaysLeftBadge } from '@/components/ui/days-left-badge';
import { ErrorState } from '@/components/ui/error-state';
import { IdBadge } from '@/components/ui/id-badge';
import { Tag } from '@/components/ui/tag';
import { Timeline } from '@/components/ui/timeline';
import { assignMemberIdAction, fixPhoneAction } from '@/features/members/actions';
import { ArchiveDialog } from '@/features/members/archive-dialog';
import { AssignIdCard } from '@/features/members/assign-id-card';
import { FixPhoneForm } from '@/features/members/fix-phone-form';
import { getMember, listMemberTimeline, suggestMemberId } from '@/features/members/queries';
import { getAcademy } from '@/lib/academy-server';
import { cairoDateString, daysBetween, formatDateLong, todayInCairo } from '@/lib/dates';

interface MemberPageProps {
  params: Promise<{ id: string }>;
}

export default async function MemberPage({ params }: MemberPageProps) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const academy = await getAcademy();

  let loaded;
  try {
    const member = await getMember(academy, id);
    loaded =
      member === null
        ? null
        : {
            member,
            timeline: await listMemberTimeline(id),
            suggestedId:
              member.member_id === null && member.source === 'crm'
                ? await suggestMemberId(academy)
                : null,
          };
  } catch {
    return <ErrorState message="Could not load this member. Check your internet and refresh." />;
  }
  if (loaded === null) notFound();
  const { member, timeline, suggestedId } = loaded;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink fallbackHref="/members">Back</BackLink>
      <header className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-extrabold text-ink">{member.name}</h1>
          <div className="flex gap-2">
            <Link href={`/members/${member.id}/edit`} className={buttonClassName('ghost')}>
              Edit
            </Link>
            <ArchiveDialog
              items={[{ id: member.id, label: member.name }]}
              mode={member.deleted_at ? 'restore' : 'archive'}
              trigger={
                <Button variant={member.deleted_at ? 'primary' : 'danger'}>
                  {member.deleted_at ? 'Restore' : 'Delete'}
                </Button>
              }
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {member.member_id !== null && <IdBadge id={member.member_id} />}
          {member.program !== null && <Tag>{member.program}</Tag>}
        </div>
        <p className="text-sm font-medium text-ink-muted tabular-nums">
          {member.phone_valid && member.phone !== null ? member.phone : 'Phone needs checking'}
        </p>
      </header>

      {suggestedId !== null && member.source === 'crm' && (
        <Card>
          <AssignIdCard
            personId={member.id}
            suggestedId={suggestedId}
            action={assignMemberIdAction}
          />
        </Card>
      )}

      {!member.phone_valid && (
        <Card>
          <FixPhoneForm
            contactId={member.contact_id}
            note={member.phone_note ?? null}
            action={fixPhoneAction}
          />
        </Card>
      )}

      <Card>
        <h2 className="mb-2 text-base font-extrabold text-ink">Membership</h2>
        {member.end_date === null ? (
          <p className="text-sm font-medium text-ink-muted">No membership yet.</p>
        ) : (
          <div className="space-y-1">
            <p className="text-sm font-bold text-ink">{member.package_name}</p>
            <p className="text-sm font-medium text-ink-muted">
              {member.start_date !== null && `${formatDateLong(member.start_date)} → `}
              {formatDateLong(member.end_date)}
            </p>
            <DaysLeftBadge days={daysBetween(todayInCairo(), member.end_date)} />
          </div>
        )}
      </Card>

      <Link href={`/members/${member.id}/renew`} className={buttonClassName('primary', 'w-full')}>
        {member.end_date === null ? 'Add a package' : 'Renew'}
      </Link>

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
