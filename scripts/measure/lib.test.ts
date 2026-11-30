import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  cacheStatus, cacheVerdict, extraHeaders, invalidate, opsSecret, parseOptions, percentile, sharedCacheable, summarize,
} from './lib';

describe('parseOptions', () => {
  it('collects repeated options and bare flags', () => {
    expect(parseOptions(['--path', '/a', '--path', '/b', '--rsc', '--n', '5'])).toEqual({ path: ['/a', '/b'], rsc: ['true'], n: ['5'] });
  });
  it('refuses a stray argument', () => {
    expect(() => parseOptions(['/a'])).toThrow(/unexpected/);
  });
});

describe('percentile and summarize', () => {
  it('takes the nearest rank', () => {
    const values = [5, 1, 4, 2, 3];
    expect(percentile(values, 50)).toBe(3);
    expect(percentile(values, 95)).toBe(5);
    expect(summarize(values)).toEqual({ n: 5, min: 1, p50: 3, p95: 5, max: 5 });
  });
});

describe('cache headers', () => {
  it("prefers the CDN's header over Next's", () => {
    expect(cacheStatus({ headers: { 'x-vercel-cache': 'HIT', 'x-nextjs-cache': 'MISS' } })).toBe('cdn:HIT');
    expect(cacheStatus({ headers: { 'x-nextjs-cache': 'HIT' } })).toBe('next:HIT');
    expect(cacheStatus({ headers: {} })).toBe('-');
  });

  it('tells a cacheable Cache-Control from a private one', () => {
    expect(sharedCacheable('s-maxage=31536000, stale-while-revalidate')).toBe(true);
    expect(sharedCacheable('public, max-age=0, must-revalidate')).toBe(false);
    expect(sharedCacheable('private, no-cache, no-store, max-age=0, must-revalidate')).toBe(false);
    expect(sharedCacheable(undefined)).toBe(false);
  });

  it('says whether the second request came from the CDN', () => {
    expect(cacheVerdict({ headers: { 'x-vercel-cache': 'HIT' } })).toMatch(/^served by the CDN/);
    expect(cacheVerdict({ headers: { 'x-vercel-cache': 'MISS' } })).toMatch(/^not from the CDN/);
    expect(cacheVerdict({ headers: { 'x-nextjs-cache': 'HIT' } })).toMatch(/Next's own cache says HIT/);
  });
});

describe('extraHeaders', () => {
  it('sends the protection bypass and any header given', () => {
    expect(extraHeaders(parseOptions(['--bypass', 'abc', '--header', 'x-a: 1']))).toEqual({ 'x-vercel-protection-bypass': 'abc', 'x-a': '1' });
    expect(() => extraHeaders(parseOptions(['--header', 'nocolon']))).toThrow(/name: value/);
  });
});

describe('the ops endpoints', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('takes the secret from --secret, else PLATFORM_OPS_SECRET', () => {
    vi.stubEnv('PLATFORM_OPS_SECRET', 'from-env');
    expect(opsSecret({ secret: ['given'] })).toBe('given');
    expect(opsSecret({})).toBe('from-env');
    vi.stubEnv('PLATFORM_OPS_SECRET', '');
    expect(opsSecret({ secret: ['true'] })).toBeUndefined();
  });

  it('invalidates with a JSON POST to the ops endpoint, with the bearer secret', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await invalidate('http://localhost:3101', 'pdl-s2', 's3cret', 'teams');
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3101/api/platform/ops/invalidate', {
      method: 'POST',
      headers: { Authorization: 'Bearer s3cret', 'Content-Type': 'application/json' },
      body: '{"slug":"pdl-s2","change":"teams"}',
    });
  });

  it('fails loudly when the endpoint refuses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"error":{"code":"not_found"}}', { status: 404 })));
    await expect(invalidate('http://localhost:3101', 'pdl-s2', 's')).rejects.toThrow(/invalidation failed: 404/);
  });
});
