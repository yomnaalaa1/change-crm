import { CreditCard, DoorOpen, Dumbbell, User, Users, type LucideIcon } from 'lucide-react';

import type { PackageGroupKey } from '@/features/packages/display';

interface GroupStyle {
  icon: LucideIcon;
  /** Background and ink classes for the tilted icon tile, from the academy's group tokens. */
  tile: string;
}

export const GROUP_STYLE: Record<PackageGroupKey, GroupStyle> = {
  memberships: {
    icon: CreditCard,
    tile: 'bg-group-memberships text-group-memberships-ink',
  },
  shared: {
    icon: Users,
    tile: 'bg-group-shared text-group-shared-ink',
  },
  private: {
    icon: User,
    tile: 'bg-group-private text-group-private-ink',
  },
  sessions: {
    icon: Dumbbell,
    tile: 'bg-group-sessions text-group-sessions-ink',
  },
  'open-gym': {
    icon: DoorOpen,
    tile: 'bg-group-open-gym text-group-open-gym-ink',
  },
};
