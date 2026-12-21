import { AcademySwitchLive } from '@/components/academy-switch-live';
import { TodayView, type TodayData } from '@/components/today-view';
import { ErrorState } from '@/components/ui/error-state';
import { listLeads, listPackages, toPackageInfo } from '@/features/leads/queries';
import { listMembers } from '@/features/members/queries';
import { getMonthSummary } from '@/features/money/queries';
import { endingRows, newLeadRows, recoverRows } from '@/features/today/preview';
import { callsDue, newLeadCount, renewalCounts } from '@/features/today/stats';
import { ACADEMY_LABELS } from '@/lib/academy';
import { getAcademy } from '@/lib/academy-server';
import { cairoHour, formatDateHeading, formatMonthName, todayInCairo } from '@/lib/dates';
import { monthOf } from '@/lib/month';
import { packageTotal } from '@/lib/suggestion';

function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning, Yomna';
  if (hour < 17) return 'Good afternoon, Yomna';
  return 'Good evening, Yomna';
}

export default async function TodayPage() {
  const academy = await getAcademy();
  const today = todayInCairo();

  let data: TodayData;
  try {
    const [summary, leads, members, packages] = await Promise.all([
      getMonthSummary(academy, monthOf(today), today),
      listLeads(academy),
      listMembers(academy),
      listPackages(academy),
    ]);
    const counts = renewalCounts(members, today);
    const priceByName = new Map(
      packages.map((item) => [item.name, packageTotal(toPackageInfo(item))]),
    );
    const calls = callsDue(leads, today);
    const academyLabel = ACADEMY_LABELS[academy];
    data = {
      academyLabel,
      target: summary.target,
      achieved: summary.achieved,
      expected: summary.expected,
      callsDue: calls,
      newLeads: newLeadCount(leads),
      endingThisWeek: counts.endingThisWeek,
      recover: counts.recover,
      today,
      dateLabel: formatDateHeading(today),
      monthLabel: `${formatMonthName(today)} · ${academyLabel}`,
      greeting: greetingFor(cairoHour()),
      newLeadItems: newLeadRows(leads),
      endingItems: endingRows(members, today, priceByName),
      recoverItems: recoverRows(members, today, priceByName),
    };
  } catch {
    return <ErrorState message="Could not load Today. Check your internet and refresh the page." />;
  }
  return <TodayView data={data} phoneSwitch={<AcademySwitchLive />} />;
}
