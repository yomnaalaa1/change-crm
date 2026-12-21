import { ErrorState } from '@/components/ui/error-state';
import { listPackages, toPackageInfo } from '@/features/leads/queries';
import type { PackageRow } from '@/features/leads/schema';
import { createMemberAction } from '@/features/members/actions';
import { AddMemberForm } from '@/features/members/add-member-form';
import { suggestMemberId } from '@/features/members/queries';
import { getAcademy } from '@/lib/academy-server';
import { packageTotal } from '@/lib/suggestion';

/** The Add member form with its data. Used by the page and by the dialog over other pages. */
export async function AddMemberContent() {
  const academy = await getAcademy();

  let suggestedId: string | null = null;
  let packages: PackageRow[] = [];
  try {
    [suggestedId, packages] = await Promise.all([suggestMemberId(academy), listPackages(academy)]);
  } catch {
    suggestedId = null;
  }

  if (suggestedId === null) {
    return <ErrorState message="Could not load this page. Check your internet and refresh." />;
  }
  return (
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
  );
}
