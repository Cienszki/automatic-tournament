// `getActor(request)`: the actor of a request, from the Firebase ID token in its `Authorization:
// Bearer <token>` header (ADR-06). No header: anonymous. A header whose token does not verify:
// `Unauthenticated`, never a silent fall back to anonymous, so a client with an expired token learns
// it must refresh. Cookies are not read: a page that read one could not be cached.

import { Unauthenticated } from '@/platform/errors/app-errors';
import { ANONYMOUS, type Actor } from './actor';
import { getTokenVerifier, type TokenVerifier } from './token';

/** The bearer credential of a request, or null when it has none. */
export function bearerToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header) return null;
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header);
  if (!match) throw new Unauthenticated('invalid');
  return match[1];
}

/** `verify` defaults to this deployment's verifier, made only when a token arrives. */
export async function getActor(request: Request, verify?: TokenVerifier): Promise<Actor> {
  const token = bearerToken(request);
  if (token === null) return ANONYMOUS;
  const { userId } = await (verify ?? getTokenVerifier())(token);
  return { kind: 'user', userId };
}
