import { notFound } from 'next/navigation';
import { z } from 'zod';

import { BackLink } from '@/components/back-link';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { listPackages } from '@/features/leads/queries';
import { updateMemberAction } from '@/features/members/actions';
import { EditMemberForm } from '@/features/members/edit-member-form';
import { getMember } from '@/features/members/queries';
import { getAcademy } from '@/lib/academy-server';

interface EditMemberPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditMemberPage({ params }: EditMemberPageProps) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const academy = await getAcademy();

  let loaded;
  try {
    const found = await getMember(academy, id);
    loaded = found === null ? null : { member: found, packages: await listPackages(academy) };
  } catch {
    return <ErrorState message="Could not load this member. Check your internet and refresh." />;
  }
  if (loaded === null) notFound();
  const { member, packages } = loaded;
  const sold = packages.filter((item) => item.sold);
  const current = packages.find((item) => item.name === member.package_name);

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <BackLink fallbackHref={`/members/${member.id}`}>Back</BackLink>
      <h1 className="text-2xl font-extrabold text-ink">Edit {member.name}</h1>
      <Card>
        <EditMemberForm
          personId={member.id}
          contactId={member.contact_id}
          initialName={member.name}
          initialPhone={member.phone_valid && member.phone !== null ? member.phone : ''}
          initialProgram={member.program}
          initialMembership={
            member.start_date === null || member.end_date === null
              ? null
              : {
                  packageId: current?.id ?? null,
                  packageName: member.package_name ?? '',
                  startDate: member.start_date,
                  endDate: member.end_date,
                }
          }
          packages={sold.map((item) => ({
            id: item.id,
            name: item.name,
            duration: item.duration,
          }))}
          action={updateMemberAction}
        />
      </Card>
    </div>
  );
}
