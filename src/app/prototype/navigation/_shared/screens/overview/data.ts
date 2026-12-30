// What Statystyki's overview (WP-91) shows beyond the live overview's data: a season cut into its
// rounds or weeks, what the last of them changed, the rarest achievements, the teams' Elo lines and the
// visitor's own numbers. Pure; every list is kept per stats model.

import { achievementText, holdersOf } from './words';
import { computeAchievements, type AchievementState, type Tier, type Unlock } from '@/features/stats/domain/achievements';
import type { HeroX, Model, Perf, PlayerX, TeamX } from '@/features/stats/domain/model';
import { metric, type MetricKey } from '@/features/stats/domain/metrics';
import { buildOverview, type OverviewData } from '@/features/stats/domain/overview';
import { opponentOf, rankPlayers, topPerfs } from '@/features/stats/domain/rank';
import { bestSeries, seasonPeriods, winProb, type SeriesEntry } from '@/features/stats/domain/season';
import type { Persona } from '../../fixtures/persona';
import type { Season } from '../../season/season';

/** Records people talk about, the loudest first. */
export const RECORDS: MetricKey[] = ['kills', 'heroDamage', 'assists', 'gpm', 'netWorth', 'heroHealing', 'lastHits', 'towerDamage', 'wards', 'stacks'];
/** What Liderzy's podium turns through. */
export const LEADER_STATS: MetricKey[] = ['kills', 'gpm', 'heroHealing', 'heroDamage', 'assists', 'towerDamage', 'wards', 'lastHits'];

/** The whole season, or one of its rounds or weeks. */
export interface Slice { key: string; label: string; short: string; perfs: Perf[] }
export interface EloLine { team: TeamX; rating: number; points: { at: number; r: number }[]; ends: number[] | null }
export interface Climb { team: TeamX; from: number; to: number }
export interface Upset { winner: TeamX; loser: TeamX; chance: number; matchId: string; score: string }
export interface BestRecord { key: MetricKey; label: string; value: string; perf: Perf }
export interface Contest { heroId: number; picks: number; bans: number; wins: number; n: number }
export interface Rare { state: AchievementState; tier: Tier; holder: Unlock; heroId: number; text: string; holders: string }

export interface Hub {
  d: OverviewData;
  model: Model;
  unit: 'week' | 'round';
  slices: Slice[];
  last: Slice | undefined;
  records: BestRecord[];
  /** By average performance score, the players with enough games. */
  leadersByScore: { player: PlayerX; value: number }[];
  leaders: { key: MetricKey; label: string; rows: { player: PlayerX; value: string }[] }[];
  rare: Rare[];
  elo: EloLine[];
}

/** "15 cze – 21 cze" is "15–21 cze"; "maj" after a day is "maja". Rounds stay as they are. */
const rangeText = (label: string) => label.replace(/^(\d+) (\S+) – (\d+) \2$/, '$1–$3 $2').replace(/ maj\b/g, ' maja');

const kept = new WeakMap<Model, Hub>();
export function hubOf(season: Season): Hub {
  const { model } = season;
  const hit = kept.get(model);
  if (hit) return hit;
  const periods = seasonPeriods(model, season.format);
  const slices = periods.list.filter((p) => p.perfs.length).map((p) => ({ key: p.key, label: rangeText(p.label), short: p.short.replace(/ maj$/, ' maja'), perfs: p.perfs }));
  const d = buildOverview(model, season.format);
  const hub: Hub = {
    d: { ...d, totw: d.totw && { ...d.totw, label: rangeText(d.totw.label) } }, model, unit: periods.unit, slices, last: slices.at(-1),
    records: RECORDS.flatMap((k) => record(k, topPerfs(model, k, 1)[0]) ?? []),
    leadersByScore: rankPlayers(model, 'score', 'avg').map((r) => ({ player: r.player, value: r.value })),
    leaders: LEADER_STATS.flatMap((key) => {
      const rows = rankPlayers(model, key, 'avg').slice(0, 3);
      return rows.length === 3 ? [{ key, label: metric(key).label, rows: rows.map((r) => ({ player: r.player, value: average(key, r.value) })) }] : [];
    }),
    rare: rarest(model), elo: eloLines(model, slices),
  };
  kept.set(model, hub);
  return hub;
}

