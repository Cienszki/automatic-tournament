// Every address of a tournament's public site, as data (NAVIGATION.md section 3). Pure: no React, no
// tournament. Ported from the prototype's `_shared/places.ts` (never imported from it).
//
//   parsePath('/teams/psy/players/doge')  ->  { kind: 'player', team: 'psy', id: 'doge' }
//   pathOf({ kind: 'stats-page', id: 'rekordy' })  ->  '/stats/records'
//
// A path here is what follows the tournament's slug (`/teams`; '' is Start); `tournamentHref` puts
// the slug, or one day the organizer's own domain, in front. What the prototype got wrong is not
// copied: no Polish step keys (`r2`, `k3`), no pages for search, sign-in, notifications or other
// editions (NAVIGATION.md section 3, "No pages of their own").

export type Place =
  | { kind: 'start' }
  | { kind: 'tables' }
  | { kind: 'group'; id: string }
  | { kind: 'bracket' }
  | { kind: 'swiss' }
  | { kind: 'lan' }
  | { kind: 'schedule'; step?: string }
  | { kind: 'match'; id: string }
  | { kind: 'teams' }
  | { kind: 'team'; id: string }
  | { kind: 'player'; team: string; id: string }
  | { kind: 'stats' }
  | { kind: 'stats-advanced' }
  | { kind: 'stats-page'; id: string }
  | { kind: 'prep'; pair?: [string, string] }
  | { kind: 'pickem' }
  | { kind: 'fantasy' }
  | { kind: 'cards' }
  | { kind: 'card-game' }
  | { kind: 'card-duel'; id: string }
  | { kind: 'my-team' }
  | { kind: 'caster' }
  | { kind: 'rules'; section?: string }
  | { kind: 'prizes' }
  | { kind: 'privacy' }
  | { kind: 'account'; tab?: string }
  | { kind: 'admin' }
  | { kind: 'unknown'; path: string };

export type PlaceKind = Place['kind'];

/**
 * Stats pages: the catalogue's id (src/components/stats-hub/catalog.ts) and its word in the address.
 * The test checks that every page of the catalogue has one, and no other.
 */
export const STATS_PATHS: Readonly<Record<string, string>> = {
  rankingi: 'rankings', rekordy: 'records', liderzy: 'leaders', bohaterowie: 'heroes', 'druzyna-tygodnia': 'team-of-the-week',
  osiagniecia: 'achievements', elo: 'elo', dotadle: 'dotadle', 'kto-to': 'who-is-it', 'wyzej-nizej': 'higher-lower', dossier: 'dossier',
  gielda: 'stocks', tiery: 'tiers', blizniacy: 'twins', wyscig: 'race', odciski: 'fingerprints', kolekcja: 'collection', draft: 'draft',
  meta: 'meta', konstelacja: 'constellation', historie: 'stories', kronika: 'chronicle', laboratorium: 'lab',
};
const STATS_IDS: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(STATS_PATHS).map(([id, word]) => [word, id]));

/** The stats pages of Przegląd (the catalogue's groups `main` and `play`); the others are Zaawansowane's. */
export const STATS_OVERVIEW_IDS: readonly string[] = ['rankingi', 'rekordy', 'liderzy', 'bohaterowie', 'druzyna-tygodnia', 'osiagniecia', 'elo', 'dotadle', 'kto-to', 'wyzej-nizej'];

/**
 * A step of Terminarz, named in English (NAVIGATION.md section 3): `round-2`, `matchday-3`,
 * `round-1-matchday-3` (a league with two legs), `playoffs`, `playoffs-2`, `lan`, a day `2026-06-22`.
 */
export const STEP = /^(?:round-[1-9]\d*(?:-matchday-[1-9]\d*)?|matchday-[1-9]\d*|playoffs(?:-[1-9]\d*)?|lan|\d{4}-\d{2}-\d{2})$/;

/**
 * An id in an address: a readable slug (`psy-vs-puck-it`, `semifinal-1`) or a platform or imported
 * id (`2f2hIwdITgZW7UjwmGQY`). No dot, so a file's extension or `.rsc` is never part of it.
 */
export const ID = /^[A-Za-z0-9_-]{1,128}$/;

const SINGLE: Readonly<Record<string, Place>> = {
  tables: { kind: 'tables' }, bracket: { kind: 'bracket' }, swiss: { kind: 'swiss' }, lan: { kind: 'lan' },
  pickem: { kind: 'pickem' }, fantasy: { kind: 'fantasy' }, 'my-team': { kind: 'my-team' }, caster: { kind: 'caster' },
  prizes: { kind: 'prizes' }, privacy: { kind: 'privacy' }, admin: { kind: 'admin' },
};
const SINGLE_PATH = Object.fromEntries(Object.entries(SINGLE).map(([word, p]) => [p.kind, word])) as Partial<Record<PlaceKind, string>>;

const decode = (part: string) => { try { return decodeURIComponent(part); } catch { return part; } };
const isId = (s: string | undefined): s is string => !!s && ID.test(s);

function teamsPlace(s: string[], unknown: Place): Place {
  const [, team, third, player] = s;
  if (s.length === 1) return { kind: 'teams' };
  if (s.length === 2 && isId(team)) return { kind: 'team', id: team };
  return s.length === 4 && third === 'players' && isId(team) && isId(player) ? { kind: 'player', team, id: player } : unknown;
}

