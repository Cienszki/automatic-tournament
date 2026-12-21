// Pick'em and Fantasy at the season's moment (WP-85), as the live site plays them:
// - Pick'em (src/app/[tournamentSlug]/(legacy)/pickem): the playoff teams go into baskets of final
//   places (1, 2, 3–4, 5–8…, as single elimination drops them); a team in the right basket earns the
//   basket's points, which are the bracket's size minus the basket's worst place plus one. Picks
//   close before the first match.
// - Fantasy (…/(legacy)/fantasy, src/lib/definitions FANTASY_BUDGET_MMR): five players, one per
//   position, within an MMR limit, picked again every round; a round's line-up closes when its first
//   match starts and scores its players' average performance score in that round.
// Who else plays is a FIXTURE: the tournament's own players, by rule (`entrants`). Nothing here
// reads the future: the other players' picks come from the teams' MMR, not from results.

import type { Season, SeasonMatch } from './season';
import { hashOf } from './casting';
import { ROLES, type Player, type Role, type Team } from './world';

// -- Pick'em ------------------------------------------------------------------------------------

export interface Bucket { id: string; from: number; to: number; points: number }
/** Basket of final places → team ids. */
export type Picks = Record<string, string[]>;

/** The baskets of a bracket of `size` teams: 1, 2, 3–4, 5–8, 9–16… */
export function bucketsFor(size: number): Bucket[] {
  const n = Math.max(2, Math.floor(size));
  const out: Bucket[] = [];
  let from = 1;
  for (const step of [1, 1, 2, 4, 8, 16, 32, 64]) {
    if (from > n) break;
    const to = Math.min(n, from + step - 1);
    out.push({ id: from === to ? `p${from}` : `p${from}-${to}`, from, to, points: Math.max(1, n - to + 1) });
    from = to + 1;
  }
  return out;
}

/** How many teams the bracket holds: its shape is known from the start, not who gets in. */
export function bracketSize(season: Season): number {
  const firsts = season.world.matches.filter((m) => m.stageKind === 'bracket' && !m.feederA && !m.feederB && m.side !== 'third_place');
  const teams = new Set(season.world.matches.filter((m) => m.stageKind === 'bracket').flatMap((m) => [m.a, m.b]).filter(Boolean));
  return Math.max(teams.size, firsts.length * 2, 2);
}

/** When the picks close: the organizer's deadline, else the first match. */
export function pickemLock(season: Season): number {
  const asked = Date.parse(season.world.bundle.config.pickem?.submissionDeadline ?? '');
  if (Number.isFinite(asked)) return asked;
  const starts = season.world.matches.filter((m) => !m.bye).map((m) => m.start);
  return starts.length ? Math.min(...starts) : Infinity;
}

/** Each bracket team's final places as far as they are known now: [best, worst]. */
export function knownPlaces(season: Season): Map<string, [number, number]> {
  const out = new Map<string, [number, number]>();
  const done = season.bracket.filter((m) => m.status === 'done' && !m.bye && m.a && m.b && m.winnerId);
  let alive = bracketSize(season);
  // Losers who drop out (no match after this one), in the order their rounds ended.
  const groups = new Map<string, { end: number; teams: string[] }>();
  const third = done.find((m) => m.side === 'third_place');
  for (const m of done) {
    if (m.nextLoser) continue;
    const loser = m.winnerId === m.a ? m.b! : m.a!;
    const key = `${m.side ?? ''}:${m.round}`;
    const g = groups.get(key) ?? { end: 0, teams: [] };
    g.end = Math.max(g.end, m.end);
    g.teams.push(loser);
    groups.set(key, g);
  }
  const events: { end: number; teams: string[]; third?: boolean }[] = [...groups.values()];
  if (third) events.push({ end: third.end, teams: [third.winnerId!], third: true });
  for (const e of events.sort((a, b) => a.end - b.end || (a.third ? 1 : -1))) {
    if (e.third) { out.set(e.teams[0], [3, 3]); alive -= 1; continue; }
    const k = e.teams.length;
    for (const id of e.teams) out.set(id, [alive - k + 1, alive]);
    alive -= k;
  }
  if (season.champion) out.set(season.champion.id, [1, 1]);
  return out;
}

export type PickState = 'hit' | 'miss' | 'pending';
export interface PickemScore { points: number; possible: number; state: Map<string, PickState> }

export function scorePicks(picks: Picks, buckets: readonly Bucket[], known: ReadonlyMap<string, [number, number]>, over: boolean): PickemScore {
  let points = 0;
  let possible = 0;
  const state = new Map<string, PickState>();
  for (const b of buckets) {
    for (const id of picks[b.id] ?? []) {
      const r = known.get(id);
      const inside = r && r[0] >= b.from && r[1] <= b.to;
      const apart = r && (r[1] < b.from || r[0] > b.to);
      const s: PickState = inside || (over && r && !apart) ? 'hit' : apart || (over && !r) ? 'miss' : 'pending';
      state.set(id, s);
      if (s === 'hit') points += b.points;
      if (s !== 'miss') possible += b.points;
    }
  }
  return { points, possible, state };
}

/** A team's strength before a game is played: its players' MMR. */
const strength = (x: Team): number => x.seedMmr ?? x.totalMmr ?? 0;
const noise = (seed: string, spread: number): number => ((hashOf(seed) % 1000) / 1000 - 0.5) * 2 * spread;

/** Fills the baskets in order from a ranking of teams. */
export function fillBuckets(order: readonly string[], buckets: readonly Bucket[]): Picks {
  const out: Picks = {};
  let i = 0;
  for (const b of buckets) { out[b.id] = order.slice(i, i + b.to - b.from + 1); i += b.to - b.from + 1; }
  return out;
}

