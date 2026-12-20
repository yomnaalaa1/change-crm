import { cookies } from 'next/headers';

import { ACADEMY_COOKIE, parseAcademy } from '@/lib/academy';
import type { Academy } from '@/lib/ids';

/** The academy Yomna chose in the switch. Read on the server from the cookie. */
export async function getAcademy(): Promise<Academy> {
  const store = await cookies();
  return parseAcademy(store.get(ACADEMY_COOKIE)?.value);
}
