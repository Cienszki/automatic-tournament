// Ranking Elo: every team's rating after each day of games, the same days for all, so that a team that
// did not play goes straight on and every line reaches today. A long season goes by its rounds or weeks.
// Pure.

import type { Model } from '../model';
import { eveningOf, seasonPeriods, winProb } from '../season';
import type { StatsLinks } from './directory';
import { short } from './leaders';

/** A season of more days than this is drawn by its rounds or weeks. */
const DAYS = 10;
const [START, STEP] = [1500, 32];
/** A win against such odds is a surprise; the most the page lists. */
const [SURPRISE, UPSETS] = [0.495, 5];

export interface EloLine { team: string; rating: number; /** Before the first game, then at each stop: for the drawing, to a tenth. */ at: number[] }
export interface Upset { winner: string; loser: string; /** What the winner's chances were. */ chance: number; match: string | null }
export interface EloView { /** Days ("2026-07-12") or the season's parts (`usePeriods`). */ stops: string[]; /** Best first. */ lines: EloLine[]; upsets: Upset[] }

export function eloView(model: Model, format: string, links: StatsLinks): EloView {
  const games = [...model.games].sort((a, b) => a.start - b.start);
  const now = new Map(model.teams.map((t) => [t.id, START]));
  const points = new Map(model.teams.map((t): [string, { at: number; r: number }[]] => [t.id, []]));
  const upsets: Upset[] = [];
  const seen = new Set<string>();
  for (const g of games) {
    const [a, b] = [now.get(g.radiant) ?? START, now.get(g.dire) ?? START];
    const chance = winProb(a, b);
    const m = g.match;
    // A match is a surprise by the ratings before its first game.
    if (m?.winnerId && !seen.has(m.id)) {
      seen.add(m.id);
      const loser = m.winnerId === m.teamA ? m.teamB : m.teamA;
      if (model.teamById.has(m.winnerId) && loser && model.teamById.has(loser)) upsets.push({ winner: m.winnerId, loser, chance: m.winnerId === g.radiant ? chance : 1 - chance, match: links.match(m.id) });
    }
    const won = (g.radiantWin ? 1 : 0) - chance;
    now.set(g.radiant, a + STEP * won);
    now.set(g.dire, b - STEP * won);
    points.get(g.radiant)?.push({ at: g.start, r: a + STEP * won });
    points.get(g.dire)?.push({ at: g.start, r: b - STEP * won });
  }
  const days = new Map(games.map((g) => [eveningOf(g.start), g.start]));
  const parts = days.size > DAYS ? seasonPeriods(model, format).list.filter((p) => p.perfs.length).map((p) => [p.key, Math.max(...p.perfs.map((x) => x.game.start))] as const) : [];
  const stops = parts.length > 2 ? parts : [...days];
  const upTo = (team: string, at: number) => points.get(team)!.filter((p) => p.at <= at).at(-1)?.r ?? START;
  return {
    stops: stops.map(([key]) => key),
    lines: model.teams.map((t) => ({ team: t.id, rating: now.get(t.id)!, at: [START, ...stops.map(([, at]) => Math.round(upTo(t.id, at) * 10) / 10)] }))
      .sort((a, b) => b.rating - a.rating).map((l) => ({ ...l, rating: short(l.rating) })),
    upsets: upsets.filter((u) => u.chance < SURPRISE).sort((a, b) => a.chance - b.chance).slice(0, UPSETS).map((u) => ({ ...u, chance: short(u.chance) })),
  };
}
