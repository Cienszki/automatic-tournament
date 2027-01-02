import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getRewrittenUrl, unstable_getResponseFromNextConfig } from 'next/experimental/testing/server';
// @ts-expect-error -- Next's own copy, which it matches every `source` with, has no types.
import { pathToRegexp as toRegexp } from 'next/dist/compiled/path-to-regexp';
import { legacyFallbackRewrites, oddAddressRedirects, platformRewrites, readRoutingConfig, routingHeaders, PLATFORM_PAGES, type RoutingConfig } from './index';

const OLD = 'https://old.example';
const on = (env: Record<string, string> = {}) => readRoutingConfig({ PLATFORM_ROUTING: 'on', ...env });
const forwarding = on({ LEGACY_ORIGIN: OLD, LEGACY_SLUGS: 'pdl,wiosenna' });
const local = on();

/**
 * Where Next's own router sends a request through the `beforeFiles` rules (null: no rewrite). The
 * fallback is left out: this harness has no pages or files, so it would forward everything.
 */
async function routed(path: string, config: RoutingConfig = forwarding) {
  const res = await unstable_getResponseFromNextConfig({
    url: `http://localhost${path}`,
    nextConfig: {
      rewrites: async () => ({ beforeFiles: platformRewrites(config), afterFiles: [], fallback: [] }),
      headers: async () => routingHeaders(config),
    },
  });
  return { url: getRewrittenUrl(res), route: res.headers.get('x-platform-route') };
}

/** A moved page, served by this app at its own address (a client navigation loses its suffix). */
const here = (path: string) => `http://localhost${path}`;

