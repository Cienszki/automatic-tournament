// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { getRewrittenUrl, unstable_doesMiddlewareMatch, unstable_getResponseFromNextConfig } from 'next/experimental/testing/server';
import { normalizeRscURL } from 'next/dist/shared/lib/router/utils/app-paths';
import { platformRewrites, readRoutingConfig } from '@/platform/routing';

const BASE = 'http://localhost:3100';

/** The middleware module as a build with routing on or off makes it; it reads the switch at load. */
async function load(routing: 'on' | 'off' = 'off', legacySlugs = '') {
  vi.resetModules();
  vi.stubEnv('PLATFORM_ROUTING_AT_BUILD', routing);
  vi.stubEnv('LEGACY_SLUGS_AT_BUILD', legacySlugs);
  return import('./middleware');
}

/** The path the app renders for a request: the rewrite target, or the request's own path. */
async function servedAt(path: string, routing: 'on' | 'off' = 'off', headers?: Record<string, string>) {
  const { middleware } = await load(routing);
  const res = middleware(new NextRequest(`${BASE}${path}`, { headers }));
  return { res, url: getRewrittenUrl(res) ?? `${BASE}${path}` };
}

afterEach(() => vi.unstubAllEnvs());

describe('middleware, as before WP-06 (routing off)', () => {
  it('closes the old /api/admin prefix with 410', async () => {
    for (const path of ['/api/admin/migrate', '/api/admin/x.json']) {
      const { res } = await servedAt(path);
      expect(res.status, path).toBe(410);
      expect(await res.json()).toMatchObject({ success: false });
    }
  });

  it.each([
    ['/pdl-s2.rsc', '/pdl-s2'],
    ['/pdl-s2/teams.rsc', '/pdl-s2/teams'],
    ['/pdl-s2/teams.prefetch.rsc', '/pdl-s2/teams'],
    ['/.rsc', '/'],
  ])('strips the .rsc suffix the community site forwards: %s', async (path, served) => {
    expect((await servedAt(path)).url).toBe(`${BASE}${served}`);
    // Next takes `.rsc` off an address before it calls the middleware.
    expect((await servedAt(normalizeRscURL(path))).url).toBe(`${BASE}${served}`);
  });

  // The redirects of next.config.mjs send these away before the middleware; it must not make one by itself.
  it('answers 404 itself where the suffix hides a dot segment, and never rewrites to one', async () => {
    for (const path of ['/pdl-s2/teams/...rsc', '/x/teams/%2e%2e.prefetch.rsc', '/pdl/teams/..rsc', '/x/teams/.%2E.rsc', '/pdl-s2/teams/x%5c...rsc', '/pdl-s2/teams/x%2f%2e.rsc']) {
      const { res } = await servedAt(path);
      expect([res.status, getRewrittenUrl(res)], path).toEqual([404, null]);
    }
    for (const path of ['/x/teams/...prefetch.rsc', '/pdl-s2/teams/x%5c...rsc', '/pdl-s2/teams/x%2f%2e.rsc']) {
      const { res } = await servedAt(normalizeRscURL(path));
      expect([res.status, getRewrittenUrl(res)], path).toEqual([404, null]);
    }
    // Two suffixes: only the last one goes, and what is left is a name.
    expect((await servedAt('/x/teams/...rsc.prefetch.rsc')).url).toBe(`${BASE}/x/teams/...rsc`);
  });

  it('answers 404 to the internal platform address, which needs no database', async () => {
    for (const path of ['/platform', '/platform/pdl-s2/teams', '/platform/pdl-s2/teams.rsc']) {
      expect((await servedAt(path)).res.status, path).toBe(404);
    }
  });
});

describe('middleware with routing on', () => {
  it('leaves the .rsc suffix to the config rewrites', async () => {
    const { res, url } = await servedAt('/pdl-s2/teams.rsc', 'on', { RSC: '1' });
    expect(url).toBe(`${BASE}/pdl-s2/teams.rsc`);
    expect(res.headers.get('x-middleware-next')).toBe('1');
  });

  it('still closes /api/admin and the internal platform address', async () => {
    expect((await servedAt('/api/admin/x', 'on')).res.status).toBe(410);
    expect((await servedAt('/platform/pdl-s2/teams', 'on')).res.status).toBe(404);
  });
});

describe('middleware matcher', () => {
  const matches = async (url: string) => {
    const { config } = await load();
    return unstable_doesMiddlewareMatch({ config, url });
  };

  it.each(['/pdl-s2.rsc', '/pdl-s2/teams.prefetch.rsc', '/api/admin/x', '/api/admin', '/api/admin/x.json', '/platform', '/platform/pdl-s2/teams'])(
    'runs on %s',
    async (url) => {
      expect(await matches(url)).toBe(true);
    },
  );

  it.each(['/pdl-s2/teams', '/', '/api/stats/dataset', '/_next/static/chunks/main.js', '/images/logo.png', '/sitemap.xml', '/robots.txt'])(
    'skips %s, so pages and files stay off the middleware',
    async (url) => {
      expect(await matches(url)).toBe(false);
    },
  );
});

