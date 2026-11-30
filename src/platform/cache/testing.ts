// A stand-in for Next's data cache for tests (Next's own runs only inside a Next server): entries
// kept as JSON by key and dropped by tag, as Next does. A callback that throws stores nothing.
// `cachedQuery` and `invalidate` built on it behave as the real ones do, so a test can show that
// a change stays hidden until the right tag is invalidated.

import { createCachedQuery } from './cached-query';
import { createInvalidate } from './invalidate';

type CacheFn = Parameters<typeof createCachedQuery>[0];

export interface FakeDataCache {
  cachedQuery: ReturnType<typeof createCachedQuery>;
  invalidate: ReturnType<typeof createInvalidate>;
  /** Every tag invalidated, in order. */
  invalidated: string[];
  /** How many callbacks ran: reads that missed the cache. */
  misses: () => number;
}

export function fakeDataCache(): FakeDataCache {
  const entries = new Map<string, { json: string; tags: string[] }>();
  const invalidated: string[] = [];
  let misses = 0;
  const cache = ((callback: () => Promise<unknown>, keyParts: string[] = [], options: { tags?: string[] } = {}) => {
    const key = JSON.stringify(keyParts);
    return async () => {
      const hit = entries.get(key);
      if (hit) return JSON.parse(hit.json) as unknown;
      misses++;
      const value = await callback();
      entries.set(key, { json: JSON.stringify(value), tags: options.tags ?? [] });
      return value;
    };
  }) as unknown as CacheFn;
  const revalidate = (tag: string) => {
    invalidated.push(tag);
    for (const [key, entry] of entries) if (entry.tags.includes(tag)) entries.delete(key);
  };
  return { cachedQuery: createCachedQuery(cache), invalidate: createInvalidate(revalidate), invalidated, misses: () => misses };
}