describe('the rewrites with an old site to forward to', () => {
  it('render a moved page of a tournament that is not on the old site, at its own address', async () => {
    expect(await routed('/pdl-s2/teams')).toEqual({ url: null, route: 'platform' });
    expect(await routed('/seed-liga/teams?x=1')).toEqual({ url: null, route: 'platform' });
    expect(await routed('/pdl-s2/opengraph-image')).toEqual({ url: null, route: 'platform' });
    expect(await routed('/pdl-s2/schedule')).toEqual({ url: null, route: 'platform' });
    expect(await routed('/pdl-s2/schedule/round-1-matchday-3')).toEqual({ url: null, route: 'platform' });
    expect((await routed('/pdl-s2/schedule/2026-06-22.rsc')).url).toBe(here('/pdl-s2/schedule/2026-06-22'));
    expect(await routed('/pdl-s2/schedule?round=2')).toEqual({ url: null, route: 'platform' });
  });

  it('render a team and a player of such a tournament, whatever their ids', async () => {
    for (const path of ['/pdl-s2/teams/2f2hIwdITgZW7UjwmGQY', '/pdl-s2/teams/seed-liga_1-x?x=1', '/pdl-s2/teams/players',
      '/pdl-s2/teams/abc/players/76561198001236924', '/pdl-s2/teams/abc/players/players',
      '/pdl-s2/team/2f2hIwdITgZW7UjwmGQY', '/pdl-s2/team/2f2hIwdITgZW7UjwmGQY/76561198001236924?noredirect=1']) {
      expect(await routed(path), path).toEqual({ url: null, route: 'platform' });
    }
  });

  it("render Start at the tournament's own address (WP-10), and forward an old-site tournament's", async () => {
    for (const path of ['/pdl-s2', '/pdl-s2?noredirect=1', '/no-such-tournament', '/pdlx']) expect(await routed(path), path).toEqual({ url: null, route: 'platform' });
    expect(await routed('/pdl-s2.rsc')).toEqual({ url: here('/pdl-s2'), route: 'platform' });
    expect(await routed('/pdl-s2.prefetch.rsc')).toEqual({ url: here('/pdl-s2'), route: 'platform' });
    for (const path of ['/pdl', '/pdl?view=stats', '/pdl.rsc', '/wiosenna.prefetch.rsc', '/PDL']) expect(await routed(path), path).toEqual({ url: `${OLD}${path}`, route: null });
  });

  it("never take a page beside the tournaments, or this app's own folders, for a tournament's Start", async () => {
    const folders = readdirSync('src/app', { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('[')).map((d) => d.name);
    // `fonts` holds files only, no page.
    for (const folder of folders.filter((f) => f !== 'fonts')) {
      for (const path of [`/${folder}`, `/${folder}.rsc`]) expect((await routed(path)).route, path).toBeNull();
    }
    for (const path of ['/creator', '/organizer', '/creator.rsc', '/creator/new']) expect((await routed(path)).url, path).toBe(`${OLD}${path}`);
    for (const path of ['/robots.txt', '/sitemap.xml', '/icon.png']) expect(await routed(path), path).toEqual({ url: null, route: null });
  });

  it("render a match's address of such a tournament (WP-09b), and forward an old-site tournament's", async () => {
    expect(await routed('/pdl-s2/matches/psy-vs-puck-it')).toEqual({ url: null, route: 'platform' });
    expect(await routed('/pdl-s2/matches/2f2hIwdITgZW7UjwmGQY.rsc')).toEqual({ url: here('/pdl-s2/matches/2f2hIwdITgZW7UjwmGQY'), route: 'platform' });
    for (const path of ['/tables', '/tables/elite', '/bracket', '/swiss', '/lan', '/groups', '/divisions', '/divisions/tnvOYrmsPmnWjWmjbm0x', '/playoffs']) expect((await routed(`/pdl-s2${path}`)).route, path).toBe('platform');
    expect(await routed('/pdl-s2/match/2f2hIwdITgZW7UjwmGQY')).toEqual({ url: null, route: 'platform' });
    expect((await routed('/pdl/matches/abc')).url).toBe(`${OLD}/pdl/matches/abc`);
    expect((await routed('/pdl-s2/matches')).route).toBeNull();
    expect((await routed('/pdl-s2/matches/a/b')).route).toBeNull();
  });

  it('render them for a client navigation too, without the suffix', async () => {
    expect(await routed('/pdl-s2/teams/abc.rsc')).toEqual({ url: here('/pdl-s2/teams/abc'), route: 'platform' });
    expect((await routed('/pdl-s2/teams/abc.prefetch.rsc')).url).toBe(here('/pdl-s2/teams/abc'));
    expect((await routed('/pdl-s2/teams/abc/players/def.rsc')).url).toBe(here('/pdl-s2/teams/abc/players/def'));
    expect((await routed('/pdl-s2/schedule.rsc')).url).toBe(here('/pdl-s2/schedule'));
  });

  it('forward them for a tournament the old site still serves', async () => {
    expect(await routed('/pdl/teams/abc')).toEqual({ url: `${OLD}/pdl/teams/abc`, route: null });
    expect((await routed('/pdl/teams/abc.rsc')).url).toBe(`${OLD}/pdl/teams/abc.rsc`);
    expect((await routed('/wiosenna/teams/abc/players/def')).url).toBe(`${OLD}/wiosenna/teams/abc/players/def`);
    expect((await routed('/wiosenna/schedule')).url).toBe(`${OLD}/wiosenna/schedule`);
  });

  it("serves the organizer's pages and the rules' sections here, and the old site's own there", async () => {
    for (const path of ['/pdl-s2/rules', '/pdl-s2/rules?rule=2.7.2', '/pdl-s2/rules/spoznienia', '/pdl-s2/prizes', '/pdl-s2/privacy']) {
      expect(await routed(path), path).toEqual({ url: null, route: 'platform' });
    }
    expect((await routed('/pdl-s2/rules/spoznienia.rsc')).url).toBe(here('/pdl-s2/rules/spoznienia'));
    for (const path of ['/pdl/rules', '/wiosenna/prizes', '/pdl/privacy']) expect((await routed(path)).url, path).toBe(`${OLD}${path}`);
  });

  it('render Statystyki with its pages and Przygotowanie do meczu (WP-09f), and forward an old-site tournament\'s', async () => {
    for (const path of ['/stats', '/stats/rankings', '/stats/team-of-the-week', '/stats/advanced', '/rankings', '/prep', '/prep/psy/sex']) {
      expect(await routed(`/pdl-s2${path}`), path).toEqual({ url: null, route: 'platform' });
      expect((await routed(`/pdl-s2${path}.rsc`)).url, path).toBe(here(`/pdl-s2${path}`));
      expect((await routed(`/pdl${path}`)).url, path).toBe(`${OLD}/pdl${path}`);
    }
    for (const path of ['/stats/records/x', '/prep/psy', '/statistics']) expect((await routed(`/pdl-s2${path}`)).route, path).toBeNull();
  });

  it('render the card game (WP-10), and forward its duels and an old-site tournament\'s', async () => {
    for (const path of ['/cards', '/karty']) {
      expect(await routed(`/pdl-s2${path}?noredirect=1`), path).toEqual({ url: null, route: 'platform' });
      expect((await routed(`/pdl-s2${path}.rsc`)).url, path).toBe(here(`/pdl-s2${path}`));
      expect((await routed(`/pdl${path}`)).url, path).toBe(`${OLD}/pdl${path}`);
    }
    for (const path of ['/cards/duel/abc', '/cards/game', '/cards2']) expect((await routed(`/pdl-s2${path}`)).url, path).toBe(`${OLD}/pdl-s2${path}`);
    // The game's data and the account's stay the old site's.
    for (const path of ['/api/cards', '/api/cards/packs', '/api/account']) expect((await routed(path)).url, path).toBe(`${OLD}${path}`);
  });

  it('forward a path that only starts like a team or a player', async () => {
    for (const path of ['/pdl-s2/teams/abc/players', '/pdl-s2/teams/abc/matches', '/pdl-s2/teams/abc/players/def/games', '/pdl-s2/teams/a%20b',
      '/pdl-s2/teams/abc/standins/def', '/pdl-s2/schedule/round-1/x', '/pdl-s2/schedules']) {
      expect((await routed(path)).url, path).toBe(`${OLD}${path}`);
      expect((await routed(path)).route, path).toBeNull();
    }
  });

  it('keep the rule for files below a team: served as they are, never a team', async () => {
    expect(await routed('/pdl-s2/teams/logo.png')).toEqual({ url: null, route: null });
    expect(await routed('/pdl-s2/teams/abc.json')).toEqual({ url: null, route: null });
  });

  it('never take a reserved word or a longer slug for a tournament in them', async () => {
    expect((await routed('/api/teams/abc')).url).toBe(`${OLD}/api/teams/abc`);
    expect((await routed('/pdl-s2x/teams/abc')).route).toBe('platform');
    expect((await routed('/PDL/teams/abc')).url).toBe(`${OLD}/PDL/teams/abc`);
  });

  it('render it for a client navigation with the .rsc suffix too, without the suffix', async () => {
    expect(await routed('/pdl-s2/teams.rsc')).toEqual({ url: here('/pdl-s2/teams'), route: 'platform' });
    expect((await routed('/pdl-s2/teams.prefetch.rsc')).url).toBe(here('/pdl-s2/teams'));
  });

  it('forward a moved page of a tournament the old site still serves', async () => {
    expect(await routed('/pdl/teams')).toEqual({ url: `${OLD}/pdl/teams`, route: null });
    expect((await routed('/wiosenna/teams.rsc')).url).toBe(`${OLD}/wiosenna/teams.rsc`);
    expect((await routed('/wiosenna/opengraph-image')).url).toBe(`${OLD}/wiosenna/opengraph-image`);
  });

  it('forward every page of a tournament the old site still serves, with its query', async () => {
    expect((await routed('/pdl/teams?team=x')).url).toBe(`${OLD}/pdl/teams?team=x`);
    expect((await routed('/wiosenna')).url).toBe(`${OLD}/wiosenna`);
  });

  it('forward the pages not moved yet and keep the slashes of the path', async () => {
    expect((await routed('/pdl-s2/caster?s=2')).url).toBe(`${OLD}/pdl-s2/caster?s=2`);
    expect((await routed('/pdl-s2/cards/duel/abc')).url).toBe(`${OLD}/pdl-s2/cards/duel/abc`);
  });

  it("forward a client navigation to an old page with its suffix, which the old site strips", async () => {
    expect((await routed('/pdl/schedule.rsc')).url).toBe(`${OLD}/pdl/schedule.rsc`);
  });

  it("forward the home page, the old site's API routes and pages outside tournaments", async () => {
    expect((await routed('/')).url).toBe(`${OLD}/`);
    expect((await routed('/api/stats/dataset?t=pdl')).url).toBe(`${OLD}/api/stats/dataset?t=pdl`);
    expect((await routed('/api/teams')).url).toBe(`${OLD}/api/teams`);
    // Only the exact segment is the new API: a path that merely starts with v1 is the old site's.
    expect((await routed('/api/v1x/stats')).url).toBe(`${OLD}/api/v1x/stats`);
    expect((await routed('/creator')).url).toBe(`${OLD}/creator`);
  });

  it("keep the new app's own API, prototypes, assets and files", async () => {
    for (const path of ['/api/platform/trial/db', '/api/v1/stats/dataset?tournamentId=x', '/api/v1', '/prototype/cards/game', '/_next/static/chunks/a.js', '/robots.txt', '/sitemap.xml', '/images/x.png']) {
      expect((await routed(path)).url, path).toBeNull();
    }
    expect((await routed('/prototype/cards/game.rsc')).url).toBe('http://localhost/prototype/cards/game');
  });

  it('do not take a slug that merely starts like an old one or like a reserved word', async () => {
    expect((await routed('/pdl-s2/teams')).route).toBe('platform');
    expect(await routed('/apix/teams')).toEqual({ url: null, route: 'platform' });
    expect((await routed('/PDL/teams')).url).toBe(`${OLD}/PDL/teams`);
  });

  it('treat only the exact page as moved: a page below it or a longer name is forwarded', async () => {
    expect((await routed('/pdl-s2/teams-old')).url).toBe(`${OLD}/pdl-s2/teams-old`);
    expect((await routed('/pdl-s2/teams-old.rsc')).url).toBe(`${OLD}/pdl-s2/teams-old.rsc`);
  });

  it('render an unknown slug on the new platform, which answers not found for it', async () => {
    expect(await routed('/no-such-tournament/teams')).toEqual({ url: null, route: 'platform' });
  });

  it('keep /platform, a reserved word, for this app, which answers 404 there', async () => {
    expect((await routed('/platform/pdl-s2/teams')).url).toBeNull();
  });
});

describe('the rewrites without an old site (local runs)', () => {
  it('render the moved pages and leave the rest to the old pages in this app', async () => {
    expect(await routed('/seed-liga/teams', local)).toEqual({ url: null, route: 'platform' });
    expect((await routed('/seed-liga/teams.rsc', local)).url).toBe(here('/seed-liga/teams'));
    expect(await routed('/seed-liga/teams/abc', local)).toEqual({ url: null, route: 'platform' });
    expect(await routed('/seed-liga/caster', local)).toEqual({ url: null, route: null });
    expect((await routed('/api/stats/dataset', local)).url).toBeNull();
    expect((await routed('/seed-liga/caster.rsc', local)).url).toBe('http://localhost/seed-liga/caster');
  });

  it('leave an old-site slug to this app, unmarked', async () => {
    expect(await routed('/pdl/teams', on({ LEGACY_SLUGS: 'pdl' }))).toEqual({ url: null, route: null });
  });
});

describe('with routing off', () => {
  it('there are no rewrites and no headers, whatever else is set', () => {
    const off = readRoutingConfig({ LEGACY_ORIGIN: OLD, LEGACY_SLUGS: 'pdl' });
    expect(platformRewrites(off)).toEqual([]);
    expect(legacyFallbackRewrites(off)).toEqual([]);
    expect(routingHeaders(off)).toEqual([]);
  });
});

describe('legacyFallbackRewrites', () => {
  it('forwards what this build lacks only when there is an old site', () => {
    expect(legacyFallbackRewrites(local)).toEqual([]);
    expect(legacyFallbackRewrites(forwarding)).toEqual([{ source: '/:path*', destination: `${OLD}/:path*` }]);
  });
});

describe('readRoutingConfig', () => {
  it('is off unless PLATFORM_ROUTING is on', () => {
    expect(readRoutingConfig({}).enabled).toBe(false);
    expect(readRoutingConfig({ PLATFORM_ROUTING: 'yes' }).enabled).toBe(false);
    expect(readRoutingConfig({ PLATFORM_ROUTING: ' ON ' }).enabled).toBe(true);
  });

  it('reads the old origin without a path and the slugs in lower case', () => {
    const c = on({ LEGACY_ORIGIN: 'https://old.example/some/path', LEGACY_SLUGS: ' PDL, wiosenna ,,' });
    expect(c.legacyOrigin).toBe('https://old.example');
    expect([...c.legacySlugs]).toEqual(['pdl', 'wiosenna']);
  });

  it('refuses settings that would forward to the wrong place', () => {
    expect(() => on({ LEGACY_ORIGIN: 'ftp://old.example' })).toThrow(/LEGACY_ORIGIN/);
    expect(() => on({ LEGACY_SLUGS: 'pdl, a b' })).toThrow(/LEGACY_SLUGS/);
  });
});

// Next finds a page by the address as it came, and stores the answer under the address worked out:
// `/pdl-s2/teams/..` is a team called "..", and its 404 would be stored as the page `/pdl-s2`.
describe('an address that Next would store as another one', () => {
  const regexOf = (source: string) => (toRegexp as (source: string) => RegExp)(source);
  const redirects = oddAddressRedirects().map((r) => regexOf(r.source));
  const rewrites = (config: RoutingConfig) => [...platformRewrites(config), ...legacyFallbackRewrites(config)].map((r) => ({ source: regexOf(r.source), destination: r.destination }));
  const leaves = (path: string) => redirects.some((r) => r.test(path));
  /** Every address on the way through the rewrites of this app, one after another as Next applies them, without the redirects before them. */
  const steps = (path: string, config: RoutingConfig) => {
    const seen = [path];
    for (const { source, destination } of rewrites(config)) {
      const match = source.exec(seen.at(-1)!);
      if (!match) continue;
      if (!destination.startsWith('/')) break;
      seen.push(destination.replace(':path', match[1]));
    }
    return seen;
  };
  /** As a browser works an address out, which Next does too: `%2e` is a dot. Encoded separators count as well: on Windows a stored page is a file, and `%5c` leads out of its folder. */
  const hasDots = (path: string) => path.split(/[/\\]|%2f|%5c/i).some((part) => /^(?:\.|%2e){1,2}$/i.test(part));
  /** What a careless step that takes the suffixes off, one after another, would leave. */
  const stripped = (path: string): string[] => [path, ...[/\.rsc$/, /\.prefetch\.rsc$/].filter((r) => r.test(path)).flatMap((r) => stripped(path.replace(r, '')))];

  const DOTS = ['.', '..', '%2e', '%2E%2e', '.%2e', '%2e.'];
  const SUFFIXES = ['', '.rsc', '.prefetch.rsc', '.rsc.rsc', '.rsc.prefetch.rsc', '.prefetch.rsc.rsc', '.prefetch.prefetch.rsc', '.%72sc', '%2ersc', '.%70refetch.rsc', '.prefetch%2ersc', '.json', '.json.rsc', '.segments/_tree.segment.rsc'];
  const PLACES = ['/@', '/pdl-s2/@', '/pdl-s2/teams/@', '/x/teams/@', '/pdl-s2/@/teams', '/pdl-s2/teams/@/players/x.rsc', '/pdl-s2/teams/x%2f@', '/pdl-s2/teams/x%5C@', '/pdl-s2/teams/x%5c@%5c..', '/pdl-s2/teams/x%2F@%2Fy.rsc', '/api/v1/@'];
  const forms = PLACES.flatMap((place) => DOTS.flatMap((dots) => SUFFIXES.map((suffix) => place.replace('@', dots + suffix))));

  it('goes to the front page, in every form with a dot segment or one that a stripped suffix would leave', () => {
    expect(forms.length).toBeGreaterThan(900);
    // One dot with an encoded or a foreign ending is a name, like `.well-known`; no step makes it a dot segment (below).
    const odd = forms.filter((f) => stripped(f).some(hasDots));
    expect(odd.length).toBeGreaterThan(300);
    expect(odd.filter((f) => !leaves(f))).toEqual([]);
    for (const path of ['/seed-grupy/teams/...rsc', '/x/teams/%2e%2e.prefetch.rsc', '/x/teams/...rsc.prefetch.rsc', '/pdl/teams/..rsc', '/x/%252e%252e/teams', '/x/teams/a%255c..%255cb']) expect(leaves(path), path).toBe(true);
  });

  it('is never made by a rewrite, were the redirects not there', () => {
    for (const config of [local, forwarding, on({ LEGACY_SLUGS: 'pdl' })]) expect(forms.filter((f) => !hasDots(f)).filter((f) => steps(f, config).some(hasDots))).toEqual([]);
  });

  it('is a file or a page beside the tournaments spelled with an encoded letter, which would be stored as it', () => {
    for (const path of ['/icon%2Epng', '/%69con.png', '/robots%2etxt', '/sitemap%2Exml.rsc', '/%63reator', '/%35%30%30', '/%5Fnot-found', '/%2e%2ewell']) expect(leaves(path), path).toBe(true);
  });

  it('leaves every real address alone, those of a client navigation too', () => {
    const real = [...PLATFORM_PAGES.map((page) => `/pdl-s2${page.replace(/\[[A-Za-z]+\]/g, 'bociarnia-2_x')}`), '/', '/pdl-s2/teams/2f2hIwdITgZW7UjwmGQY', '/pdl-s2/teams/a%20b', '/pdl-s2/teams/%62ociarnia',
      '/pdl-s2/schedule/2026-06-22', '/pdl-s2/rules/2.7.2', '/pdl-s2/(.)matches/x', '/.well-known/assetlinks.json', '/pdl-s2/teams/%2ea', '/icon.png', '/robots.txt', '/fonts/geist/Geist-Variable-latin.woff2', '/_next/static/chunks/app/%5BtournamentSlug%5D/page-1.js',
      '/_next/static/chunks/app/%5BtournamentSlug%5D/(site)/%40sheet/(.)matches/page.js', '/za%C5%BC%C3%B3%C5%82%C4%87', '/api/v1/stats/section'];
    for (const path of real) for (const suffix of ['', '.rsc', '.prefetch.rsc']) expect(leaves(`${path === '/' && suffix ? '/index' : path}${suffix}`), path + suffix).toBe(false);
    for (const path of real.filter((p) => !p.includes('.'))) expect(steps(`${path === '/' ? '/index' : path}.rsc`, local).at(-1), path).toBe(path === '/' ? '/index' : path);
  });
});
