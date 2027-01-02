// Which requests the new platform serves and which go to the old site (ADR-15), as config
// rewrites. Plain JavaScript on purpose: next.config.mjs imports it, and the config cannot load
// TypeScript. No address of a real deployment is written here; each environment sets its own
// (docs/DEV_SETUP.md):
//
//   PLATFORM_ROUTING  `on` switches the rules on. Anything else, or unset: no rewrite exists and
//                     the middleware does what it did before WP-06, so a build of this branch for
//                     the old hosting serves the old pages.
//   LEGACY_ORIGIN     the old site's address. Unset: nothing is forwarded, and what the platform
//                     does not serve falls to the old pages in this app (local runs).
//   LEGACY_SLUGS      comma-separated slugs of the tournaments the old site still serves. They are
//                     forwarded whole, even when they are also in the new database (a mirror).
//
// All three are read when the app is built, never at run time: changing one on a deployment does
// nothing until it is rebuilt, and a malformed value fails the build, not every request.
//
// Why rewrites and not the middleware: the middleware would have to run on every request (its
// matcher cannot depend on a variable), and under `next start` a page reached through a
// middleware rewrite is never static, while one reached through a config rewrite is. Why a list of
// the old site's slugs and not a lookup of the new database: docs/overhaul/spikes/WP-06.md, "How
// the middleware knows which slugs are new".

import { toOrigin } from '../origins/config.mjs';

/**
 * Tournament pages the new platform renders, as the path after the slug, written like their folder:
 * the moved pages in src/app/[tournamentSlug] (outside its `(legacy)` group) and the tournament's
 * preview image, and the old addresses this app answers itself (`/groups`). '' is the tournament's own
 * address, Start (WP-10). WP-09 adds each page it moves. A moved page keeps its address; it is simply not forwarded. A `[parameter]` stands for one id (ID_PATTERN).
 *
 * `/cards` and `/karty` are here before WP-40 moves them: on the old site they lead to its one-page home
 * (`?view=cards`), which leads here and on to `/cards`, so forwarding them would never end. The page is this
 * app's (legacy)/cards; its data still comes from the old site's /api/cards. A duel is still forwarded.
 */
export const PLATFORM_PAGES = [
  '', '/teams', '/teams/[teamId]', '/teams/[teamId]/players/[playerId]', '/team/[teamId]', '/team/[teamId]/[playerId]', '/schedule', '/schedule/[step]',
  '/matches/[matchId]', '/match/[matchId]', '/tables', '/tables/[group]', '/bracket', '/swiss', '/lan', '/rules', '/rules/[section]', '/prizes', '/privacy',
  '/stats', '/stats/[page]', '/rankings', '/prep', '/prep/[team]/[rival]', '/cards', '/karty',
  '/groups', '/divisions', '/divisions/[divisionId]', '/playoffs', '/opengraph-image',
];

/**
 * The value of a `[parameter]` of a moved page: an id of this platform or of an imported tournament.
 * It has no dot, so the `.rsc` suffix of a client navigation and a file's extension never belong to
 * it, and no slash, so a page below it is not moved by accident.
 */
const ID_PATTERN = '[A-Za-z0-9_-]+';
const PARAMETER = /\[([A-Za-z]+)\]/g;

/**
 * First path parts that are never a tournament (also reserved in src/lib/reserved-slugs.ts).
 * `platform` stays reserved although nothing lives under /platform since WP-08.
 */
export const NOT_SLUGS = ['api', 'platform', 'prototype', '_next'];

/**
 * Pages beside the tournaments, at one word like a tournament's own address (src/app's folders; the test
 * walks them). They have not moved: never a tournament's Start, still forwarded.
 */
export const PAGES_BESIDE = ['creator', 'organizer'];

/** The slug rule of app.tournaments. */
export const SLUG_PATTERN = '[a-z0-9][a-z0-9-]{0,62}';
const SLUG = new RegExp(`^${SLUG_PATTERN}$`);

/**
 * Paths of the new app that are never forwarded: its internal pages, its API (`/api/v1/...`, the
 * versioned public API, and `/api/platform/...`), prototypes, assets. Each entry reserves every path
 * under it, so the old site must never add a route under `/api/v1` while forwarding is on (it has none).
 */
