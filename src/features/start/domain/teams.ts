// The teams as Start draws them: each once on the page, with its colour and how wide its name is, and the
// card of one team, another at every visit (the browser throws the dice). Pure; plain JSON.

import { nobodyPlayed, seriesOutcome } from '@/features/formats';
import type { ScheduleView, SeasonMatch } from '@/features/schedule';
import type { TablesView } from '@/features/tables';
import { bandTeams, nameFits, takesPart, type BandTeam, type Season as TeamsSeason } from '@/features/teams';
import type { Theme } from '@/platform/db/schema/json';
import { playedAt } from './lines';
import { recordText, tablesNow } from './now';

export interface StartTeam extends Pick<BandTeam, 'id' | 'slug' | 'name' | 'tag' | 'logo' | 'color' | 'shape' | 'short'> {
  fit: BandTeam['fit'];
}

export const startTeams = (season: TeamsSeason, locale: string, theme: Theme): StartTeam[] =>
  bandTeams(season, locale, theme).filter(takesPart).map(({ id, slug, name, tag, logo, color, shape, short, fit }) => ({ id, slug, name, tag, logo, color, shape, short, fit }));

export type Position = 'carry' | 'mid' | 'offlane' | 'soft_support' | 'hard_support';
/** `em`: how wide the name is in bold text, in ems. */
export interface Face { name: string; avatar: string | null; em: number }
export interface Player extends Face { id: string; role: Position | null }

export function faceOf(theme: Theme, name: string, avatar: string | null): Face {
  return { name, avatar, em: nameFits(theme, [name])[name].text };
}

/** The five who play, by their positions. */
export const fiveOf = (season: TeamsSeason, theme: Theme, teamId: string): (Player & { steamId: string | null })[] =>
  (season.rosters.get(teamId) ?? []).filter((m) => m.kind === 'player').slice(0, 5)
    .map((m) => ({ ...faceOf(theme, m.nickname, m.avatarUrl), id: m.id, role: m.position, steamId: m.steamId64 }));

export type Result = 'won' | 'drawn' | 'lost';

/** A series as its team's table counts it, by the score alone: level is a draw, but 0:0 means nobody came, and both lost. */
function resultOf(m: SeasonMatch, teamId: string): Result {
  const [own, other] = m.a === teamId ? [m.scoreA ?? 0, m.scoreB ?? 0] : [m.scoreB ?? 0, m.scoreA ?? 0];
  const outcome = seriesOutcome(own, other);
  return outcome === 'a' ? 'won' : outcome === 'b' || nobodyPlayed(own, other) ? 'lost' : 'drawn';
}

/**
 * A team's series that count, in the order they were played: no showmatch, no match played again. A free win of a
 * round counts, as in the table; a bracket's free pass is no series.
 */
export function seriesOf({ season }: Pick<ScheduleView, 'season'>, teamId: string): { match: SeasonMatch; result: Result }[] {
  return season.matches
    .filter((m) => (m.a === teamId || m.b === teamId) && (m.status === 'done' || (m.status === 'bye' && !m.bracket)) && m.kind !== 'showmatch' && m.replacedBy === null)
    .sort((a, b) => playedAt(a) - playedAt(b) || a.round - b.round)
    .map((match) => ({ match, result: match.status === 'bye' ? 'won' : resultOf(match, teamId) }));
}

/** "4–1–1": every series of the season, a free win included, as the tables count it. Null before the first. */
export function recordOf(view: Pick<ScheduleView, 'season'>, teamId: string): string | null {
  const list = seriesOf(view, teamId);
  const n = (r: Result) => list.filter((x) => x.result === r).length;
  return list.length ? recordText(n('won'), n('drawn'), n('lost')) : null;
}

/** Where a team stands in its own table; null outside the group stage. */
export function placeOf(view: TablesView, teamId: string): number | null {
  const now = tablesNow(view);
  return now?.tables.flatMap((t) => t.lines).find((l) => l.team === teamId)?.place ?? null;
}

export interface TeamCard { team: string; five: Face[]; champion: boolean; place: number | null; record: string | null }

export function teamCards(season: TeamsSeason, view: TablesView, theme: Theme, { champion, stage }: { champion: string | null; /** The group stage is on. */ stage: boolean }): TeamCard[] {
  const lines = new Map(stage ? tablesNow(view)?.tables.flatMap((t) => t.lines).map((l) => [l.team, l.place]) : []);
  return season.rows.teams.filter(takesPart).map((t) => ({
    team: t.id, five: fiveOf(season, theme, t.id).map(({ name, avatar, em }) => ({ name, avatar, em })), champion: t.id === champion,
    place: lines.get(t.id) ?? null, record: season.drawn ? recordOf(view.schedule, t.id) : null,
  }));
}
