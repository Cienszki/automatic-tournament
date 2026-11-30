// The platform's machine credential: `PLATFORM_OPS_SECRET`, sent as `Authorization: Bearer
// <secret>` by the measuring scripts (scripts/measure) and operators' tools. It gives the `ops`
// system actor, which the permission table lets invalidate caches and read the database probe,
// nothing else. Safe on a public deployment:
//   - without the variable (or with one shorter than MIN_LENGTH) the endpoints do not exist: 404,
//     before anything is read;
//   - the comparison takes the same time whatever the guess (both sides hashed, then compared with
//     timingSafeEqual, so not even the length leaks);
//   - every use goes through defineCommand or defineQueryRoute, so invalidations are audited.

import { createHash, timingSafeEqual } from 'crypto';
import { NotFound, Unauthenticated } from '@/platform/errors/app-errors';
import type { Actor } from './actor';
import { bearerToken } from './get-actor';

export const OPS_SECRET_ENV = 'PLATFORM_OPS_SECRET';
/** A shorter secret could be guessed; the endpoints stay off and say nothing. */
export const MIN_LENGTH = 32;

const digest = (value: string) => createHash('sha256').update(value, 'utf8').digest();

/** Whether `given` equals `expected`, in time that does not depend on either. */
export function secretsMatch(given: string, expected: string): boolean {
  return timingSafeEqual(digest(given), digest(expected));
}

/** The configured secret, or null when the ops endpoints are off. */
export function opsSecret(env: Record<string, string | undefined> = process.env): string | null {
  const value = env[OPS_SECRET_ENV]?.trim() ?? '';
  return value.length >= MIN_LENGTH ? value : null;
}

/** An `authenticate` step for defineCommand and defineQueryRoute: the ops actor, or an error. */
export function opsActor(env: Record<string, string | undefined> = process.env) {
  return async (request: Request): Promise<Actor> => {
    const secret = opsSecret(env);
    if (!secret) throw new NotFound('endpoint');
    const given = bearerToken(request);
    if (given === null) throw new Unauthenticated('missing');
    if (!secretsMatch(given, secret)) throw new Unauthenticated('invalid');
    return { kind: 'system', name: 'ops' };
  };
}
