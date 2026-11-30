// The cached tenancy reads: what they key and tag by, and that nothing is stored for a miss. The
// database reads are mocked; lookups.db.test.ts runs them on PGlite.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const calls = vi.hoisted(() => ({ cached: [] as { name: string; tags: string[] }[], slug: vi.fn(), host: vi.fn() }));

vi.mock('@/platform/cache', async () => {
  const actual = await vi.importActual<typeof import('@/platform/cache/tags')>('@/platform/cache/tags');
  return {
    tags: actual.tags,
    cachedQuery: <A extends string[], R>(fn: (...args: A) => Promise<R>, options: { name: string; tags: (...args: A) => string[] }) =>
      (...args: A) => {
        calls.cached.push({ name: options.name, tags: options.tags(...args) });
        return fn(...args);
      },
  };
});
vi.mock('@/platform/db', () => ({ getDb: () => ({}) }));
vi.mock('./lookups', async () => {
  const actual = await vi.importActual<typeof import('./lookups')>('./lookups');
  return { ...actual, findPublicTournamentId: calls.slug, findPublicTournamentByHost: calls.host };
});

const { getTournamentByHost, getTournamentBySlug } = await import('./cached');

beforeEach(() => {
  calls.cached.length = 0;
  calls.slug.mockReset();
  calls.host.mockReset();
});

describe('getTournamentBySlug', () => {
  it('reads through the cached slug lookup, tagged by the slug', async () => {
    calls.slug.mockResolvedValue('t-1');
    expect(await getTournamentBySlug('pdl-s2')).toEqual({ id: 't-1', slug: 'pdl-s2' });
    expect(calls.cached).toEqual([{ name: 'tournaments.by_slug', tags: ['slug:pdl-s2'] }]);
  });

  it('gives null for an unknown slug', async () => {
    calls.slug.mockResolvedValue(null);
    expect(await getTournamentBySlug('nope')).toBeNull();
  });
});

describe('getTournamentByHost', () => {
  it('looks a normalized hostname up, tagged by it', async () => {
    calls.host.mockResolvedValue({ id: 't-1', slug: 'liga' });
    expect(await getTournamentByHost('Liga.Example.com:443')).toEqual({ id: 't-1', slug: 'liga' });
    expect(calls.host).toHaveBeenCalledWith(expect.anything(), 'liga.example.com');
    expect(calls.cached).toEqual([{ name: 'tenancy.by_host', tags: ['host:liga.example.com'] }]);
  });

  it('does not look up a Host header that cannot be a hostname', async () => {
    expect(await getTournamentByHost('bad host')).toBeNull();
    expect(calls.host).not.toHaveBeenCalled();
  });
});
