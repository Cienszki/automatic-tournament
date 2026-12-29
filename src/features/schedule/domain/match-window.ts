// Everything the window of one match is drawn from: the match in its season, its details, and what
// the statistics add (the best player of each game, each player's most played heroes). Pure.

import type { GroupStandings, Model } from '@/features/stats';
import type { MatchDetail } from './match-detail';
import { neighbours, type SeasonMatch } from './season';
import type { ScheduleView } from './view';

/** The best player of a game: the highest performance score of the statistics. */
export interface GameMvp { steamId64: string; name: string; avatarUrl: string | null }

export interface MatchWindow {
  view: ScheduleView;
  m: SeasonMatch;
  detail: MatchDetail;
  prev: SeasonMatch | null;
  next: SeasonMatch | null;
  /** By game id. */
  mvps: ReadonlyMap<string, GameMvp>;
  /** A player's three most played heroes of the season. */
  heroesOf: (steamId64: string | null) => number[];
  /** The tables as they stand: only for a match whose teams will come from them. */
  tables: readonly GroupStandings[];
}

const HEROES = 3;

/** A match neither of whose teams is known, nor the matches they come from: they come from the tables. */
export const comesFromTables = (m: SeasonMatch): boolean => !m.a && !m.b && !m.feeders.a && !m.feeders.b;

export function buildMatchWindow(view: ScheduleView, m: SeasonMatch, detail: MatchDetail, model: Model | null, tables: readonly GroupStandings[]): MatchWindow {
  const ids = new Set(detail.games.map((g) => g.id));
  const mvps = new Map((model?.games ?? []).flatMap((g): [string, GameMvp][] => {
    const best = ids.has(g.id) ? g.mvp?.player : undefined;
    return best ? [[g.id, { steamId64: best.id, name: best.name, avatarUrl: best.avatar ?? null }]] : [];
  }));
  return {
    view, m, detail, ...neighbours(view.season, m.id), mvps, tables,
    heroesOf: (id) => (id ? model?.playerById.get(id)?.heroes ?? [] : []).slice(0, HEROES).map((h) => h.heroId),
  };
}