const OWN = ['platform', 'prototype', '_next', 'api/platform', 'api/v1'];

/** Files of this build, served as they are (`.rsc` is a client navigation, not a file). */
const FILE_EXTENSIONS = 'png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|otf|mp4|webm|txt|xml|json|webmanifest|js|mjs|css|map';

/**
 * @typedef {{ enabled: boolean, legacyOrigin: string | null, legacySlugs: ReadonlySet<string> }} RoutingConfig
 * @typedef {{ source: string, destination: string }} Rewrite
 */

/**
 * @param {Record<string, string | undefined>} env
 * @returns {RoutingConfig}
 */
export function readRoutingConfig(env) {
  const enabled = (env.PLATFORM_ROUTING ?? '').trim().toLowerCase() === 'on';
  const rawOrigin = (env.LEGACY_ORIGIN ?? '').trim();
  const legacyOrigin = rawOrigin ? toOrigin(rawOrigin) : null;
  if (enabled && rawOrigin && !legacyOrigin) throw new Error('LEGACY_ORIGIN is not an http(s) address');
  /** @type {Set<string>} */
  const legacySlugs = new Set();
  for (const part of (env.LEGACY_SLUGS ?? '').split(',')) {
    const slug = part.trim().toLowerCase();
    if (!slug) continue;
    if (enabled && !SLUG.test(slug)) throw new Error(`LEGACY_SLUGS: ${JSON.stringify(slug)} is not a slug`);
    legacySlugs.add(slug);
  }
  return { enabled, legacyOrigin, legacySlugs };
}

/** The slug parameter of a moved page: not a reserved word and not on the old-site list, and for Start ('') no other page either. */
function newSlug(config, page) {
  const excluded = [...NOT_SLUGS, ...(page === '' ? PAGES_BESIDE : []), ...config.legacySlugs].join('|');
  // "Not one of these words, unless more slug characters follow": `$` would mean the end of the
  // whole path here, not of the slug, since the page follows the parameter.
  return `(?!(?:${excluded})(?![a-z0-9-]))${SLUG_PATTERN}`;
}

const RSC_SUFFIXES = ['\\.prefetch\\.rsc', '\\.rsc', ''];
const MAYBE_RSC = '(?:\\.prefetch\\.rsc|\\.rsc)?';

/**
 * The source patterns of the moved pages: /<slug>/<page>, with and without the `.rsc` suffix that
 * client navigations carry when they come through the community site.
 * @param {RoutingConfig} config
 */
function platformSources(config) {
  return PLATFORM_PAGES.flatMap((page) => RSC_SUFFIXES.map((suffix) => ({
    source: `/:tournamentSlug(${newSlug(config, page)})${page.replace(PARAMETER, `:$1(${ID_PATTERN})`)}${suffix}`,
  })));
}

/** Everything that is not the new app's own, not one of its files and not a moved page. */
function forwardedPath(config) {
  const pages = PLATFORM_PAGES.filter(Boolean).map((page) => page.replace(PARAMETER, ID_PATTERN)).join('|');
  const start = PLATFORM_PAGES.includes('') ? `(?!${newSlug(config, '')}${MAYBE_RSC}$)` : '';
  const moved = `${start}(?!${newSlug(config)}(?:${pages})${MAYBE_RSC}$)`;
  return `/:path((?!(?:${OWN.join('|')})(?:/|$))${moved}(?!.*\\.(?:${FILE_EXTENSIONS})$).+)`;
}

/**
 * The rewrites run before the app's own pages (`beforeFiles`), in this order, empty when routing
 * is off. Next applies every one that matches, one after another, to the rewritten path.
 *   1. With LEGACY_ORIGIN: the home page and every other path that is not the new app's own, not a
 *      file and not a moved page of a tournament off the old-site list, to the old site, with its
 *      query. That is old-site tournaments, pages not moved yet, the old /api/ routes. A client
 *      navigation keeps its `.rsc` suffix, which the old site strips.
 *   2. The `.rsc` suffix off every path left, as src/middleware.ts does with routing off. A moved
 *      page is then served by src/app/[tournamentSlug] at its own address. Not where it would leave
 *      a dot segment (`oddAddressRedirects` below).
 * @param {RoutingConfig} config
 * @returns {Rewrite[]}
 */
