// What was played before a match: each team's record and last results, and the matches the two teams
// played against each other. A result that was played again counts nowhere. Pure.

import { isReplayed, type Season, type SeasonMatch } from './season';

export type Result = 'W' | 'D' | 'L';

/** A finished match from one team's side: won, drawn or lost. */
export const resultFor = (m: SeasonMatch, teamId: string): Result => (m.winnerId === null ? 'D' : m.winnerId === teamId ? 'W' : 'L');

const plays = (m: SeasonMatch, teamId: string) => m.a === teamId || m.b === teamId;

/** A team's series of the season so far; showmatches count for nothing. */
export function recordOf(season: Season, teamId: string): { won: number; drawn: number; lost: number } {
  const results = season.matches.filter((m) => plays(m, teamId) && m.status === 'done' && !isReplayed(m) && m.kind !== 'showmatch').map((m) => resultFor(m, teamId));
  const count = (r: Result) => results.filter((x) => x === r).length;
  return { won: count('W'), drawn: count('D'), lost: count('L') };
}

/** Finished before this match was played, newest first. */
const before = (season: Season, m: SeasonMatch): SeasonMatch[] => season.matches
  .filter((x) => x.id !== m.id && x.status === 'done' && !isReplayed(x) && (m.status !== 'done' || x.end <= (m.at ?? m.end)))
  .sort((x, y) => y.end - x.end);

export const recentOf = (season: Season, m: SeasonMatch, teamId: string, most = 5): SeasonMatch[] =>
  before(season, m).filter((x) => plays(x, teamId)).slice(0, most);

/** The earlier matches between the two teams of this one. */
export const meetingsOf = (season: Season, m: SeasonMatch, most = 5): SeasonMatch[] => {
  const { a, b } = m;
  return a && b ? before(season, m).filter((x) => plays(x, a) && plays(x, b)).slice(0, most) : [];
};
