// The numbers of a team and a player that the team page, its matches and the player's panel share.

import type { PlayerX, TeamX } from '@/features/stats/domain/derive';
import type { Season } from '../season/season';
import type { Player, Team } from '../season/world';

export const pct = (x: number) => `${Math.round(x * 100)}%`;
/** A win rate on the page (rule 5: the theme's mark for winning, grey for losing; never green or red). */
export const wrColor = (wr: number) => (wr >= 0.5 ? 'var(--mark)' : 'var(--ink-muted)');
/** The accent, lifted toward white so it reads on the dark band whatever the organizer chose. */
export const BAND_LIT = 'color-mix(in srgb, var(--accent) 55%, #fff)';
/** The same on the always-dark band: the accent lifted toward white, or a grey. */
export const bandWrColor = (wr: number) => (wr >= 0.5 ? BAND_LIT : 'rgba(255,255,255,.5)');
/** A result as a colour: the winner lit in the theme's mark, the loser greyed. */
export const resultColor = (r: 'W' | 'D' | 'L' | null): string | undefined => (r === 'W' ? 'var(--mark)' : r === 'L' ? 'var(--ink-muted)' : undefined);

export const statsTeam = (season: Season, id: string): TeamX | null => (season.hasStats ? season.model.teamById.get(id) ?? null : null);
export const statsPlayer = (season: Season, id: string): PlayerX | null => (season.hasStats ? season.model.playerById.get(id) ?? null : null);

const mean = (list: number[]): number | null => (list.length ? list.reduce((s, x) => s + x, 0) / list.length : null);
const scoresOf = (season: Season, id: string) => (statsPlayer(season, id)?.perfs ?? []).map((p) => p.score).filter(Number.isFinite);

/** A player's average performance score so far; null before a scored game. */
export const scoreOf = (season: Season, id: string): number | null => mean(scoresOf(season, id));
/** The team's players' average score per game, the formula of the rankings (the live header's "Punkty fantasy"). */
export const teamScoreOf = (season: Season, team: Team): number | null => mean(team.players.flatMap((p) => scoresOf(season, p.id)));

/** A value's place among others, best first; null when there is nothing to compare. */
function placeIn(value: number | null, all: (number | null)[]): { n: number; of: number } | null {
  const known = all.filter((x): x is number => x !== null);
  return value === null || known.length < 2 ? null : { n: 1 + known.filter((x) => x > value).length, of: known.length };
}
export const teamScorePlace = (season: Season, team: Team) => placeIn(teamScoreOf(season, team), season.teams.map((x) => teamScoreOf(season, x)));
export const playerScorePlace = (season: Season, p: Player) => placeIn(scoreOf(season, p.id), season.players.filter((x) => x.role === p.role).map((x) => scoreOf(season, x.id)));
export const placeAmong = placeIn;