describe('old addresses of the one-page home (WP-09b)', () => {
  const redirected = async (path: string, routing: 'on' | 'off' = 'off') => {
    const { res } = await servedAt(path, routing);
    return { status: res.status, to: res.headers.get('location') };
  };

  it.each([
    ['/pdl-s2?view=teams', '/pdl-s2/teams'],
    ['/pdl-s2?view=teams&team=2f2hIwdITgZW7UjwmGQY', '/pdl-s2/team/2f2hIwdITgZW7UjwmGQY'],
    ['/pdl-s2?view=team&team=t1', '/pdl-s2/team/t1'],
    ['/pdl-s2/teams?team=2f2hIwdITgZW7UjwmGQY', '/pdl-s2/team/2f2hIwdITgZW7UjwmGQY'],
    ['/pdl-s2/teams.rsc?team=t1', '/pdl-s2/team/t1'],
    ['/pdl-s2/teams/2f2hIwdITgZW7UjwmGQY', '/pdl-s2/team/2f2hIwdITgZW7UjwmGQY'],
    ['/pdl-s2/teams/2f2hIwdITgZW7UjwmGQY.rsc', '/pdl-s2/team/2f2hIwdITgZW7UjwmGQY'],
    ['/pdl-s2/teams/2f2hIwdITgZW7UjwmGQY/players/76561198001236924?noredirect=1', '/pdl-s2/team/2f2hIwdITgZW7UjwmGQY/76561198001236924?noredirect=1'],
    ['/pdl-s2/matches/2f2hIwdITgZW7UjwmGQY', '/pdl-s2/match/2f2hIwdITgZW7UjwmGQY'],
    ['/pdl-s2/matches/2f2hIwdITgZW7UjwmGQY.rsc?noredirect=1', '/pdl-s2/match/2f2hIwdITgZW7UjwmGQY?noredirect=1'],
    ['/wiosenna?view=schedule', '/wiosenna/schedule'],
    ['/pdl?view=schedule&noredirect=1', '/pdl/schedule?noredirect=1'],
    ['/pdl-s2.rsc?view=teams', '/pdl-s2/teams'],
    ['/pdl-s2?view=groups', '/pdl-s2/tables'],
    ['/pdl-s2?view=groups&group=g1', '/pdl-s2/divisions/g1'],
    ['/pdl?view=playoffs&noredirect=1', '/pdl/playoffs?noredirect=1'],
    ['/pdl-s2?view=stats', '/pdl-s2/stats'],
    ['/pdl-s2?view=stats&sv=rekordy', '/pdl-s2/stats/records'],
    ['/pdl-s2?view=stats&sv=wyscig', '/pdl-s2/stats'],
    ['/pdl-s2?view=rankings', '/pdl-s2/stats/rankings'],
    ['/pdl?view=prep&noredirect=1', '/pdl/prep?noredirect=1'],
    ['/pdl-s2?view=start', '/pdl-s2'],
    ['/pdl?view=start&noredirect=1', '/pdl?noredirect=1'],
    ['/pdl-s2.rsc?view=start', '/pdl-s2'],
    ['/pdl-s2?view=cards', '/pdl-s2/cards'],
    ['/pdl-s2?view=pickem', '/pdl-s2/pickem'],
    ['/letnia?view=my-team', '/letnia/my-team'],
    ['/pdl-s2?view=prep', '/pdl-s2/prep'],
  ])('sends %s to the page that replaces it', async (path, to) => {
    for (const routing of ['on', 'off'] as const) {
      expect(await redirected(path, routing), `${path} (${routing})`).toEqual({ status: 307, to: `${BASE}${to}` });
    }
  });

  it.each([
    '/pdl-s2?view=nope', '/pdl-s2?team=x', '/pdl-s2/teams?team=', '/pdl-s2/teams/x?team=y', '/pdl-s2/teams/psy', '/pdl-s2/teams/psy/players/doge',
    // Readable names as long as an id.
    '/pdl-s2/teams/najlepszadruzynaliga', '/pdl-s2/teams/psy/players/najlepszadruzynaliga',
  ])('leaves %s where it is', async (path) => {
    expect((await redirected(path)).status).not.toBe(307);
  });

  it("leaves a tournament the old site still serves to the old site's own home section", async () => {
    const { middleware } = await load('on', 'pdl,letnia');
    expect(middleware(new NextRequest(`${BASE}/pdl?view=teams`)).status).not.toBe(307);
    expect(middleware(new NextRequest(`${BASE}/pdl-s2?view=teams`)).status).toBe(307);
  });

  it('never takes a reserved word, a page beside the tournaments or a deeper path for a home page', async () => {
    for (const path of ['/api?view=teams', '/platform?view=teams', '/creator?view=schedule', '/organizer.rsc?view=teams', '/pdl-s2/teams?view=schedule']) {
      expect((await redirected(path)).status, path).not.toBe(307);
    }
  });

  it('runs only on a home page that has a view, so other home pages stay off the middleware', async () => {
    const { config } = await load();
    const match = (url: string) => unstable_doesMiddlewareMatch({ config, url });
    expect(match('/pdl-s2?view=teams')).toBe(true);
    expect(match('/pdl-s2')).toBe(false);
    expect(match('/pdl-s2?team=x')).toBe(false);
    expect(match('/pdl-s2/teams?view=teams')).toBe(false);
    expect(match('/pdl-s2/teams')).toBe(false);
    expect(match('/pdl-s2/teams?team=x')).toBe(true);
    for (const id of ['/teams/2f2hIwdITgZW7UjwmGQY', '/teams/2f2hIwdITgZW7UjwmGQY/players/76561198001236924', '/teams/psy/players/2f2hIwdITgZW7UjwmGQY', '/matches/2f2hIwdITgZW7UjwmGQY']) expect(match(`/pdl-s2${id}`), id).toBe(true);
    for (const page of ['/teams/psy', '/teams/bardzo-dluga-nazwa-xx', '/teams/psy/players/doge', '/team/2f2hIwdITgZW7UjwmGQY', '/matches/abcdefghi-vs-jklmnop', '/matches/ub-r1-p3', '/match/2f2hIwdITgZW7UjwmGQY']) expect(match(`/pdl-s2${page}`), page).toBe(false);
  });
});

