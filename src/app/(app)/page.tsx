import { TodayView, type TodayData } from '@/components/today-view';
import { ErrorState } from '@/components/ui/error-state';
import { listLeads } from '@/features/leads/queries';
import { listMembers } from '@/features/members/queries';
import { getMonthSummary } from '@/features/money/queries';
import { callsDue, newLeadCount, renewalCounts } from '@/features/today/stats';
import { ACADEMY_LABELS } from '@/lib/academy';
import { getAcademy } from '@/lib/academy-server';
import { todayInCairo } from '@/lib/dates';
import { monthOf } from '@/lib/month';

export default async function TodayPage() {
  const academy = await getAcademy();
  const today = todayInCairo();

  let data: TodayData;
  try {
    const [summary, leads, members] = await Promise.all([
      getMonthSummary(academy, monthOf(today), today),
      listLeads(academy),
      listMembers(academy),
    ]);
    const counts = renewalCounts(members, today);
    data = {
      academyLabel: ACADEMY_LABELS[academy],
      target: summary.target,
      achieved: summary.achieved,
      expected: summary.expected,
      callsDue: callsDue(leads, today),
      newLeads: newLeadCount(leads),
      endingThisWeek: counts.endingThisWeek,
      recover: counts.recover,
    };
  } catch {
    return <ErrorState message="Could not load Today. Check your internet and refresh the page." />;
  }
  return <TodayView data={data} />;
}
