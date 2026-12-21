'use client';

import { useRouter } from 'next/navigation';

import { useAcademy } from '@/components/academy-provider';
import { AcademySwitch } from '@/components/academy-switch';

/** Phone academy switch on a server page: saves the choice and reloads the data for that academy. */
export function AcademySwitchLive() {
  const { academy, setAcademy } = useAcademy();
  const router = useRouter();

  return (
    <AcademySwitch
      value={academy}
      onChange={(next) => {
        setAcademy(next);
        router.refresh();
      }}
    />
  );
}
