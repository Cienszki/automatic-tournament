// A JSON response for public data that a CDN may keep: `Cache-Control` with `s-maxage` (the CDN
// keeps it) and `stale-while-revalidate`, and gzip when the client accepts it. Never for data
// that depends on who asks (ADR-12).

import { gzipSync } from 'node:zlib';

/**
 * For an address that names its content's version: a browser that has the answer never asks again. A CDN
 * keeps it five minutes only, because no tag reaches its copy: a tournament that is unpublished, or a
 * person who is removed, must not be given to new visitors for a year (ADR-12).
 */
export const VERSIONED = 'versioned';

export interface CdnCache {
  /** Seconds the CDN serves the response without asking the server. */
  sMaxAge: number;
  /** Seconds after that it may still serve it while it fetches a fresh one. */
  staleWhileRevalidate: number;
}

export function publicJson(request: Request, body: unknown, cache: CdnCache | typeof VERSIONED): Response {
  const json = JSON.stringify(body);
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    // max-age=0: browsers ask again; the CDN answers from its copy.
    'Cache-Control': cache === VERSIONED ? 'public, max-age=31536000, s-maxage=300, immutable'
      : `public, max-age=0, s-maxage=${cache.sMaxAge}, stale-while-revalidate=${cache.staleWhileRevalidate}`,
    Vary: 'Accept-Encoding',
  });
  if (!/\bgzip\b/i.test(request.headers.get('accept-encoding') ?? '')) return new Response(json, { headers });
  headers.set('Content-Encoding', 'gzip');
  return new Response(new Uint8Array(gzipSync(json)), { headers });
}
