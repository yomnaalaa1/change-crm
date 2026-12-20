import { BackLink } from '@/components/back-link';
import { ErrorState } from '@/components/ui/error-state';
import { listPackages, toPackageInfo } from '@/features/leads/queries';
import type { PackageRow } from '@/features/leads/schema';
import { createMemberAction } from '@/features/members/actions';
import { AddMemberForm } from '@/features/members/add-member-form';
import { suggestMemberId } from '@/features/members/queries';
import { getAcademy } from '@/lib/academy-server';
import { packageTotal } from '@/lib/suggestion';

export default async function AddMemberPage() {
  const academy = await getAcademy();

  let suggestedId: string | null = null;
  let packages: PackageRow[] = [];
  try {
    [suggestedId, packages] = await Promise.all([suggestMemberId(academy), listPackages(academy)]);
  } catch {
    suggestedId = null;
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <BackLink fallbackHref="/members">Back</BackLink>
      <h1 className="text-2xl font-extrabold text-ink">Add member</h1>
      {suggestedId === null ? (
        <ErrorState message="Could not load this page. Check your internet and refresh." />
      ) : (
        <AddMemberForm
          key={academy}
          suggestedId={suggestedId}
          packages={packages
            .filter((item) => item.sold)
            .map((item) => ({
              id: item.id,
              name: item.name,
              totalEgp: packageTotal(toPackageInfo(item)),
            }))}
          action={createMemberAction}
        />
      )}
    </div>
  );
}