function statsPlace(s: string[], unknown: Place): Place {
  if (s.length === 1) return { kind: 'stats' };
  if (s.length !== 2) return unknown;
  if (s[1] === 'advanced') return { kind: 'stats-advanced' };
  return STATS_IDS[s[1]] ? { kind: 'stats-page', id: STATS_IDS[s[1]] } : unknown;
}

function cardsPlace(s: string[], unknown: Place): Place {
  if (s.length === 1) return { kind: 'cards' };
  if (s.length === 2 && s[1] === 'game') return { kind: 'card-game' };
  return s.length === 3 && s[1] === 'duel' && isId(s[2]) ? { kind: 'card-duel', id: s[2] } : unknown;
}

/** The parts of a path after the slug, already split. */
export function placeOfSegments(segments: readonly string[]): Place {
  const s = segments.map(decode).filter(Boolean);
  const unknown: Place = { kind: 'unknown', path: s.join('/') };
  const [first, second, third] = s;
  if (!first) return { kind: 'start' };
  if (s.length === 1 && SINGLE[first]) return SINGLE[first];
  switch (first) {
    case 'tables': return s.length === 2 && isId(second) ? { kind: 'group', id: second } : unknown;
    case 'schedule': return s.length === 1 ? { kind: 'schedule' } : s.length === 2 && STEP.test(second) ? { kind: 'schedule', step: second } : unknown;
    case 'matches': return s.length === 2 && isId(second) ? { kind: 'match', id: second } : unknown;
    case 'teams': return teamsPlace(s, unknown);
    case 'stats': return statsPlace(s, unknown);
    case 'prep': return s.length === 1 ? { kind: 'prep' } : s.length === 3 && isId(second) && isId(third) ? { kind: 'prep', pair: [second, third] } : unknown;
    case 'cards': return cardsPlace(s, unknown);
    case 'rules': return s.length === 1 ? { kind: 'rules' } : s.length === 2 && isId(second) ? { kind: 'rules', section: second } : unknown;
    case 'account': return s.length === 1 ? { kind: 'account' } : s.length === 2 && isId(second) ? { kind: 'account', tab: second } : unknown;
    default: return unknown;
  }
}

/** A path after the slug (`/teams/psy`), with or without its query. */
export function parsePath(path: string): Place {
  return placeOfSegments(path.split(/[?#]/)[0].split('/'));
}

const enc = encodeURIComponent;

/** The path after the slug; '' for Start. */
export function pathOf(place: Place): string {
  switch (place.kind) {
    case 'start': return '';
    case 'group': return `/tables/${enc(place.id)}`;
    case 'schedule': return place.step ? `/schedule/${enc(place.step)}` : '/schedule';
    case 'match': return `/matches/${enc(place.id)}`;
    case 'teams': return '/teams';
    case 'team': return `/teams/${enc(place.id)}`;
    case 'player': return `/teams/${enc(place.team)}/players/${enc(place.id)}`;
    case 'stats': return '/stats';
    case 'stats-advanced': return '/stats/advanced';
    case 'stats-page': return `/stats/${STATS_PATHS[place.id] ?? enc(place.id)}`;
    case 'prep': return place.pair ? `/prep/${place.pair.map(enc).join('/')}` : '/prep';
    case 'cards': return '/cards';
    case 'card-game': return '/cards/game';
    case 'card-duel': return `/cards/duel/${enc(place.id)}`;
    case 'rules': return place.section ? `/rules/${enc(place.section)}` : '/rules';
    case 'account': return place.tab ? `/account/${enc(place.tab)}` : '/account';
    case 'unknown': return `/${place.path}`;
    default: return `/${SINGLE_PATH[place.kind] ?? ''}`;
  }
}

/** What Escape goes up to (the table's last column in NAVIGATION.md section 3); null on Start. */
export function parentOf(place: Place): Place | null {
  switch (place.kind) {
    case 'start': return null;
    case 'group': case 'bracket': case 'swiss': case 'lan': return { kind: 'tables' };
    case 'schedule': return place.step ? { kind: 'schedule' } : { kind: 'start' };
    case 'match': return { kind: 'schedule' };
    case 'team': return { kind: 'teams' };
    case 'player': return { kind: 'team', id: place.team };
    case 'stats-advanced': return { kind: 'stats' };
    case 'stats-page': return STATS_OVERVIEW_IDS.includes(place.id) ? { kind: 'stats' } : { kind: 'stats-advanced' };
    case 'prep': return place.pair ? { kind: 'prep' } : { kind: 'stats' };
    case 'card-game': case 'card-duel': return { kind: 'cards' };
    case 'rules': return place.section ? { kind: 'rules' } : { kind: 'start' };
    case 'account': return place.tab ? { kind: 'account' } : { kind: 'start' };
    case 'admin': return null;
    default: return { kind: 'start' };
  }
}

/**
 * A thing of one edition: a group, a step of its schedule, a match, a team, a player. The next edition has
 * no such page, so an old edition that sends its visitors on keeps these addresses to itself.
 */
export const isOfOneEdition = (place: Place): boolean =>
  (place.kind === 'schedule' ? place.step !== undefined : ['group', 'match', 'team', 'player'].includes(place.kind));

/** How deep a place is: 0 Start, 1 a section, 2 a thing in it, 3 a player. */
export function depthOf(place: Place): number {
  const parent = parentOf(place);
  return parent ? depthOf(parent) + 1 : 0;
}

export const samePlace = (a: Place, b: Place): boolean => pathOf(a) === pathOf(b);
