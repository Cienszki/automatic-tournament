// Teams of the qualifier's next round that are already certain, before the round is paired. Pure.

import { mulberry32, pairKey, plan, scheduleOf, type LQConfig, type LQDecisions, type LQMatch, type LQPairing, type LQStage, type Projection, type Rec } from '@/lib/lan-qualifier/engine';

/** Up to 2^10 ways the open matches can end are all tried; beyond that, this many random ones. */
const EXACT_OPEN = 10;
const SAMPLES = 1024;

const recText = (r: Rec) => `${r[0]}:${r[1]}`;

/** Every `k`-team subset of `ids`. */
function subsets(ids: string[], k: number): string[][] {
  if (k === 0) return [[]];
  if (ids.length < k) return [];
  const [x, ...rest] = ids;
  return [...subsets(rest, k - 1).map((s) => [x, ...s]), ...subsets(rest, k)];
}

/** Where a team plays in one version of the round: what makes two versions "the same card". */
interface Spot { stage: LQStage; slot?: string; pair: string; group: string; single: boolean }

/** Swiss records carried over B and P (a bye counts as a win): the record groups the chart draws. */
function swissRecords(before: readonly LQMatch[]): (id: string) => Rec {
  const rec = new Map<string, Rec>();
  const of = (id: string): Rec => rec.get(id) ?? [0, 0];
  for (const m of before) {
    if (!m.done || (m.stage !== 'B' && m.stage !== 'P')) continue;
    for (const id of m.b ? [m.a, m.b] : [m.a]) {
      const won = !m.b || m.winner === id;
      const [w, l] = of(id);
      rec.set(id, won ? [w + 1, l] : [w, l + 1]);
    }
  }
  return of;
}

/** Spot of each team in `pairings`; `before` are the finished matches before the round. */
function spots(pairings: readonly LQPairing[], before: readonly LQMatch[]): Map<string, Spot> {
  const rec = swissRecords(before);
  const groupOf = (p: LQPairing) => {
    const ra = recText(rec(p.a));
    const rb = p.b ? recText(rec(p.b)) : ra;
    return `${p.stage}|${ra === rb ? ra : `${ra} – ${rb}`}`;
  };
  const size = new Map<string, number>();
  for (const p of pairings) size.set(groupOf(p), (size.get(groupOf(p)) ?? 0) + 1);
  const out = new Map<string, Spot>();
  for (const p of pairings) {
    const spot: Spot = { stage: p.stage, slot: p.slot, pair: p.b ? pairKey(p.a, p.b) : `${p.a}|bye`, group: groupOf(p), single: size.get(groupOf(p)) === 1 };
    out.set(p.a, spot);
    if (p.b) out.set(p.b, spot);
  }
  return out;
}

type Resolve = (aWins: (i: number) => boolean) => LQMatch[];

/** Every way `open` matches can end (or a fixed sample of them, when there are too many); the other open ones end as they stand. */
function* outcomesOf(real: readonly LQMatch[], open: readonly LQMatch[]): Generator<LQMatch[]> {
  const resolve: Resolve = (aWins) => real.map((m) => {
    if (m.done && (m.winner || !m.b)) return m;
    const i = open.indexOf(m);
    return { ...m, done: true, winner: i < 0 || aWins(i) ? m.a : m.b };
  });
  if (open.length <= EXACT_OPEN) for (let mask = 0; mask < 2 ** open.length; mask++) yield resolve((i) => !((mask >> i) & 1));
  else {
    const rng = mulberry32(11);
    for (let n = 0; n < SAMPLES; n++) yield resolve(() => rng() < 0.5);
  }
}

const sameCard = (x: Spot | undefined, b: Spot): boolean => {
  if (!x || x.stage !== b.stage) return false;
  if (b.stage === 'A' || b.stage === 'F') return x.slot === b.slot;
  return x.pair === b.pair || (b.single && x.single && x.group === b.group);
};

const FOURS: readonly LQStage[] = ['A', 'F'];

/**
 * The next round's pairings depend only on the results before it, so it is planned for every way the
 * still-open matches can end, and every pick the organiser can still make at the Swiss cut. A team is
 * shown in its projected card when it lands in that same card in all of them: the same GSL slot (A,
 * Final), or in Swiss the same pairing, or the same record group when that group is a single match.
 * Returns the certain sides of each projected match of that round, by match.
 */
export function certainInNextRound(cfg: LQConfig, real: LQMatch[], decisions: LQDecisions, pr: Projection): Map<string, [boolean, boolean]> {
  const next = real.reduce((mx, m) => Math.max(mx, m.round), 0) + 1;
  const projected = pr.matches.filter((m) => m.round === next && pr.projected.has(m.id));
  const base = spots(projected, pr.matches.filter((m) => m.round < next));
  // A match whose winner is still open, a double forfeit included, as the engine's `project` has it.
  const open = real.filter((m) => m.b && (!m.done || !m.winner));
  const isFour = (m: LQMatch) => FOURS.includes(m.stage);
  // The groups of four and the Swiss go their own ways, but for the round after the Swiss cut, which both decide.
  const parts = next === scheduleOf(cfg).finalStart
    ? [{ teams: [...base.keys()], open }]
    : [true, false].map((four) => ({ teams: [...base].filter(([, s]) => FOURS.includes(s.stage) === four).map(([id]) => id), open: open.filter((m) => isFour(m) === four) }));
  const certain = new Set<string>();
  for (const part of parts) {
    let left = part.teams;
    for (const matches of outcomesOf(real, part.open)) {
      // Nobody of this part is certain any more: the other outcomes cannot change that.
      if (!left.length) break;
      const p = plan(cfg, matches, decisions, next);
      for (const pick of p.kind === 'decide' ? subsets(p.teams, p.spots) : [null]) {
        const q = pick ? plan(cfg, matches, { ...decisions, advanced: pick }, next) : p;
        if (q.kind !== 'pairings') return new Map(); // The round's shape itself is not settled.
        const now = spots(q.pairings, matches);
        left = left.filter((id) => sameCard(now.get(id), base.get(id)!));
      }
    }
    for (const id of left) certain.add(id);
  }
  return new Map(projected.flatMap((m): [string, [boolean, boolean]][] => {
    const sides: [boolean, boolean] = [certain.has(m.a), !!m.b && certain.has(m.b)];
    return sides[0] || sides[1] ? [[m.id, sides]] : [];
  }));
}