/** A per-game average: small numbers keep one decimal place. */
const average = (key: MetricKey, v: number): string => (metric(key).avgDigits > 0 && v < 100 ? v.toFixed(1) : metric(key).fmt(v));
const record = (key: MetricKey, perf: Perf | undefined): BestRecord | null => {
  if (!perf?.player) return null;
  const m = metric(key);
  return m.get(perf) > 0 ? { key, label: m.label, value: m.fmt(m.get(perf)), perf } : null;
};

function rarest(model: Model): Rare[] {
  const top = (s: AchievementState): Tier => (s.byTier[2] ? 2 : s.byTier[1] ? 1 : 0);
  return computeAchievements(model).filter((s) => s.unlocks.length)
    .sort((a, b) => top(b) - top(a) || a.byTier[top(a)] - b.byTier[top(b)] || a.unlocks.length - b.unlocks.length)
    .slice(0, 6)
    .map((state) => {
      const tier = top(state);
      const holder = state.unlocks[0];
      return { state, tier, holder, heroId: holder.perf?.heroId || holder.player.heroes[0]?.heroId || 0, text: achievementText(state.a, tier), holders: holdersOf(state.byTier[tier], tier) };
    });
}

/**
 * Every team's rating before its first game and after each of its games, best now first; `ends` is the
 * rating at the end of each round or week, for a line that reads (a lone round keeps every game).
 */
function eloLines(model: Model, slices: Slice[]): EloLine[] {
  const games = [...model.games].sort((a, b) => a.start - b.start);
  const now = new Map(model.teams.map((x) => [x.id, 1500]));
  const lines = new Map<string, EloLine['points']>(model.teams.map((x) => [x.id, [{ at: games[0]?.start ?? 0, r: 1500 }]]));
  for (const g of games) {
    const a = now.get(g.radiant) ?? 1500;
    const b = now.get(g.dire) ?? 1500;
    const won = (g.radiantWin ? 1 : 0) - winProb(a, b);
    now.set(g.radiant, a + 32 * won);
    now.set(g.dire, b - 32 * won);
    lines.get(g.radiant)?.push({ at: g.start, r: a + 32 * won });
    lines.get(g.dire)?.push({ at: g.start, r: b - 32 * won });
  }
  const stops = slices.length > 2 ? slices.map((s) => Math.max(...s.perfs.map((p) => p.game.start))) : null;
  return model.teams.map((team) => {
    const points = lines.get(team.id) ?? [];
    const upTo = (at: number) => points.filter((p, i) => i === 0 || p.at <= at).at(-1)!.r;
    return { team, rating: now.get(team.id) ?? 1500, points, ends: stops ? [points[0]?.r ?? 1500, ...stops.map(upTo)] : null };
  }).sort((a, b) => b.rating - a.rating);
}

const ratingAt = (line: EloLine, before: number) => line.points.filter((p, i) => i === 0 || p.at < before).at(-1)!.r;
const spanOf = (slice: Slice) => { const at = slice.perfs.map((p) => p.game.start); return { from: Math.min(...at), to: Math.max(...at) }; };

/** Who gained the most Elo in a slice of the season. */
export function climbIn(hub: Hub, slice: Slice): Climb | null {
  const { from, to } = spanOf(slice);
  const played = new Set(slice.perfs.map((p) => p.tid));
  const all = hub.elo.filter((l) => played.has(l.team.id)).map((l) => ({ team: l.team, from: ratingAt(l, from), to: ratingAt(l, to + 1) }));
  return all.sort((a, b) => (b.to - b.from) - (a.to - a.from))[0] ?? null;
}

/** The series the Elo table gave its winner the least chance in. */
export function upsetIn(hub: Hub, slice: Slice): Upset | null {
  const seen = new Set<string>();
  const list: Upset[] = [];
  for (const p of slice.perfs) {
    const m = p.game.match;
    if (!m?.winnerId || seen.has(m.id)) continue;
    seen.add(m.id);
    const start = Math.min(...slice.perfs.filter((x) => x.game.matchId === m.id).map((x) => x.game.start));
    const loserId = m.winnerId === m.teamA ? m.teamB : m.teamA;
    const [w, l] = [m.winnerId, loserId].map((id) => hub.elo.find((x) => x.team.id === id));
    if (!w || !l) continue;
    const [hi, lo] = m.winnerId === m.teamA ? [m.scoreA, m.scoreB] : [m.scoreB, m.scoreA];
    list.push({ winner: w.team, loser: l.team, chance: winProb(ratingAt(w, start), ratingAt(l, start)), matchId: m.id, score: `${hi}:${lo}` });
  }
  return list.sort((a, b) => a.chance - b.chance)[0] ?? null;
}

