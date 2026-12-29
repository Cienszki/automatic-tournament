// The players a prize points at now: the best three of a statistic, or of the final's fantasy
// points. Every number comes from the stats feature's season model; nothing is counted here but the
// final's total.

import { METRICS, rankPlayers, type Model, type PlayerX } from '@/features/stats';
import type { StatisticRule } from './prize-rule';

/** An average counts only players with at least this many counted games (owner, 2026-12-29). */
export const MIN_GAMES = 4;
const SHOWN = 3;

export interface Leader {
  playerId: string;
  name: string;
  teamId: string | null;
  avatarUrl: string | null;
  value: string;
  /** Level on the first place with whoever else has it. */
  first: boolean;
}

type Row = { player: PlayerX; value: number };

/** `support` holds both supports; the hub's labels are "Soft Support" and "Hard Support". */
function plays(player: PlayerX, role: StatisticRule['role']): boolean {
  if (!role) return true;
  const own = player.role?.toLowerCase().replace(' ', '_') ?? '';
  return role === 'support' ? own.endsWith('support') : own === role;
}

/**
 * Three rows, best first, and more only when more share the first place. Level players stand by
 * name, then by id, so the order is the same on every load.
 */
function top(rows: Row[], lowIsBetter: boolean, text: (value: number) => string): Leader[] {
  const sorted = [...rows].sort((a, b) => (lowIsBetter ? a.value - b.value : b.value - a.value)
    || a.player.name.localeCompare(b.player.name) || (a.player.id < b.player.id ? -1 : 1));
  const best = sorted[0]?.value;
  const level = sorted.filter((r) => r.value === best).length;
  return sorted.slice(0, Math.max(SHOWN, level)).map(({ player, value }) => ({
    playerId: player.id, name: player.name, teamId: player.team?.id ?? null, avatarUrl: player.avatar ?? null,
    value: text(value), first: value === best,
  }));
}

function valueText(rule: StatisticRule): (value: number) => string {
  const metric = METRICS[rule.metric];
  if (rule.metric === 'score') return (v) => v.toFixed(1);
  // Shares and large sums read the same as an average and as one game; the rest need a decimal.
  return rule.by === 'game' || rule.metric === 'kp' || metric.avgDigits === 0 ? metric.fmt : (v) => v.toFixed(metric.avgDigits);
}

export function statisticLeaders(model: Model, rule: StatisticRule): Leader[] {
  // In one game the hub's best is always the most: the prize for deaths in a game goes to whoever died most.
  const low = rule.by === 'average' && METRICS[rule.metric].better === 'low';
  const rows = rankPlayers(model, rule.metric, rule.by === 'game' ? 'best' : 'avg', 0)
    .filter(({ player, value }) => plays(player, rule.role) && Number.isFinite(value) && (low || value > 0)
      && (rule.by === 'game' || player.agg[rule.metric].n >= MIN_GAMES));
  return top(rows, low, valueText(rule));
}

/** The most fantasy points in the final's games together. */
export function finalLeaders(model: Model, finalMatchId: string): Leader[] {
  const rows = model.players.flatMap((player): Row[] => {
    const scores = player.perfs.filter((p) => p.game.matchId === finalMatchId && Number.isFinite(p.score)).map((p) => p.score);
    return scores.length ? [{ player, value: scores.reduce((sum, x) => sum + x, 0) }] : [];
  });
  return top(rows, false, (v) => v.toFixed(1));
}
