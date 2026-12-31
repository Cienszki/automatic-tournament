// A member's own part of Start: their team's five, each with the hero they play most, and where the team
// stands. Asked for after the page is shown, when the browser knows whose team it is; all of it is on the
// team's public page too, so the answer is the same for everyone. What only the captain may know, that a
// rival proposed a time, comes with who they are (`visitor.places.team.asked`). Pure; plain JSON.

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
}

const FORM = 5;

export function memberTeam(season: TeamsSeason, view: TablesView, theme: Theme, { id, stage }: { id: string; stage: boolean }): MemberTeam {
  const { model } = season;
  return {
    id,
    five: fiveOf(season, theme, id).map((p) => ({
      ...p, points: playerScore(season, p.steamId), hero: (p.steamId && model?.playerById.get(p.steamId)?.heroes.find((h) => h.heroId > 0)?.heroId) || 0,
    })),
    place: stage ? placeOf(view, id) : null, record: season.drawn ? recordOf(view.schedule, id) : null,
    form: seriesOf(view.schedule, id).filter((x) => x.match.status === 'done').slice(-FORM).map((x) => x.result),
  };
}

/** The five in one line: fourth, second, best, third, fifth by points, the best in the middle; by position before the first game. */
export function lineup(five: readonly MemberPlayer[]): { played: boolean; order: MemberPlayer[] } {
  const played = five.some((p) => p.hero > 0);
  return { played, order: played ? [...five].sort((a, b) => (b.points ?? -1) - (a.points ?? -1)) : [...five] };
}
