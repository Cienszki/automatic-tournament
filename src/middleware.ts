import { NextResponse, type NextRequest } from 'next/server';
import { oldHomeRedirect, oldIdRedirect } from '@/features/site';
import { NOT_SLUGS, PAGES_BESIDE, withoutRscSuffix } from '@/platform/routing';

// dota2inhouse.pl is the community site on Vercel; paths it doesn't own reach
// us through its fallback rewrite. Vercel's Next.js routing first turns every
// client-side navigation/prefetch request (`RSC: 1`) for `/x` into `/x.rsc`,
// and the rewrite forwards that path unchanged — so we'd render the tournament
// slug "pdl-s2.rsc" (or 404 on `/pdl-s2/teams.rsc`) and in-app navigation
// breaks until a hard refresh. Our own server never adds the suffix (Next only
// strips it in Vercel's minimal mode), so strip it here before routing (`withoutRscSuffix`).

// The admin API lives at /api/manage/* and checks the caller on every route.
// Anything still under the old /api/admin prefix (one-off debug and migration
// routes that never checked who called them) is closed. The community site also
// claims every /api/admin* path on dota2inhouse.pl, so nothing of ours may live there.
const CLOSED_PREFIX = '/api/admin';

// /platform was the internal address of the new platform's pages until WP-08 moved them under
// src/app/[tournamentSlug] at their public addresses. The word stays reserved (it is never a
// tournament, and never forwarded), and the address answers 404 without touching the database.
const PLATFORM_PREFIX = '/platform';

// Set by next.config.mjs when the app is built (PLATFORM_ROUTING=on), so that it always agrees with
// the built rewrites; changing PLATFORM_ROUTING on a running deployment has no effect.
const ROUTING_ON = process.env.PLATFORM_ROUTING_AT_BUILD === 'on';

/**
 * The tournaments the old site still serves whole (LEGACY_SLUGS, when it is forwarded to): their old
 * home addresses are the old site's, which draws the section itself.
 */
const LEGACY_SLUGS = new Set((process.env.LEGACY_SLUGS_AT_BUILD ?? '').split(',').filter(Boolean));

/** First words of an address that are never a tournament: reserved ones, and the pages beside the tournaments (`/creator`). */
const NOT_TOURNAMENTS = new Set([...NOT_SLUGS, ...PAGES_BESIDE]);

/** A tournament's home page, as an address (with the suffix a client navigation may carry). */
const HOME = /^\/([a-z0-9][a-z0-9-]{0,62})(?:\.prefetch\.rsc|\.rsc)?$/;

/** Drużyny and the matches, whose old addresses name a team, a player or a match by an id (`/teams?team=<id>`, `/teams/<id>`, `/matches/<id>`). */
const WITH_IDS = /^\/([a-z0-9][a-z0-9-]{0,62})(\/(?:teams|matches)(?:\/[^.]*)?)(?:\.prefetch\.rsc|\.rsc)?$/;

/**
 * An old address of the one-page home (`/<slug>?view=teams&team=…`, `?view=schedule`): sent to the
 * place that replaces it, by the site's one table of old addresses
 * (src/features/site/domain/redirects.ts). Temporary (307), because the page a place opens moves as
 * each place's package lands. A view nobody knows stays on Start, which ignores it.
 * An old address with the id of a team, a player or a match goes to the page that knows their names.
 */
function oldAddress(request: NextRequest): NextResponse | null {
  const { pathname, searchParams } = request.nextUrl;
  const home = HOME.exec(pathname)?.[1];
  const [, siteOf, path = ''] = WITH_IDS.exec(pathname) ?? [];
  const slug = home ?? siteOf;
  if (!slug || NOT_TOURNAMENTS.has(slug) || LEGACY_SLUGS.has(slug)) return null;
  const to = home ? oldHomeRedirect(searchParams) : oldIdRedirect(path, searchParams);
  if (to === null) return null;
  const [place, query = ''] = to.split('?');
  const url = request.nextUrl.clone();
  url.pathname = `/${slug}${place}`;
  url.search = query ? `?${query}` : '';
  return NextResponse.redirect(url, 307);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const moved = oldAddress(request);
  if (moved) return moved;
  if (pathname.startsWith(CLOSED_PREFIX)) {
    return NextResponse.json({ success: false, error: 'Gone — the admin API moved to /api/manage' }, { status: 410 });
  }
  if (pathname === PLATFORM_PREFIX || pathname.startsWith(`${PLATFORM_PREFIX}/`)) {
    return new NextResponse(null, { status: 404 });
  }
  // With the routing on, the config rewrites strip the suffix: under `next start` a middleware
  // rewrite next to them falls through to the fallback rewrite (docs/overhaul/spikes/WP-06.md).
  if (ROUTING_ON) return NextResponse.next();
  const path = withoutRscSuffix(pathname);
  // Dots in place of a name: an address the redirects send away, were they not there.
  if (path === null) return new NextResponse(null, { status: 404 });
  const url = request.nextUrl.clone();
  url.pathname = path;
  return NextResponse.rewrite(url);
}

// Only `.rsc` paths, the closed prefix, the internal platform address, a home page's old `?view=`
// address, Drużyny's old `?team=`, and 20-character ids of teams, players and matches; everything else skips the middleware
// entirely. On the old hosting (Firebase's adapter) a route the middleware matches is served by Cloud
// Run instead of the CDN, so the matcher stays this narrow: a home page without `?view=` never runs it.
// A host may match without regard to case, so only the length tells an id from most readable names here.
export const config = {
  matcher: [
    '/(.*\\.rsc)', '/api/admin(.*)', '/platform', '/platform/:path*',
    { source: '/:slug', has: [{ type: 'query', key: 'view' }] },
    { source: '/:slug/teams', has: [{ type: 'query', key: 'team' }] },
    '/:slug/teams/:team([A-Za-z0-9]{20})', '/:slug/teams/:team([A-Za-z0-9]{20})/players/:player',
    '/:slug/teams/:team/players/:player([A-Za-z0-9]{20})', '/:slug/matches/:match([A-Za-z0-9]{20})',
  ],
};
