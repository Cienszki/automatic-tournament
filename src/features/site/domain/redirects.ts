// Old addresses and today's stand-ins, in one place (NAVIGATION.md section 3, "Old addresses keep
// working"; ROADMAP WP-09 "Until a place's package lands, its word opens today's page for it").
//
//   - `BUILT`: the places whose page stands in the new frame now. Each later package adds its own.
//   - `pathNow(place)`: where a place's address leads today: its own page when it is built, else the
//     old page or the old one-page home's section that shows it (`?view=…`).
//   - `oldHomeRedirect(query)`: where an old address of the one-page home (`?view=…&group=…&team=…
//     &sv=…`) goes: the place that replaces it when that place is built, else null (it stays on the
//     home page's section until that place's package lands).
// Pure; the middleware and the team's old address call it.

import { pathOf, type Place, type PlaceKind } from './places';

/**
 * The places with a page of their own in the frame (`src/app/[tournamentSlug]/(site)`): Terminarz
 * with its steps, a match (its window over the page it was opened from), Tabela with its groups, chart,
 * LAN and bracket, and Drużyny (without a team page until WP-09e).
 */
export function isBuilt(place: Place): boolean {
  switch (place.kind) {
    case 'schedule': case 'match': case 'teams': case 'tables': case 'group': case 'bracket': case 'swiss': case 'lan': return true;
    default: return false;
  }
}

/** The kinds of place that have a page in the frame in some form. */
export const BUILT_KINDS: readonly PlaceKind[] = ['schedule', 'match', 'teams', 'tables', 'group', 'bracket', 'swiss', 'lan'];

const view = (key: string, extra: Record<string, string> = {}) => `?${new URLSearchParams({ view: key, ...extra }).toString()}`;

/** Today's address of a place that has no page of its own yet (after the slug, with its query). */
function standIn(place: Place): string {
  switch (place.kind) {
    case 'start': return '';
    // A team and a player open in Drużyny, the team lit.
    case 'teams': return view('teams');
    case 'team': case 'player': {
      const team = place.kind === 'team' ? place.id : place.team;
      return isBuilt({ kind: 'teams' }) ? `/teams?${new URLSearchParams({ team }).toString()}` : view('teams', { team });
    }
    case 'stats': case 'stats-advanced': return view('stats');
    case 'stats-page': return view('stats', { sv: place.id });
    case 'prep': return view('prep');
    case 'pickem': return view('pickem');
    case 'cards': case 'card-game': return view('cards');
    // The old rules page and account have no sub-pages: a section or a tab opens the page.
    case 'rules': return pathOf({ kind: 'rules' });
    case 'account': return pathOf({ kind: 'account' });
    // These old pages exist at their own addresses already.
    default: return pathOf(place);
  }
}

/** Where a place's address leads today (after the slug). */
export const pathNow = (place: Place): string => (isBuilt(place) ? pathOf(place) : standIn(place));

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
    case 'teams': return team ? { kind: 'team', id: team } : { kind: 'teams' };
    case 'stats': return sub ? { kind: 'stats-page', id: sub } : { kind: 'stats' };
    case 'rankings': return { kind: 'stats-page', id: 'rankingi' };
    case 'prep': return { kind: 'prep' };
    case 'cards': return { kind: 'cards' };
    case 'pickem': return { kind: 'pickem' };
    case 'my-team': return { kind: 'my-team' };
    default: return null;
  }
}

/** The built place that replaces what an old home address names; a team counts as Drużyny. */
function replacement(place: Place): Place | null {
  if (isBuilt(place)) return place;
  if (place.kind === 'team' && isBuilt({ kind: 'teams' })) return place;
  return null;
}

/**
 * The old home named a group by its id, and its playoffs whatever the tournament's format: these go
 * through the old addresses that look the tournament up (`/divisions/<id>`, `/playoffs`),
 * and on to the group's name and to the bracket, the LAN or the tables.
 */
function oldPath(place: Place): string {
  switch (place.kind) {
    case 'group': return `/divisions/${encodeURIComponent(place.id)}`;
    case 'bracket': return '/playoffs';
    default: return pathNow(place);
  }
}

/**
 * Where an old address of the one-page home goes, after the slug, or null when it stays where it is
 * (the home page draws that section until its place is built). `noredirect=1` (an old edition's
 * page asked for itself) is kept.
 */
export function oldHomeRedirect(query: URLSearchParams): string | null {
  const place = oldHomePlace(query);
  const to = place ? replacement(place) : null;
  if (!to) return null;
  const path = oldPath(to);
  if (query.get('noredirect') !== '1') return path;
  return `${path}${path.includes('?') ? '&' : '?'}noredirect=1`;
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
