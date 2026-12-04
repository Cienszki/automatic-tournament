// Draft's state is the address: who stands on the two sides and which lens looks at them. The
// normal addresses carry it (a team, a player, a match, a preparation), plus `vs=` (the second
// team), `vp=` (the second player) and `l=` (the lens of a team).

import type { Persona } from '../../_shared/fixtures/persona';
import type { Place } from '../../_shared/places';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import type { Player, Team } from '../../_shared/season/world';

export type Family = 'league' | 'one' | 'two' | 'mine' | 'other';
export interface Picks { a: Team | null; b: Team | null; pa: Player | null; pb: Player | null; lens: string; family: Family; pick: boolean }

type Query = (key: string) => string | null;

const LEAGUE: Partial<Record<Place['kind'], string>> = {
  schedule: 'schedule', match: 'schedule', tables: 'tables', group: 'tables', swiss: 'tables', lan: 'bracket', bracket: 'bracket',
  stats: 'stats', 'stats-advanced': 'stats', 'stats-page': 'stats', prep: 'stats', cards: 'cards', 'card-game': 'cards', pickem: 'pickem', fantasy: 'fantasy',
};

/** The match two teams have: live, then the next, then the last. */
export function theirMatch(season: Season, a: Team, b: Team): SeasonMatch | null {
  const list = season.h2h(a.id, b.id);
  return list.find((m) => m.status === 'live') ?? list.find((m) => m.status === 'upcoming') ?? [...list].filter((m) => m.status === 'done').sort((x, y) => y.end - x.end)[0] ?? null;
}

export function picksOf(season: Season, place: Place, q: Query, persona: Persona): Picks {
  const none: Picks = { a: null, b: null, pa: null, pb: null, lens: '', family: 'league', pick: false };
  switch (place.kind) {
    case 'start': case 'teams': return { ...none, pick: true };
    case 'team': {
      const a = season.team(place.id);
      const b = season.team(q('vs'));
      return { ...none, a, b: b === a ? null : b, family: b && b !== a ? 'two' : 'one', lens: q('l') ?? (b && b !== a ? 'compare' : 'team') };
    }
    case 'player': {
      const a = season.team(place.team);
      const pa = season.player(place.team, place.id);
      const b = season.team(q('vs'));
      const pb = b ? b.players.find((p) => p.slug === q('vp') || p.id === q('vp')) ?? null : null;
      return { ...none, a, b, pa, pb, family: b ? 'two' : 'one', lens: pb ? 'players' : 'player' };
    }
    case 'match': {
      const m = season.match(place.id);
      const a = season.team(m?.a ?? null);
      const b = season.team(m?.b ?? null);
      return a && b ? { ...none, a, b, family: 'two', lens: 'match' } : { ...none, lens: 'schedule' };
    }
    case 'prep': {
      if (!place.pair) return { ...none, lens: 'stats' };
      const [a, b] = place.pair.map((x) => season.team(x));
      return { ...none, a, b, family: 'two', lens: 'prep' };
    }
    case 'account':
      if (persona.team && ['matches', 'roster', 'availability'].includes(place.tab)) return { ...none, a: persona.team, family: 'mine', lens: place.tab };
      return { ...none, family: 'other' };
    default: {
      const lens = LEAGUE[place.kind];
      return lens ? { ...none, lens } : { ...none, family: 'other' };
    }
  }
}

/** A team's place with the second team and a lens. */
export const teamWith = (a: Team, b: Team | null, lens?: string): { to: Place; query: Record<string, string | null> } => ({ to: a.place, query: { vs: b?.slug ?? null, l: lens ?? null } });
