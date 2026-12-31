// The games on Start, side by side: whom people pick to win (Pick'em), the best five of the last scored round
// (Fantasy) and the three best cards of the last series (the card game). Pick'em's answers come from its
// rows (queries.ts); the rest from the season's statistics. Pure; plain JSON.

import { byStrength, buildSeriesCards, type CardOnShow } from '@/lib/card-lab/cards';
import type { ScheduleView } from '@/features/schedule';
import type { Model } from '@/features/stats';
import { teamMmr, takesPart, type Season as TeamsSeason } from '@/features/teams';
import type { Theme } from '@/platform/db/schema/json';
import { faceOf, type Player, type Position } from './teams';

// -- Pick'em -------------------------------------------------------------------------------------------

/** How many people chose each team as the winner, and how many chose at all. */
export interface WinnerPicks { total: number; byTeam: Readonly<Record<string, number>> }

/** One person's answer: baskets of final places, or points a team would get (the older kind). */
export type Prediction = { kind: 'placement-baskets'; baskets: Record<string, string[]> } | { kind: 'team-scores'; scores: Record<string, number> };

/** The team a person puts first; null when their answer names none. */
export function winnerOf(p: Prediction): string | null {
  if (p.kind === 'placement-baskets') return p.baskets.place_1?.[0] ?? null;
  const [first] = Object.entries(p.scores).sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1));
  return first?.[0] ?? null;
}

export function winnerPicks(list: readonly Prediction[]): WinnerPicks {
  const byTeam: Record<string, number> = {};
  for (const p of list) { const id = winnerOf(p); if (id) byTeam[id] = (byTeam[id] ?? 0) + 1; }
  return { total: Object.values(byTeam).reduce((s, n) => s + n, 0), byTeam };
}

export interface PickemTeaser {
  /** `share` in whole percent; null while nobody has picked. */
  teams: { team: string; share: number | null }[];
  champion: string | null;
  /** When picks close: the organizer's deadline, else the first match. Null when neither is known. */
  closes: number | null;
}

const TEAMS = 5;

export function pickemTeaser(season: TeamsSeason, picks: WinnerPicks, { champion, deadline }: { champion: string | null; deadline: string | undefined }): PickemTeaser | null {
  const inside = season.rows.teams.filter(takesPart).map((t) => t.id);
  const strength = new Map(inside.map((id) => [id, teamMmr(season, id).total]));
  const chosen = (id: string) => picks.byTeam[id] ?? 0;
  const teams = [...inside].sort((a, b) => chosen(b) - chosen(a) || strength.get(b)! - strength.get(a)!).filter((id) => picks.total === 0 || chosen(id) > 0).slice(0, TEAMS);
  if (!teams.length) return null;
  // The champion is always among them, even one nobody believed in.
  if (champion && !teams.includes(champion)) teams.splice(Math.min(teams.length, TEAMS - 1), 1, champion);
  const starts = season.schedule.season.matches.flatMap((m) => (m.status === 'bye' || m.at === null ? [] : [m.at]));
  const asked = deadline ? Date.parse(deadline) : NaN;
  return {
    teams: teams.map((team) => ({ team, share: picks.total ? Math.round((100 * chosen(team)) / picks.total) : null })), champion,
    closes: Number.isFinite(asked) ? asked : starts.length ? Math.min(...starts) : null,
  };
}

// -- Fantasy -------------------------------------------------------------------------------------------

export interface FantasyPick extends Player { team: string; points: number }

const ROLES: readonly Position[] = ['carry', 'mid', 'offlane', 'soft_support', 'hard_support'];

/** The best at every position in the last round that has points for all of them, each by their average in it. */
export function bestFive(season: TeamsSeason, { steps }: Pick<ScheduleView, 'steps'>, theme: Theme): FantasyPick[] | null {
  const { model } = season;
  if (!model) return null;
  const people = [...season.rosters].flatMap(([team, list]) => list.flatMap((m) => (m.steamId64 && m.position ? [{ m, team, steamId: m.steamId64 }] : [])));
  for (const step of [...steps].reverse()) {
    const ids = new Set(step.ids);
    const sum = new Map<string, [number, number]>();
    for (const p of model.games.filter((g) => ids.has(g.matchId)).flatMap((g) => g.perfs)) {
      if (Number.isFinite(p.score)) { const [s, n] = sum.get(p.pid) ?? [0, 0]; sum.set(p.pid, [s + p.score, n + 1]); }
    }
    const points = (id: string) => { const x = sum.get(id); return x ? x[0] / x[1] : null; };
    const five = ROLES.map((role) => people.filter((x) => x.m.position === role && points(x.steamId) !== null).sort((a, b) => points(b.steamId)! - points(a.steamId)!)[0]);
    if (five.some((x) => !x)) continue;
    return five.map(({ m, team, steamId }) => ({ ...faceOf(theme, m.nickname, m.avatarUrl), id: m.id, role: m.position, team, points: points(steamId)! }));
  }
  return null;
}

// -- The cards -----------------------------------------------------------------------------------------

export type FanCard = CardOnShow & { id: string };

/** The three strongest of the last series, the best in the middle, without the statistics behind them. */
export function lastCards(model: Model | null, format: string): FanCard[] {
  if (!model) return [];
  const all = buildSeriesCards(model, format);
  const last = [...all].sort((a, b) => b.series.start - a.series.start)[0]?.series.matchId;
  const best = all.filter((c) => c.series.matchId === last).sort(byStrength);
  const list = best.filter((c, i) => best.findIndex((x) => x.pid === c.pid) === i);
  return [list[1], list[0], list[2]].filter((c) => c !== undefined).map(({ id, name, ovr, role, totw, heroId, standin, player, team, series }) => ({
    id, name, ovr, role, totw, heroId, standin, player: { name: player.name, avatar: player.avatar },
    team: team && { name: team.name, tag: team.tag, logoUrl: team.logoUrl }, series: { result: series.result, label: series.label },
  }));
}

