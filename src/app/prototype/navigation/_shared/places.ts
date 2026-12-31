// Every address of a tournament's public site, as data. Pure: no React, no tournament.
//
//   parsePath('/teams/psy/players/doge')  ->  { kind: 'player', team: 'psy', id: 'doge' }
//   pathOf({ kind: 'stats-page', id: 'rekordy' })  ->  '/stats/records'
//
// Ids in a place are readable slugs (or the real ids: both resolve, see resolve.ts). What a place
// is called and what stands beside it depends on the tournament, so titleOf and siblingsOf live in
// resolve.ts.

export const ACCOUNT_TABS = ['profile', 'matches', 'roster', 'availability', 'register', 'team'] as const;
export type AccountTab = (typeof ACCOUNT_TABS)[number];

export type Place =
  | { kind: 'start' }
  | { kind: 'tables' }
  | { kind: 'group'; id: string }
  | { kind: 'bracket' }
  | { kind: 'swiss' }
  | { kind: 'lan' }
  | { kind: 'schedule'; unit?: string }
  | { kind: 'match'; id: string }
  | { kind: 'teams' }
  | { kind: 'team'; id: string }
  | { kind: 'player'; team: string; id: string }
  | { kind: 'stats' }
  | { kind: 'stats-page'; id: string }
  | { kind: 'prep'; pair?: [string, string] }
  | { kind: 'cards' }
  | { kind: 'card-game' }
  | { kind: 'pickem' }
  | { kind: 'fantasy' }
  | { kind: 'rules'; section?: string }
  | { kind: 'prizes' }
  | { kind: 'privacy' }
  | { kind: 'account'; tab: AccountTab }
  | { kind: 'signin' }
  | { kind: 'notifications' }
  | { kind: 'caster' }
  | { kind: 'admin' }
  | { kind: 'editions' }
  | { kind: 'unknown'; path: string };

export type PlaceKind = Place['kind'];

/** Where the prototype lives; everything after it is a place's path. */
export const BASE = '/prototype/navigation';

/** Stats pages: the catalogue's id (src/components/stats-hub/catalog.ts) and its word in the address. */
export const STATS_PATHS: Record<string, string> = {
  rankingi: 'rankings', rekordy: 'records', liderzy: 'leaders', bohaterowie: 'heroes', 'druzyna-tygodnia': 'team-of-the-week',
  osiagniecia: 'achievements', elo: 'elo', dotadle: 'dotadle', 'kto-to': 'who-is-it', 'wyzej-nizej': 'higher-lower', dossier: 'dossier',
  gielda: 'stocks', tiery: 'tiers', blizniacy: 'twins', wyscig: 'race', odciski: 'fingerprints', kolekcja: 'collection', draft: 'draft',
  meta: 'meta', konstelacja: 'constellation', historie: 'stories', kronika: 'chronicle', laboratorium: 'lab',
  // The quick games of design round 10 (catalog.ts).
  gry: 'games', pary: 'pairs', polaczenia: 'connections', slowko: 'word', zblizenie: 'close-up', kolejnosc: 'order', krata: 'grid',
  'kto-wygral': 'who-won', awans: 'promotion', miny: 'mines', 'last-hit': 'last-hit',
};
const STATS_IDS = Object.fromEntries(Object.entries(STATS_PATHS).map(([id, word]) => [word, id]));

/** The stats pages of the overview (main and play); the others are reached from the selectors. */
export const STATS_OVERVIEW_IDS = ['rankingi', 'rekordy', 'liderzy', 'bohaterowie', 'druzyna-tygodnia', 'osiagniecia', 'elo', 'dotadle', 'kto-to', 'wyzej-nizej', 'gry', 'pary', 'polaczenia', 'slowko', 'zblizenie', 'kolejnosc', 'krata', 'kto-wygral', 'awans', 'miny', 'last-hit'];

const SINGLE: Record<string, Place> = {
  tables: { kind: 'tables' }, bracket: { kind: 'bracket' }, swiss: { kind: 'swiss' }, lan: { kind: 'lan' }, pickem: { kind: 'pickem' },
  fantasy: { kind: 'fantasy' }, prizes: { kind: 'prizes' }, privacy: { kind: 'privacy' }, 'sign-in': { kind: 'signin' },
  notifications: { kind: 'notifications' }, caster: { kind: 'caster' }, admin: { kind: 'admin' }, editions: { kind: 'editions' },
};
const SINGLE_PATH = Object.fromEntries(Object.entries(SINGLE).map(([word, p]) => [p.kind, word])) as Partial<Record<PlaceKind, string>>;

const decode = (part: string) => { try { return decodeURIComponent(part); } catch { return part; } };

