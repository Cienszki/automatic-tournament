// Who has a prize, or can still have it: the final places read off the bracket, and the leaders of the
// special prizes read off the statistics.

import { standingOf } from '../fixtures/teams';
import type { SpecialRule } from '../fixtures/prizes';
import type { Season } from './season';
import type { Player, Team } from './world';

/** The teams in their final order, once there is a champion; empty before. */
export function finalOrder(season: Season): Team[] {
  if (!season.champion) return [];
  const done = season.bracket.filter((m) => m.status === 'done' && m.winnerId);
  const loser = (m: (typeof done)[number]) => (m.winnerId === m.a ? m.b : m.a);
  const third = done.find((m) => m.side === 'third_place');
  const out = done.filter((m) => !m.nextLoser && m.nextWinner).sort((a, b) => b.end - a.end).map(loser);
  const final = done.find((m) => !m.nextWinner && m.side !== 'third_place');
  const ids = [season.champion.id, final && loser(final), third?.winnerId, third && loser(third), ...out];
  return [...new Set(ids)].flatMap((id) => season.team(id ?? null) ?? []);
}

/** The teams that can still win something. */
export const stillIn = (season: Season): Team[] => season.teams.filter((x) => !standingOf(season, x)?.out);

export interface Runner { player: Player; value: string }
/** The best three of a special prize now; empty when nobody can lead yet. */
export function runners(season: Season, rule: SpecialRule): Runner[] {
  if (rule === 'draw' || !season.hasStats) return [];
  const final = season.champion ? season.bracket.find((m) => !m.nextWinner && m.side !== 'third_place') : null;
  if (rule === 'mvp' && !final) return [];
  const best = new Map<string, number>();
  for (const p of season.players) {
    const perfs = season.model.playerById.get(p.id)?.perfs ?? [];
    const scores = (rule === 'mvp' ? perfs.filter((x) => x.game.matchId === final!.id) : perfs).map((x) => (rule === 'kills' ? x.kills : x.score)).filter(Number.isFinite);
    if (!scores.length || (rule === 'support' && (!p.role?.includes('Support') || scores.length < 4))) continue;
    best.set(p.id, rule === 'kills' ? Math.max(...scores) : scores.reduce((a, b) => a + b, 0) / scores.length);
  }
  return [...best].sort((a, b) => b[1] - a[1]).slice(0, 3).flatMap(([id, v]) => {
    const player = season.players.find((p) => p.id === id);
    return player ? [{ player, value: rule === 'kills' ? String(v) : v.toFixed(1) }] : [];
  });
}
