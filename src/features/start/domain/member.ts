// A member's own part of Start: their team's five, each with the hero they play most, where the team stands,
// and what its captain has to do. Asked for after the page is shown, when the browser knows whose team it
// is; nothing in it is private. Only what the data really says is to be done: a time the rival proposed.
// The result, the line-up and the availability wait for their tools (WP-17). Pure; plain JSON.

import { sideWords, type Words } from '@/features/schedule';
import type { TablesView } from '@/features/tables';
import { playerScore, type Season as TeamsSeason } from '@/features/teams';
import type { Theme } from '@/platform/db/schema/json';
import { fiveOf, placeOf, recordOf, seriesOf, type Player, type Result } from './teams';

export interface MemberPlayer extends Player {
  steamId: string | null;
  /** The average performance score per game; null before a scored game. */
  points: number | null;
  /** The hero they play most; 0 before their first game. */
  hero: number;
}

export interface MemberTeam {
  id: string;
  five: MemberPlayer[];
  /** Its place in its table, during the group stage. */
  place: number | null;
  record: string | null;
  /** The last five series, in the order they were played. */
  form: Result[];
  /** Matches whose time the rival proposed and nobody has answered. */
  proposals: { match: string; rival: string }[];
}

const FORM = 5;

export function memberTeam(season: TeamsSeason, view: TablesView, words: Words, theme: Theme, { id, stage }: { id: string; stage: boolean }): MemberTeam {
  const { model } = season;
  const matches = view.schedule.season;
  const own = (m: { a: string | null; b: string | null }) => m.a === id || m.b === id;
  return {
    id,
    five: fiveOf(season, theme, id).map((p) => ({
      ...p, points: playerScore(season, p.steamId), hero: (p.steamId && model?.playerById.get(p.steamId)?.heroes.find((h) => h.heroId > 0)?.heroId) || 0,
    })),
    place: stage ? placeOf(view, id) : null, record: season.drawn ? recordOf(view.schedule, id) : null,
    form: seriesOf(view.schedule, id).filter((x) => x.match.status === 'done').slice(-FORM).map((x) => x.result),
    proposals: matches.matches.filter((m) => own(m) && m.askedBy !== null && m.askedBy !== id && m.a !== null && m.b !== null)
      .map((m) => ({ match: m.slug, rival: sideWords(words, matches, m, m.a === id ? 'b' : 'a').text })),
  };
}

/** The five in one line: fourth, second, best, third, fifth by points, the best in the middle; by position before the first game. */
export function lineup(five: readonly MemberPlayer[]): { played: boolean; order: MemberPlayer[] } {
  const played = five.some((p) => p.hero > 0);
  return { played, order: played ? [...five].sort((a, b) => (b.points ?? -1) - (a.points ?? -1)) : [...five] };
}