export interface Entrant { id: string; name: string; avatar: string | null }

/**
 * FIXTURE: the people who play along, from the tournament's own players (their public nicknames and
 * pictures), the same ones at every moment.
 */
export function entrants(season: Season, n: number, skip: string | null): Entrant[] {
  return [...season.world.teams.flatMap((x) => x.players)].filter((p) => p.name !== skip)
    .sort((a, b) => hashOf(`e:${a.id}`) - hashOf(`e:${b.id}`)).slice(0, n)
    .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar }));
}

/** An entrant's picks: the teams by MMR, each nudged by a rule of their own. */
export function entrantPicks(season: Season, who: string, buckets: readonly Bucket[]): Picks {
  const teams = season.teams.length ? season.teams : [...season.world.teams];
  const spread = Math.max(400, ...teams.map(strength)) * 0.18;
  const order = [...teams].sort((a, b) => strength(b) + noise(`${who}:${b.id}`, spread) - (strength(a) + noise(`${who}:${a.id}`, spread))).map((x) => x.id);
  return fillBuckets(order, buckets);
}

// -- Fantasy ------------------------------------------------------------------------------------

export type Lineup = Partial<Record<Role, string>>;
export interface FantasyRound { key: string; label: string; lock: number; matches: SeasonMatch[] }

/** Every round (matchday, Swiss round, day of the playoffs) with matches, and when its line-up closes. */
export function fantasyRounds(season: Season): FantasyRound[] {
  return season.units.filter((u) => u.matches.some((m) => !m.bye)).map((u) => ({
    key: u.key, label: u.label, matches: u.matches.filter((m) => !m.bye),
    lock: Math.min(...u.matches.filter((m) => !m.bye).map((m) => season.world.matchById.get(m.id)?.start ?? m.start)),
  }));
}

/**
 * What a player costs and the limit for five: their MMR within the tournament's cap (the live
 * default 24000 without one); where players have no MMR, their average score so far (10 before any
 * game) within five times the middle price.
 */
export interface Pricing { mmr: boolean; budget: number; price: (p: Player) => number }
export function pricingOf(season: Season, players: readonly Player[], score: (id: string) => number | null): Pricing {
  const withMmr = players.filter((p) => (p.mmr ?? 0) > 0).length;
  if (players.length && withMmr / players.length >= 0.6) {
    const middle = [...players.map((p) => p.mmr ?? 0).filter(Boolean)].sort((a, b) => a - b)[Math.floor(withMmr / 2)] ?? 0;
    return { mmr: true, budget: season.world.bundle.config.mmrCap || 24000, price: (p) => p.mmr ?? middle };
  }
  // Worked out once: line-ups are filled many times over (every entrant, every round).
  const known = new Map(players.map((p) => [p.id, Math.max(5, Math.round(score(p.id) ?? 10))]));
  const price = (p: Player) => known.get(p.id) ?? Math.max(5, Math.round(score(p.id) ?? 10));
  const prices = [...known.values()].sort((a, b) => a - b);
  return { mmr: false, budget: Math.round((prices[Math.floor(prices.length / 2)] ?? 10) * 5 * 1.1), price };
}
export const costOf = (line: Lineup, byId: ReadonlyMap<string, Player>, price: (p: Player) => number): number => Object.values(line).reduce((s, id) => s + (id && byId.get(id) ? price(byId.get(id)!) : 0), 0);

/** Each player's average performance score in the round's games so far; absent when they did not play. */
export function roundScores(season: Season, round: FantasyRound): Map<string, number> {
  if (!season.hasStats) return new Map();
  const ids = new Set(round.matches.map((m) => m.id));
  const sum = new Map<string, [number, number]>();
  for (const p of season.model.perfs) {
    if (!ids.has(p.game.matchId ?? '') || !Number.isFinite(p.score)) continue;
    const s = sum.get(p.pid) ?? [0, 0];
    sum.set(p.pid, [s[0] + p.score, s[1] + 1]);
  }
  return new Map([...sum].map(([id, [t, n]]) => [id, t / n]));
}

export const lineupPoints = (line: Lineup, scores: ReadonlyMap<string, number>): number => ROLES.reduce((s, r) => s + (scores.get(line[r] ?? '') ?? 0), 0);

/** An entrant's line-up for a round: per position, a player by a rule of their own, within the limit. */
export function entrantLineup(all: readonly Player[], who: string, round: FantasyRound | string, pricing: Pricing): Lineup {
  // Picked from the teams that play in the round, as anyone would, when every position has someone there.
  const playing = typeof round === 'string' ? null : new Set(round.matches.flatMap((m) => [m.a, m.b]).filter(Boolean));
  const there = playing ? all.filter((p) => playing.has(p.teamId)) : [];
  const players = ROLES.every((r) => there.some((p) => p.role === r)) ? there : all;
  const key = typeof round === 'string' ? round : round.key;
  const out: Lineup = {};
  let left = pricing.budget;
  const cheapest = Math.min(...players.map(pricing.price));
  for (const [i, role] of ROLES.entries()) {
    const reserve = (ROLES.length - i - 1) * cheapest;
    const options = players.filter((p) => p.role === role && !p.substitute && pricing.price(p) <= left - reserve)
      .sort((a, b) => hashOf(`${who}:${key}:${a.id}`) - hashOf(`${who}:${key}:${b.id}`));
    const pick = options[0];
    if (pick) { out[role] = pick.id; left -= pricing.price(pick); }
  }
  return out;
}
