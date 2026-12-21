import { BackLink } from '@/components/back-link';
import { ErrorState } from '@/components/ui/error-state';
import { listPackages, toPackageInfo } from '@/features/leads/queries';
import { PackageManager } from '@/features/packages/package-manager';
import type { ManagedPackage } from '@/features/packages/types';
import { getAcademy } from '@/lib/academy-server';
import { packageTotal } from '@/lib/suggestion';

export default async function PackagesPage() {
  const academy = await getAcademy();

  let packages: ManagedPackage[] | null = null;
  try {
    packages = (await listPackages(academy)).map((item) => ({
      id: item.id,
      name: item.name,
      priceEgp: item.price_egp,
      duration: item.duration ?? '',
      peopleCount: item.people_count,
      perPerson: item.per_person,
      sold: item.sold,
      totalEgp: packageTotal(toPackageInfo(item)),
    }));
  } catch {
    packages = null;
  }

  return (
    <div className="space-y-4">
      <BackLink fallbackHref="/money">Back</BackLink>
      <h1 className="text-2xl font-extrabold text-ink">Packages and prices</h1>
      {packages === null ? (
        <ErrorState message="Could not load the packages. Check your internet and refresh the page." />
      ) : (
        <PackageManager key={academy} academy={academy} packages={packages} />
      )}
    </div>
  );
}
