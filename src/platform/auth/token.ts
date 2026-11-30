// Verifying a Firebase ID token without the Firebase Admin SDK (ADR-06). The token is a JWT signed
// with RS256 by one of Google's rotating keys; Google publishes them as a JSON Web Key Set. The
// rules are Firebase's own ("Verify ID tokens using a third-party JWT library"):
//   - header: alg RS256, a `kid` that names one of the published keys;
//   - `iss` = https://securetoken.google.com/<project id>, `aud` = <project id>;
//   - `exp` in the future, `iat` and `auth_time` not in the future;
//   - `sub` (the user id) a non-empty string of at most 128 characters.
// Not checked: whether the token was revoked or the account disabled. That needs the Admin SDK and
// a network call per request; tokens live one hour.

import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { Unauthenticated } from '@/platform/errors/app-errors';

/** Google's public keys for Firebase ID tokens. */
export const FIREBASE_JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

/** Seconds of clock difference tolerated between Google's servers and ours. */
const CLOCK_TOLERANCE_S = 30;

export interface VerifiedToken {
  userId: string;
  /** Present when the account has one; not used for permissions. */
  email: string | null;
}

export type TokenVerifier = (token: string) => Promise<VerifiedToken>;

export interface TokenVerifierOptions {
  projectId: string;
  /** The key set. Default: Google's, fetched on first use and cached (jose re-fetches on an unknown `kid`). */
  keys?: JWTVerifyGetKey;
  /** For tests: the time to verify at. */
  now?: () => Date;
}

const toSeconds = (date: Date) => Math.floor(date.getTime() / 1000);

export function createTokenVerifier(options: TokenVerifierOptions): TokenVerifier {
  const { projectId } = options;
  if (!/^[a-z0-9-]{4,40}$/.test(projectId)) throw new Error('token verifier: the Firebase project id is malformed');
  const keys = options.keys ?? createRemoteJWKSet(new URL(FIREBASE_JWKS_URL));
  const now = options.now ?? (() => new Date());

  return async (token) => {
    let payload;
    const at = now();
    try {
      ({ payload } = await jwtVerify(token, keys, {
        algorithms: ['RS256'],
        issuer: `https://securetoken.google.com/${projectId}`,
        audience: projectId,
        clockTolerance: CLOCK_TOLERANCE_S,
        currentDate: at,
        requiredClaims: ['exp', 'iat', 'sub', 'auth_time'],
      }));
    } catch (error) {
      if (error instanceof errors.JWTExpired) throw new Unauthenticated('expired');
      if (error instanceof errors.JOSEError) throw new Unauthenticated('invalid');
      throw error;
    }
    const latest = toSeconds(at) + CLOCK_TOLERANCE_S;
    const { sub, iat, auth_time: authTime, email } = payload;
    if (typeof sub !== 'string' || sub.length === 0 || sub.length > 128) throw new Unauthenticated('invalid');
    if (typeof iat !== 'number' || iat > latest) throw new Unauthenticated('invalid');
    if (typeof authTime !== 'number' || authTime > latest) throw new Unauthenticated('invalid');
    return { userId: sub, email: typeof email === 'string' ? email : null };
  };
}

/** The Firebase project whose tokens this deployment accepts. */
export function firebaseProjectId(env: Record<string, string | undefined> = process.env): string | null {
  const value = (env.FIREBASE_PROJECT_ID ?? env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '').trim();
  return value || null;
}

let defaultVerifier: TokenVerifier | undefined;

/** The verifier for this deployment's project, made on first use (a build verifies nothing). */
export function getTokenVerifier(): TokenVerifier {
  if (defaultVerifier) return defaultVerifier;
  const projectId = firebaseProjectId();
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID (or NEXT_PUBLIC_FIREBASE_PROJECT_ID) is not set');
  defaultVerifier = createTokenVerifier({ projectId });
  return defaultVerifier;
}
