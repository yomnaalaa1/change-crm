import { notFound } from 'next/navigation';
import { z } from 'zod';

import { BackLink } from '@/components/back-link';
import { ErrorState } from '@/components/ui/error-state';
import { listPackages, toPackageInfo } from '@/features/leads/queries';
import { getMember } from '@/features/members/queries';
import { recordSaleAction } from '@/features/money/actions';
import { RecordSaleForm } from '@/features/money/record-sale-form';
import { getAcademy } from '@/lib/academy-server';
import { daysBetween, todayInCairo } from '@/lib/dates';
import { packageTotal } from '@/lib/suggestion';

interface RenewPageProps {
  params: Promise<{ id: string }>;
}

export default async function RenewPage({ params }: RenewPageProps) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const academy = await getAcademy();
  const today = todayInCairo();

  let loaded;
  try {
    const member = await getMember(academy, id);
    loaded = member === null ? null : { member, packages: await listPackages(academy) };
  } catch {
    return <ErrorState message="Could not load this member. Check your internet and refresh." />;
  }
  if (loaded === null) notFound();
  const { member, packages } = loaded;

  const sold = packages.filter((item) => item.sold);
  const current = sold.find((item) => item.name === member.package_name);
  // An early renewal starts when the old one ends. A late one starts today.
  const defaultStart =
    member.end_date !== null && daysBetween(today, member.end_date) > 0 ? member.end_date : today;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <BackLink fallbackHref={`/members/${member.id}`}>Back</BackLink>
      <h1 className="text-2xl font-extrabold text-ink">Renew {member.name}</h1>
      <RecordSaleForm
        personId={member.id}
        options={sold.map((item) => ({
          id: item.id,
          name: item.name,
          totalEgp: packageTotal(toPackageInfo(item)),
        }))}
        defaultPackageId={current?.id ?? null}
        defaultStart={defaultStart}
        action={recordSaleAction}
      />
    </div>
  );
}
