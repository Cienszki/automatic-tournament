// Whom the limit of a route that anybody may call counts: the person, when the request says who it is
// from, else the address. A token that does not verify counts as none: such a route asks nobody to sign in.

import { getActor } from '@/platform/auth';
import type { RateLimitSubject } from './rate-limit';

export async function callerOf(request: Request, verify?: Parameters<typeof getActor>[1]): Promise<RateLimitSubject> {
  const actor = await getActor(request, verify).catch(() => null);
  return actor?.kind === 'user' ? { user: actor.userId } : {};
}