export function platformRewrites(config) {
  if (!config.enabled) return [];
  const forward = config.legacyOrigin
    ? [
      { source: '/', destination: `${config.legacyOrigin}/` },
      { source: forwardedPath(config), destination: `${config.legacyOrigin}/:path` },
    ]
    : [];
  return [
    ...forward,
    { source: `/:path(${notDotsBefore('\\.prefetch\\.rsc')}.+)\\.prefetch\\.rsc`, destination: '/:path' },
    { source: `/:path(${notDotsBefore('\\.rsc')}.+)\\.rsc`, destination: '/:path' },
  ];
}

/**
 * The fallback rewrite to the old site: a path this build has no page, route or file for, above
 * all the old site's own /_next/ files, which its pages load through us once they are forwarded.
 * @param {RoutingConfig} config
 * @returns {Rewrite[]}
 */
export function legacyFallbackRewrites(config) {
  if (!config.enabled || !config.legacyOrigin) return [];
  return [{ source: '/:path*', destination: `${config.legacyOrigin}/:path*` }];
}

// -- Addresses that Next would store as another one -------------------------------------------------
//
// Next 15.5 finds a page by the address as it came and stores the answer under the address worked out as a
// browser does it: letters decoded, `..` followed, and `%2e` is a dot. `/pdl-s2/teams/..` is a team called
// "..", whose 404 was stored as `/pdl-s2`, for everyone; `/icon%2epng` a tournament, stored as `/icon.png`.
// Nothing here relies on a list of endings: an ending starts with a dot, so what is left when one is taken
// off can only be a dot segment where the segment was `.` or began with two dots. Those go, all of them.

/** A dot, and what parts one segment from the next, also encoded, once or more often: a proxy may decode once. */
const DOT = '(?:\\.|%(?:25)*2[eE])';
const SEPARATOR = '(?:/|\\\\|%(?:25)*(?:2[fF]|5[cC]))';
/** A letter, a digit, or one of `-._~` written as `%xx`. No browser writes them so, and no link of ours. */
const ENCODED_PLAIN = '%(?:2[dDeE]|3[0-9]|[46][1-9a-fA-F]|[57][0-9aA]|5[fF]|7[eE])';

/**
 * To the front page, before any rewrite: an address with a segment that is a dot or begins with two, and an
 * address of one word with an encoded plain letter (only there does a page with a parameter, the
 * tournament's, stand beside files and pages with a name).
 * @returns {{ source: string, destination: string, permanent: boolean }[]}
 */
export function oddAddressRedirects() {
  return [`(?:.*${SEPARATOR})?${DOT}(?:${DOT}.*|${SEPARATOR}.*)?`, `[^/]*${ENCODED_PLAIN}[^/]*`]
    .map((odd) => ({ source: `/:path(${odd})`, destination: '/', permanent: false }));
}

/** "Not one whose last segment is only dots before the suffix": taking it off would make a dot segment. */
const notDotsBefore = (/** @type {string} */ suffix) => `(?!(?:.*${SEPARATOR})?${DOT}{1,2}${suffix}$)`;
const DOTS_AT_THE_END = new RegExp(`(?:^|${SEPARATOR})${DOT}{1,2}$`);

/**
 * An address without the suffix of a client navigation, for src/middleware.ts; null where a dot segment
 * would be left. Next has taken `.rsc` off by then, so of `.prefetch.rsc` the first half is left. The
 * redirects have sent the dot segments away already; this keeps the middleware safe without them.
 * @param {string} pathname
 * @returns {string | null}
 */
export function withoutRscSuffix(pathname) {
  const path = pathname.replace(/(?:\.prefetch)?(?:\.rsc)?$/, '') || '/';
  return DOTS_AT_THE_END.test(path) ? null : path;
}

/**
 * `x-platform-route: platform` on the moved pages, for the WP-06 measurements. Forwards carry no
 * mark: a header rule matches the original path, where the forward's pattern also matches a moved
 * page. They are told apart by their content (scripts/measure/forwarding.ts).
 * @param {RoutingConfig} config
 * @returns {{ source: string, headers: { key: string, value: string }[] }[]}
 */
export function routingHeaders(config) {
  if (!config.enabled) return [];
  return platformSources(config).map(({ source }) => ({ source, headers: [{ key: 'x-platform-route', value: 'platform' }] }));
}
