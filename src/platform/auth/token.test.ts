// @vitest-environment node
// Firebase ID token verification with a key pair made here: the verifier is given the public half
// as its key set, so nothing reaches Google (or any network).
import { beforeAll, describe, expect, it } from 'vitest';
import { createLocalJWKSet, errors, exportJWK, generateKeyPair, SignJWT, type JWK, type KeyLike } from 'jose';
import { AppError } from '@/platform/errors/app-errors';
import { createTokenVerifier, firebaseProjectId } from './token';
import { getActor } from './get-actor';

const PROJECT = 'demo-project';
const NOW = new Date('2026-11-30T12:00:00.000Z');
const nowS = Math.floor(NOW.getTime() / 1000);

let privateKey: KeyLike;
let otherKey: KeyLike;
let jwk: JWK;

beforeAll(async () => {
  const pair = await generateKeyPair('RS256');
  privateKey = pair.privateKey;
  jwk = { ...(await exportJWK(pair.publicKey)), kid: 'key-1', alg: 'RS256', use: 'sig' };
  otherKey = (await generateKeyPair('RS256')).privateKey;
});

interface TokenOptions {
  claims?: Record<string, unknown>;
  key?: KeyLike;
  kid?: string;
  alg?: string;
}

function sign({ claims = {}, key = privateKey, kid = 'key-1', alg = 'RS256' }: TokenOptions = {}) {
  // Every claim is in the payload, so a test can override or drop any of them.
  const payload = {
    iss: `https://securetoken.google.com/${PROJECT}`, aud: PROJECT, sub: 'firebase-uid-1',
    iat: nowS - 60, exp: nowS + 3000, auth_time: nowS - 600, email: 'gracz@example.com', ...claims,
  };
  return new SignJWT(payload).setProtectedHeader({ alg, kid }).sign(key);
}

const verifier = () => createTokenVerifier({ projectId: PROJECT, keys: createLocalJWKSet({ keys: [jwk] }), now: () => NOW });

async function reason(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AppError) return `${error.code}:${String(error.params.reason)}`;
    throw error;
  }
  return 'accepted';
}

describe('Firebase ID token verification', () => {
  it('accepts a token signed by a published key for this project and returns the user id', async () => {
    await expect(verifier()(await sign())).resolves.toEqual({ userId: 'firebase-uid-1', email: 'gracz@example.com' });
  });

  it('refuses a token signed by another key', async () => {
    expect(await reason(verifier()(await sign({ key: otherKey })))).toBe('unauthenticated:invalid');
  });

  it('refuses a key id that is not published', async () => {
    expect(await reason(verifier()(await sign({ kid: 'key-2' })))).toBe('unauthenticated:invalid');
  });

  it('refuses another project, as issuer or as audience', async () => {
    expect(await reason(verifier()(await sign({ claims: { iss: 'https://securetoken.google.com/other' } })))).toBe('unauthenticated:invalid');
    expect(await reason(verifier()(await sign({ claims: { aud: 'other' } })))).toBe('unauthenticated:invalid');
  });

  it('says an expired token is expired', async () => {
    expect(await reason(verifier()(await sign({ claims: { exp: nowS - 120 } })))).toBe('unauthenticated:expired');
  });

  it('refuses a token issued, or signed in, in the future', async () => {
    expect(await reason(verifier()(await sign({ claims: { iat: nowS + 600 } })))).toBe('unauthenticated:invalid');
    expect(await reason(verifier()(await sign({ claims: { auth_time: nowS + 600 } })))).toBe('unauthenticated:invalid');
  });

  it('refuses a token without a sign-in time or with an empty or oversized user id', async () => {
    expect(await reason(verifier()(await sign({ claims: { auth_time: undefined } })))).toBe('unauthenticated:invalid');
    expect(await reason(verifier()(await sign({ claims: { sub: '' } })))).toBe('unauthenticated:invalid');
    expect(await reason(verifier()(await sign({ claims: { sub: 'x'.repeat(129) } })))).toBe('unauthenticated:invalid');
  });

  it('refuses an unsigned token and garbage', async () => {
    const [header, payload] = (await sign()).split('.');
    const none = `${Buffer.from(JSON.stringify({ alg: 'none', kid: 'key-1' })).toString('base64url')}.${payload}.`;
    expect(await reason(verifier()(none))).toBe('unauthenticated:invalid');
    expect(await reason(verifier()(`${header}.${payload}.AAAA`))).toBe('unauthenticated:invalid');
    expect(await reason(verifier()('not-a-token'))).toBe('unauthenticated:invalid');
  });

  it('refuses a malformed project id when it is built', () => {
    expect(() => createTokenVerifier({ projectId: 'Bad Project!' })).toThrow(/malformed/);
  });

  it('takes the project from FIREBASE_PROJECT_ID, else the public client variable, also when the first is blank', () => {
    expect(firebaseProjectId({ FIREBASE_PROJECT_ID: 'a-b', NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'c-d' })).toBe('a-b');
    expect(firebaseProjectId({ NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'c-d' })).toBe('c-d');
    expect(firebaseProjectId({ FIREBASE_PROJECT_ID: '', NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'c-d' })).toBe('c-d');
    expect(firebaseProjectId({ FIREBASE_PROJECT_ID: '  ', NEXT_PUBLIC_FIREBASE_PROJECT_ID: '' })).toBeNull();
    expect(firebaseProjectId({})).toBeNull();
  });

  it("answers a failure to fetch Google's keys as unavailable, never as an invalid token", async () => {
    const token = await sign();
    const timeout = createTokenVerifier({ projectId: PROJECT, now: () => NOW, keys: async () => { throw new errors.JWKSTimeout(); } });
    await expect(timeout(token)).rejects.toMatchObject({ code: 'unavailable', params: { service: 'sign_in_keys' } });
    const network = createTokenVerifier({ projectId: PROJECT, now: () => NOW, keys: async () => { throw new TypeError('fetch failed'); } });
    await expect(network(token)).rejects.toMatchObject({ code: 'unavailable' });
    const badAnswer = createTokenVerifier({
      projectId: PROJECT, now: () => NOW, keys: async () => { throw new errors.JOSEError('Expected 200 OK from the JSON Web Key Set HTTP response'); },
    });
    await expect(badAnswer(token)).rejects.toMatchObject({ code: 'unavailable' });
  });
});

describe('getActor', () => {
  const request = (authorization?: string) => new Request('https://x.test/api/v1/a', { headers: authorization ? { authorization } : {} });

  it('is anonymous without an Authorization header, and verifies nothing', async () => {
    const never = () => { throw new Error('must not verify'); };
    await expect(getActor(request(), never)).resolves.toEqual({ kind: 'anonymous' });
  });

  it('is the token\'s user with a valid bearer token', async () => {
    await expect(getActor(request(`Bearer ${await sign()}`), verifier())).resolves.toEqual({ kind: 'user', userId: 'firebase-uid-1' });
  });

  it('refuses a header that is not a bearer token, and a bad token, instead of falling back to anonymous', async () => {
    expect(await reason(getActor(request('Basic abc'), verifier()))).toBe('unauthenticated:invalid');
    expect(await reason(getActor(request('Bearer nope'), verifier()))).toBe('unauthenticated:invalid');
  });
});
