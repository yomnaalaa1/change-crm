import { Tag } from '@/components/ui/tag';
import { daysLeftInfo } from '@/lib/days-left';

export function DaysLeftBadge({ days }: { days: number }) {
  const { tone, label } = daysLeftInfo(days);
  return <Tag tone={tone}>{label}</Tag>;
}