/** Segments after BASE, already split (`params.path`). */
export function placeOfSegments(segments: readonly string[]): Place {
  const s = segments.map(decode).filter(Boolean);
  const unknown: Place = { kind: 'unknown', path: s.join('/') };
  const [first, second, third, fourth] = s;
  if (!first) return { kind: 'start' };
  if (s.length === 1 && SINGLE[first]) return SINGLE[first];
  switch (first) {
    case 'tables': return s.length === 2 ? { kind: 'group', id: second } : unknown;
    case 'schedule': return s.length === 1 ? { kind: 'schedule' } : s.length === 2 ? { kind: 'schedule', unit: second } : unknown;
    case 'matches': return s.length === 1 ? { kind: 'schedule' } : s.length === 2 ? { kind: 'match', id: second } : unknown;
    case 'teams':
      if (s.length === 1) return { kind: 'teams' };
      if (s.length === 2) return { kind: 'team', id: second };
      return s.length === 4 && third === 'players' ? { kind: 'player', team: second, id: fourth } : unknown;
    case 'stats':
      if (s.length === 1) return { kind: 'stats' };
      if (s.length !== 2) return unknown;
      if (second === 'advanced') return { kind: 'stats' }; // an old address: the selectors on top took its place
      return STATS_IDS[second] ? { kind: 'stats-page', id: STATS_IDS[second] } : unknown;
    case 'prep': return s.length === 1 ? { kind: 'prep' } : s.length === 3 ? { kind: 'prep', pair: [second, third] } : unknown;
    case 'cards': return s.length === 1 ? { kind: 'cards' } : s.length === 2 && second === 'game' ? { kind: 'card-game' } : unknown;
    case 'rules': return s.length === 1 ? { kind: 'rules' } : s.length === 2 ? { kind: 'rules', section: second } : unknown;
    case 'account': {
      if (s.length === 1) return { kind: 'account', tab: 'profile' };
      const tab = ACCOUNT_TABS.find((t) => t === second);
      return s.length === 2 && tab ? { kind: 'account', tab } : unknown;
    }
    default: return unknown;
  }
}

/** A path with or without BASE in front (`/prototype/navigation/teams` or `/teams`). */
export function parsePath(pathname: string): Place {
  const path = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  return placeOfSegments(path.split('/'));
}

const enc = encodeURIComponent;

/** The path after BASE; '' for Start. */
export function pathOf(place: Place): string {
  switch (place.kind) {
    case 'start': return '';
    case 'group': return `/tables/${enc(place.id)}`;
    case 'schedule': return place.unit ? `/schedule/${enc(place.unit)}` : '/schedule';
    case 'match': return `/matches/${enc(place.id)}`;
    case 'teams': return '/teams';
    case 'team': return `/teams/${enc(place.id)}`;
    case 'player': return `/teams/${enc(place.team)}/players/${enc(place.id)}`;
    case 'stats': return '/stats';
    case 'stats-page': return `/stats/${STATS_PATHS[place.id] ?? enc(place.id)}`;
    case 'prep': return place.pair ? `/prep/${place.pair.map(enc).join('/')}` : '/prep';
    case 'cards': return '/cards';
    case 'card-game': return '/cards/game';
    case 'rules': return place.section ? `/rules/${enc(place.section)}` : '/rules';
    case 'account': return place.tab === 'profile' ? '/account' : `/account/${place.tab}`;
    case 'unknown': return `/${place.path}`;
    default: return `/${SINGLE_PATH[place.kind] ?? ''}`;
  }
}

/** What Escape goes up to; null on Start. */
export function parentOf(place: Place): Place | null {
  switch (place.kind) {
    case 'start': return null;
    case 'group': case 'bracket': case 'swiss': case 'lan': return { kind: 'tables' };
    case 'schedule': return place.unit ? { kind: 'schedule' } : { kind: 'start' };
    case 'match': return { kind: 'schedule' };
    case 'team': return { kind: 'teams' };
    case 'player': return { kind: 'team', id: place.team };
    case 'stats-page': return { kind: 'stats' };
    case 'prep': return place.pair ? { kind: 'prep' } : { kind: 'stats' };
    case 'card-game': return { kind: 'cards' };
    case 'rules': return place.section ? { kind: 'rules' } : { kind: 'start' };
    case 'account': return place.tab === 'profile' ? { kind: 'start' } : { kind: 'account', tab: 'profile' };
    default: return { kind: 'start' };
  }
}

/** How deep a place is: 0 Start, 1 a section, 2 a thing in it, 3 a player. */
export function depthOf(place: Place): number {
  const parent = parentOf(place);
  return parent ? depthOf(parent) + 1 : 0;
}

/** The section a place belongs to: what a menu marks as current. */
export type Section = 'start' | 'tables' | 'schedule' | 'teams' | 'stats' | 'cards' | 'pickem' | 'fantasy' | 'rules' | 'prizes' | 'privacy' | 'account' | 'notifications' | 'caster' | 'admin' | 'editions' | 'unknown';
export function sectionOf(place: Place): Section {
  switch (place.kind) {
    case 'group': case 'bracket': case 'swiss': case 'lan': return 'tables';
    case 'match': return 'schedule';
    case 'team': case 'player': return 'teams';
    case 'stats-page': case 'prep': return 'stats';
    case 'card-game': return 'cards';
    case 'signin': return 'account';
    default: return place.kind;
  }
}

export const samePlace = (a: Place, b: Place): boolean => pathOf(a) === pathOf(b);