export function contestsIn(slice: Slice): Contest[] {
  const by = new Map<number, Contest>();
  const at = (heroId: number) => { let c = by.get(heroId); if (!c) by.set(heroId, c = { heroId, picks: 0, bans: 0, wins: 0, n: 0 }); return c; };
  for (const g of new Set(slice.perfs.map((p) => p.game))) for (const [heroId, pick] of g.pb) if (heroId && !pick) { const c = at(heroId); c.bans++; c.n++; }
  for (const p of slice.perfs) if (p.heroId) { const c = at(p.heroId); c.picks++; c.n++; if (p.win) c.wins++; }
  return [...by.values()].sort((a, b) => b.n - a.n);
}
export const mostBanned = (slice: Slice): Contest | null => { const top = [...contestsIn(slice)].sort((a, b) => b.bans - a.bans)[0]; return top?.bans ? top : null; };

/** The season's record that fell last, in this slice if one did. */
export function freshRecord(hub: Hub, slice: Slice): BestRecord | null {
  const { from } = spanOf(slice);
  return hub.records.find((r) => r.perf.game.start >= from) ?? [...hub.records].sort((a, b) => b.perf.game.start - a.perf.game.start)[0] ?? null;
}

/** The slice's best single performance: the one closest to the season's record of its kind. */
export function recordIn(hub: Hub, slice: Slice): BestRecord | null {
  let best: { r: BestRecord; share: number } | null = null;
  for (const top of hub.records) {
    const m = metric(top.key);
    const perf = slice.perfs.filter((p) => p.player && (!m.parsedOnly || p.parsed) && Number.isFinite(m.get(p))).sort((a, b) => m.get(b) - m.get(a))[0];
    const r = record(top.key, perf);
    if (r && (!best || m.get(perf) / m.get(top.perf) > best.share + 0.001)) best = { r, share: m.get(perf) / m.get(top.perf) };
  }
  return best?.r ?? null;
}

export function bestTeamIn(slice: Slice): { team: TeamX; value: number; w: number; l: number } | null {
  const by = new Map<string, { team: TeamX; sum: number; n: number; games: Map<string, boolean> }>();
  for (const p of slice.perfs) {
    if (!p.team || !Number.isFinite(p.score)) continue;
    let x = by.get(p.tid);
    if (!x) by.set(p.tid, x = { team: p.team, sum: 0, n: 0, games: new Map() });
    x.sum += p.score; x.n++; x.games.set(p.game.id, p.win);
  }
  const top = [...by.values()].sort((a, b) => b.sum / b.n - a.sum / a.n)[0];
  if (!top) return null;
  const w = [...top.games.values()].filter(Boolean).length;
  return { team: top.team, value: top.sum / top.n, w, l: top.games.size - w };
}
export const bestPlayerIn = (slice: Slice): SeriesEntry | null => bestSeries(slice.perfs)[0] ?? null;

/** The visitor's place among the players of their position, and the best thing they did in one game. */
export function mine(hub: Hub, persona: Persona) {
  const p = persona.player ? hub.model.playerById.get(persona.player.id) : undefined;
  if (!p?.games) return null;
  const same = rankPlayers(hub.model, 'score', 'avg', 1).filter((r) => r.player.role === p.role && Number.isFinite(r.value));
  const at = same.findIndex((r) => r.player.id === p.id);
  const best = RECORDS.flatMap((key) => {
    const rows = rankPlayers(hub.model, key, 'best');
    const i = rows.findIndex((r) => r.player.id === p.id);
    const r = i >= 0 ? record(key, rows[i].perf ?? undefined) : null;
    return r ? [{ ...r, place: i + 1 }] : [];
  }).sort((a, b) => a.place - b.place)[0] ?? null;
  return { player: p, place: at < 0 ? null : at + 1, of: same.length, value: at < 0 ? null : same[at].value, best };
}

export const seasonHero = (hub: Hub): HeroX | undefined => hub.d.heroes[0];
export { opponentOf };
