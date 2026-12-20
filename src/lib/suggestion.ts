/**
 * Package suggestion (docs/DOMAIN.md, "Package suggestion").
 * After a good call the CRM suggests ONE package and price. Yomna accepts or changes it.
 *
 * 1. Renewal: the same package as now.
 * 2. Returning member: their last package.
 * 3. New lead: the package most bought in the same program (Change) or academy (X Fit).
 * 4. Couples / Group of 3: price per person x number of people.
 *
 * Packages that are no longer sold are never suggested.
 */

export interface PackageInfo {
  id: string;
  name: string;
  /** Whole EGP. For Couples and Group of 3 this is the price per person. */
  priceEgp: number;
  peopleCount: number;
  perPerson: boolean;
  sold: boolean;
}

export interface Popularity {
  packageName: string;
  purchases: number;
}

export interface SuggestionInput {
  packages: readonly PackageInfo[];
  /** The member's package that is still running. Gives a "renewal" suggestion. */
  currentPackageName?: string | null;
  /** The member's last package, now ended. Gives a "returning member" suggestion. */
  lastPackageName?: string | null;
  /** How often each package was bought in the same program (Change) or academy (X Fit). */
  popularity: readonly Popularity[];
  /** For the reason text, for example "Ladies" or "X Fit". */
  popularityLabel: string;
}

export interface Suggestion {
  package: PackageInfo;
  /** What is expected to be paid. */
  totalEgp: number;
  reason: string;
}

/** Price for everyone in the package: Couples and Group of 3 are priced per person. */
export function packageTotal(
  pkg: Pick<PackageInfo, 'priceEgp' | 'peopleCount' | 'perPerson'>,
): number {
  return pkg.perPerson ? pkg.priceEgp * pkg.peopleCount : pkg.priceEgp;
}

function findSold(packages: readonly PackageInfo[], name: string | null | undefined) {
  if (name === null || name === undefined) return undefined;
  const wanted = name.trim().toLowerCase();
  return packages.find((pkg) => pkg.sold && pkg.name.toLowerCase() === wanted);
}

function build(pkg: PackageInfo, reason: string): Suggestion {
  return { package: pkg, totalEgp: packageTotal(pkg), reason };
}

export function suggestPackage(input: SuggestionInput): Suggestion | null {
  const current = findSold(input.packages, input.currentPackageName);
  if (current !== undefined) {
    return build(current, 'Renewal: same package as now');
  }

  const last = findSold(input.packages, input.lastPackageName);
  if (last !== undefined) {
    return build(last, 'Returning member: last package');
  }

  const ranked = [...input.popularity]
    .filter((item) => item.purchases > 0)
    .sort((a, b) => b.purchases - a.purchases || a.packageName.localeCompare(b.packageName));
  for (const item of ranked) {
    const pkg = findSold(input.packages, item.packageName);
    if (pkg !== undefined) {
      return build(pkg, `Most bought in ${input.popularityLabel}`);
    }
  }

  return null;
}