/**
 * The pages of the old site (branch feature/multi-tournament-platform) that answer with its one-page home:
 * `cards` and `karty` on its server, the others in the browser (`HomeViewRedirect`). That home's address comes
 * back to this app, whose middleware sends it to a page: were one of these forwarded, the two would never end.
 */
const OLD_PAGES_GOING_HOME: [page: string, home: string][] = [
  ['/cards', '?view=cards'], ['/karty', '?view=cards'], ['/rankings', '?view=rankings'], ['/stats', '?view=stats'],
  ['/teams/t1', '?view=teams&team=t1'], ['/teams/t1/players/p1', '?view=teams&team=t1'],
];

/** Every view the old home had, with its details, and what the old site's own links add. */
const OLD_VIEWS = [
  'hero', 'start', 'schedule', 'groups', 'groups&group=g1', 'playoffs', 'teams', 'teams&team=t1', 'team&team=t1', 'stats', 'stats&sv=rekordy',
  'stats&sv=przygotowanie', 'stats&sv=nope', 'rankings', 'prep', 'cards', 'pickem', 'my-team',
];

describe('a build that forwards to the old site', () => {
  const OLD = 'https://old.example';
  const rules = platformRewrites(readRoutingConfig({ PLATFORM_ROUTING: 'on', LEGACY_ORIGIN: OLD, LEGACY_SLUGS: 'pdl' }));
  const forwarded = async (path: string) => {
    const res = await unstable_getResponseFromNextConfig({ url: `${BASE}${path}`, nextConfig: { rewrites: async () => ({ beforeFiles: rules, afterFiles: [], fallback: [] }) } });
    return getRewrittenUrl(res)?.startsWith(OLD) ?? false;
  };

  it('answers every page the old site sends to its one-page home itself', async () => {
    for (const [page] of OLD_PAGES_GOING_HOME) expect(await forwarded(`/pdl-s2${page}`), page).toBe(false);
  });

  it('ends every old address: no page it leads to sends the visitor back', async () => {
    const { middleware } = await load('on', 'pdl');
    for (const view of OLD_VIEWS) {
      let at = `/pdl-s2?view=${view}`;
      const seen: string[] = [];
      for (;;) {
        expect(seen, `${view}: ${seen.join(' > ')}`).not.toContain(at);
        seen.push(at);
        const to = middleware(new NextRequest(`${BASE}${at}`)).headers.get('location');
        if (to) { at = to.slice(BASE.length); continue; }
        if (!await forwarded(at)) break;
        const home = OLD_PAGES_GOING_HOME.find(([page]) => at.split('?')[0] === `/pdl-s2${page}`)?.[1];
        if (!home) break;
        at = `/pdl-s2${home}`;
      }
    }
  });
});
