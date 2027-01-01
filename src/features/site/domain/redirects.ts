// Old addresses and today's stand-ins, in one place (NAVIGATION.md section 3, "Old addresses keep
// working"; ROADMAP WP-09 "Until a place's package lands, its word opens today's page for it").
//
//   - `BUILT`: the places whose page stands in the new frame now. Each later package adds its own.
//   - `pathNow(place)`: where a place's address leads today: its own page when it is built, else the
//     old page or the old one-page home's section that shows it (`?view=…`).
//   - `oldHomeRedirect(query)`: where an old address of the one-page home (`?view=…&group=…&team=…
//     &sv=…`) goes: the place that replaces it when that place is built, else null (it stays on the
//     home page's section until that place's package lands).
// Pure; the middleware calls it.

import { ID, parsePath, pathOf, STATS_PATHS, type Place, type PlaceKind } from './places';

/**
 * The places with a page of their own in the frame (`src/app/[tournamentSlug]/(site)`): Terminarz
 * with its steps, a match (its window over the page it was opened from), Tabela with its groups, chart,
 * LAN and bracket, Drużyny with every team and player, Statystyki with its pages, Przygotowanie do meczu, Regulamin with its sections, Nagrody and
 * Prywatność.
 */
export function isBuilt(place: Place): boolean {
  switch (place.kind) {
    case 'schedule': case 'match': case 'teams': case 'team': case 'player': return true;
    case 'tables': case 'group': case 'bracket': case 'swiss': case 'lan': return true;
    case 'stats': case 'stats-page': case 'prep': return true;
    case 'rules': case 'prizes': case 'privacy': return true;
    default: return false;
  }
}

/** The kinds of place that have a page in the frame in some form. */
export const BUILT_KINDS: readonly PlaceKind[] = ['schedule', 'match', 'teams', 'team', 'player', 'tables', 'group', 'bracket', 'swiss', 'lan', 'stats', 'stats-page', 'prep', 'rules', 'prizes', 'privacy'];

const view = (key: string) => `?view=${key}`;

/** Today's address of a place that has no page of its own yet (after the slug, with its query). */
function standIn(place: Place): string {
  switch (place.kind) {
    case 'start': return '';
    case 'pickem': return view('pickem');
    case 'cards': case 'card-game': return view('cards');
    // The old account has no sub-pages: a tab opens the page.
    case 'account': return pathOf({ kind: 'account' });
    // These old pages exist at their own addresses already.
    default: return pathOf(place);
  }
}

/** Where a place's address leads today (after the slug). */
export const pathNow = (place: Place): string => (isBuilt(place) ? pathOf(place) : standIn(place));

const teamPlace = (team: string | null): Place => (team && ID.test(team) ? { kind: 'team', id: team } : { kind: 'teams' });

/** A view of the old statistics by its id. */
function statsPlace(id: string | null): Place {
  if (id === 'przygotowanie') return { kind: 'prep' };
  return id && Object.hasOwn(STATS_PATHS, id) ? { kind: 'stats-page', id } : { kind: 'stats' };
}

/** The place an old address of the one-page home names, or null when it names none. */
export function oldHomePlace(query: URLSearchParams): Place | null {
  const key = query.get('view');
  const group = query.get('group');
  const team = query.get('team');
  const sub = query.get('sv');
  switch (key) {
    case 'start': return { kind: 'start' };
    case 'groups': return group ? { kind: 'group', id: group } : { kind: 'tables' };
    case 'playoffs': return { kind: 'bracket' };
    case 'schedule': return { kind: 'schedule' };
    // `team` is the team's id here.
    case 'teams': case 'team': return teamPlace(team);
    // A page that is gone (Zaawansowane, Wyścig) opens Przegląd.
    case 'stats': return statsPlace(sub);
    case 'rankings': return { kind: 'stats-page', id: 'rankingi' };
    case 'prep': return { kind: 'prep' };
    case 'cards': return { kind: 'cards' };
    case 'pickem': return { kind: 'pickem' };
    case 'my-team': return { kind: 'my-team' };
    default: return null;
  }
}

/**
 * The old home named a group by its id, and its playoffs whatever the tournament's format: these go
 * through the old addresses that look the tournament up (`/divisions/<id>`, `/playoffs`),
 * and on to the group's name and to the bracket, the LAN or the tables. A team it named by its id too.
 */
function oldPath(place: Place): string {
  switch (place.kind) {
    case 'group': return `/divisions/${encodeURIComponent(place.id)}`;
    case 'bracket': return '/playoffs';
    case 'team': return byId(place.id);
    default: return pathOf(place);
  }
}

/**
 * Where an old address of the one-page home goes, after the slug, or null when it stays where it is
 * (the home page draws that section until its place is built). `noredirect=1` (an old edition's
 * page asked for itself) is kept.
 */
export function oldHomeRedirect(query: URLSearchParams): string | null {
  const place = oldHomePlace(query);
  if (!place || !isBuilt(place)) return null;
  return keepingEdition(oldPath(place), query);
}

const keepingEdition = (path: string, query: URLSearchParams) => (query.get('noredirect') === '1' ? `${path}?noredirect=1` : path);

/**
 * The page that finds a team, and a player in it, by their ids and answers with their readable address
 * (`(site)/team`; a match's is `(site)/match`). It is apart from the readable ones, which are kept
 * between visits.
 */
const byId = (team: string, player?: string) => `/team/${[team, player].flatMap((id) => (id === undefined ? [] : [encodeURIComponent(id)])).join('/')}`;

/** An id of the old site: 20 letters and digits, some of them capitals. A readable name has no capitals. */
const OLD_ID = /^(?=.*[A-Z])[A-Za-z0-9]{20}$/;

/**
 * Where an old address that names something by its id goes, `path` being its part after the slug:
 * Drużyny with a team lit (`/teams?team=<id>`), a team, a player or a match (`/teams/<id>`,
 * `/teams/<id>/players/<id>`, `/matches/<id>`). Null for a readable address.
 */
export function oldIdRedirect(path: string, query: URLSearchParams): string | null {
  const place = parsePath(path);
  if (place.kind === 'match') return OLD_ID.test(place.id) ? keepingEdition(`/match/${place.id}`, query) : null;
  const lit = place.kind === 'teams' ? teamPlace(query.get('team')) : place;
  if (lit.kind === 'team' && (place.kind === 'teams' || OLD_ID.test(lit.id))) return keepingEdition(byId(lit.id), query);
  if (lit.kind === 'player' && (OLD_ID.test(lit.team) || OLD_ID.test(lit.id))) return keepingEdition(byId(lit.team, lit.id), query);
  return null;
}

/**
 * A place's address as a link: `base` is the tournament's own address from `tournamentHref` (its
 * slug, or '' on the organizer's own domain one day), `pathNow` the rest.
 */
export function hrefOf(base: string, place: Place): string {
  const path = pathNow(place);
  if (!path) return base || '/';
  return path.startsWith('?') ? `${base || '/'}${path}` : `${base}${path}`;
}
