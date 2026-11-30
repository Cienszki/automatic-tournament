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
import { Unauthenticated, Unavailable } from '@/platform/errors/app-errors';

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

/** Errors of a key set that say something about the token, not about reaching Google's keys. */
const TOKEN_ERRORS = [errors.JWKSNoMatchingKey, errors.JWKSMultipleMatchingKeys, errors.JOSENotSupported, errors.JOSEAlgNotAllowed];

/**
 * The key set, with a failure to fetch Google's keys (timeout, network, a bad answer) turned into
 * `Unavailable`. Answering it as an invalid token would tell clients to sign the user out during an
 * outage of Google's key endpoint.
 */
function guarded(keys: JWTVerifyGetKey): JWTVerifyGetKey {
  return async (header, token) => {
    try {
      return await keys(header, token);
    } catch (error) {
      if (TOKEN_ERRORS.some((kind) => error instanceof kind)) throw error;
      throw new Unavailable('sign_in_keys');
    }
  };
}

export function createTokenVerifier(options: TokenVerifierOptions): TokenVerifier {
  const { projectId } = options;
  if (!/^[a-z0-9-]{4,40}$/.test(projectId)) throw new Error('token verifier: the Firebase project id is malformed');
  const keys = guarded(options.keys ?? createRemoteJWKSet(new URL(FIREBASE_JWKS_URL), { timeoutDuration: 5000 }));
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
      if (error instanceof Unavailable) throw error;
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
  // `||`, not `??`: a variable set but blank (as .env files leave them) falls back to the next.
  return env.FIREBASE_PROJECT_ID?.trim() || env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || null;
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
