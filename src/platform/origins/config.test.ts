// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { hasRemoteMatch } from 'next/dist/shared/lib/match-remote-pattern';
import {
  isUploadAddress, resolveAllowedOrigins, resolveAssetOrigin, resolveServerActionHosts, resolveSiteUrl, resolveStorageHosts, resolveUploadBuckets,
  resolveUploadPatterns, toOrigin,
} from './config.mjs';

describe('toOrigin', () => {
  it('keeps scheme, host and port and drops the rest', () => {
    expect(toOrigin('https://example.org/a/b?c=1')).toBe('https://example.org');
    expect(toOrigin(' http://localhost:3100/ ')).toBe('http://localhost:3100');
  });
  it('refuses what is not an http(s) URL', () => {
    expect(toOrigin('')).toBeNull();
    expect(toOrigin(undefined)).toBeNull();
    expect(toOrigin('example.org')).toBeNull();
    expect(toOrigin('ftp://example.org')).toBeNull();
  });
});

describe('resolveSiteUrl', () => {
  it('uses NEXT_PUBLIC_SITE_URL without a trailing slash', () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: 'https://example.org/' })).toBe('https://example.org');
  });
  it('falls back to the Vercel deployment address, then to this machine', () => {
    expect(resolveSiteUrl({ VERCEL_URL: 'app-git-x.vercel.app' })).toBe('https://app-git-x.vercel.app');
    expect(resolveSiteUrl({ PORT: '3100' })).toBe('http://localhost:3100');
    expect(resolveSiteUrl({})).toBe('http://localhost:3000');
  });
});

describe('resolveAllowedOrigins', () => {
  it('always allows the site first, then the extra origins once each', () => {
    const env = { NEXT_PUBLIC_SITE_URL: 'https://example.org', ALLOWED_ORIGINS: 'https://www.example.org, https://example.org, junk,https://app.example.net/x' };
    expect(resolveAllowedOrigins(env)).toEqual(['https://example.org', 'https://www.example.org', 'https://app.example.net']);
    expect(resolveServerActionHosts(env)).toEqual(['example.org', 'www.example.org', 'app.example.net']);
  });
  it('allows only this machine when nothing is set', () => {
    expect(resolveAllowedOrigins({})).toEqual(['http://localhost:3000']);
    expect(resolveServerActionHosts({ PORT: '3100' })).toEqual(['localhost:3100']);
  });
});

describe('resolveAssetOrigin', () => {
  it('is undefined unless set, so assets stay relative', () => {
    expect(resolveAssetOrigin({})).toBeUndefined();
    expect(resolveAssetOrigin({ NEXT_PUBLIC_ASSET_ORIGIN: 'https://app.example.net/' })).toBe('https://app.example.net');
  });
});

describe('the buckets whose images may be resized', () => {
  const env = { NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: 'Staging-1.appspot.com', NEXT_PUBLIC_UPLOAD_BUCKETS: ' old-site.firebasestorage.app, not a bucket,,x.example' };
  const on = (bucket: string, host = 'firebasestorage.googleapis.com') => `https://${host}/v0/b/${bucket}/o/team-logos%2Fa.png?alt=media&token=t`;

  it('are ours and the ones named, each under both its names; anything else is no bucket', () => {
    expect(resolveUploadBuckets(env)).toEqual(['staging-1.firebasestorage.app', 'staging-1.appspot.com', 'old-site.firebasestorage.app', 'old-site.appspot.com']);
    expect(resolveUploadBuckets({})).toEqual([]);
    expect(resolveUploadPatterns({})).toEqual([]);
  });

  it('decide the same for next.config.mjs and for the code that offers the copies', () => {
    const allowed = [on('staging-1.appspot.com'), on('old-site.firebasestorage.app'), on('old-site.firebasestorage.app', 'old-site.firebasestorage.app')];
    const refused = [
      on('someone-else.appspot.com'), on('staging-1.appspot.com', 'firebasestorage.googleapis.com:8443'), on('staging-1.appspot.com').replace('https', 'http'),
      on('staging-1.appspot.com.evil.com'), 'https://firebasestorage.googleapis.com/a.png',
      on('staging-1.appspot.com', 'firebasestorage.googleapis.com.evil.com'), 'https://firebasestorage.googleapis.com/v0/b/staging-1.appspot.com/o/../../other.appspot.com/o/a.png',
      'https://someone-else.firebasestorage.app/o/a.png',
    ];
    for (const address of allowed) expect([isUploadAddress(address, env), hasRemoteMatch([], resolveUploadPatterns(env), new URL(address))], address).toEqual([true, true]);
    for (const address of refused) expect([isUploadAddress(address, env), hasRemoteMatch([], resolveUploadPatterns(env), new URL(address))], address).toEqual([false, false]);
  });
});

describe('resolveStorageHosts', () => {
  it('gives the bucket host only for a firebasestorage.app bucket', () => {
    expect(resolveStorageHosts({ NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: 'demo-x.firebasestorage.app' })).toEqual(['demo-x.firebasestorage.app']);
    expect(resolveStorageHosts({ NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: 'demo-x.appspot.com' })).toEqual([]);
    expect(resolveStorageHosts({})).toEqual([]);
  });
});
