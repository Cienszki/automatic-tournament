import { describe, expect, it } from 'vitest';
import { mulberry32, plan, seedSim, type LQConfig, type LQMatch } from '@/lib/lan-qualifier/engine';
import { buildQualifier, lanSeed } from './model';

const field = (n: number) => Array.from({ length: n }, (_, i) => `t${i + 1}`);
const config = (ids: string[]): LQConfig => ({ groupA: ids.slice(0, 4), groupB: ids.slice(4), seed: Object.fromEntries(ids.map((id, i) => [id, i + 1])), placementRounds: 3 });

/** Round 1 as the admin panel would generate it; `results` maps a match index to its winner's side. */
function roundOne(ids: string[], results: Record<number, 'a' | 'b'>): LQMatch[] {
  const p = plan(config(ids), [], {}, 1);
  if (p.kind !== 'pairings') throw new Error('no round 1');
  return p.pairings.map((pr, i) => {
    const winner = !pr.b ? pr.a : results[i] ? pr[results[i]]! : null;
    return { id: `r1-${i}`, stage: pr.stage, slot: pr.slot, round: 1, a: pr.a, b: pr.b, sa: winner === pr.a ? 2 : 0, sb: pr.b && winner === pr.b ? 2 : 0, done: !!winner, winner };
  });
}

/** A whole qualifier played by chance up to a round (its last round only paired), and the organizer's pick. */
function played(ids: string[], rounds: number, seed: number): { real: LQMatch[]; advanced: string[] | null } {
  const cfg = config(ids);
  const sim = seedSim(cfg.seed, ids.length, mulberry32(seed));
  const real: LQMatch[] = [];
  let advanced: string[] | null = null;
  for (let round = 1; round <= rounds; round++) {
    let p = plan(cfg, real, { advanced }, round);
    if (p.kind === 'decide') { advanced = sim.pick(p.teams, p.spots); p = plan(cfg, real, { advanced }, round); }
    if (p.kind !== 'pairings') break;
    real.push(...p.pairings.map((pr, i): LQMatch => {
      const done = round < rounds;
      const [sa, sb] = !done ? [0, 0] : pr.b ? sim.play(pr.a, pr.b) : [2, 0];
      return { id: `r${round}-${i}`, stage: pr.stage, slot: pr.slot, round, a: pr.a, b: pr.b, sa, sb, done, winner: !done ? null : sa > sb ? pr.a : pr.b };
    }));
  }
  return { real, advanced };
}

const nextRound = (ids: string[], real: LQMatch[]) => buildQualifier(ids, ids.slice(0, 4), real, {}).matches.filter((m) => m.round === 2);

describe('teams already certain in the next round', () => {
  it('puts the winner and the loser of a finished opener into their next matches', () => {
    const ids = field(10);
    // r1-0 is group A's first opener (t1 with t2): t1 wins, the other opener is not played yet.
    const real = roundOne(ids, { 0: 'a' });
    expect(real[0]).toMatchObject({ stage: 'A', slot: 'o1', a: 't1', b: 't2' });
    const r2 = nextRound(ids, real);
    expect(r2.find((m) => m.stage === 'A' && m.slot === 'w')).toMatchObject({ a: 't1', known: [true, false], state: 'future' });
    expect(r2.find((m) => m.stage === 'A' && m.slot === 'l')).toMatchObject({ a: 't2', known: [true, false] });
  });

  it('knows the whole Swiss round once every Swiss result before it is in', () => {
    const swiss = nextRound(field(10), roundOne(field(10), { 2: 'a', 3: 'b', 4: 'a' })).filter((m) => m.stage === 'B');
    expect(swiss.length).toBeGreaterThan(0);
    for (const m of swiss) expect(m.known).toEqual([true, !!m.b]);
  });

  it('says nothing where the opponent still depends on an open match', () => {
    const real = roundOne(field(10), { 2: 'a' });
    const open = new Set(real.filter((m) => m.stage === 'B' && !m.done).flatMap((m) => [m.a, m.b]));
    for (const m of nextRound(field(10), real).filter((x) => x.stage === 'B')) {
      if (open.has(m.a)) expect(m.known?.[0] ?? false).toBe(false);
      if (m.b && open.has(m.b)) expect(m.known?.[1] ?? false).toBe(false);
    }
  });

  it('knows nobody before any result, and says so quickly for twenty teams', () => {
    const start = Date.now();
    expect(nextRound(field(20), roundOne(field(20), {})).every((m) => !m.known)).toBe(true);
    expect(Date.now() - start).toBeLessThan(3000);
  });
});

describe('the qualifier at a moment', () => {
  it.each([[14, 1], [14, 3], [22, 4], [32, 6]])('%i teams, round %i paired: what was played stays as it was, the rest only gives the shape', (n, rounds) => {
    const ids = field(n);
    const { real, advanced } = played(ids, rounds, n * 31 + rounds);
    const q = buildQualifier(ids, [], real, { advanced });
    expect(q.after).toBe(rounds - 1);
    for (const m of real) expect(q.matches.find((x) => x.id === m.id)).toMatchObject({ a: m.a, b: m.b, round: m.round, stage: m.stage, state: m.done ? 'played' : 'next', ...(m.done ? { sa: m.sa, sb: m.sb } : {}) });
    expect(q.matches.filter((m) => m.round > rounds).every((m) => m.state === 'future')).toBe(true);
    expect(q.placements.map((p) => p.place)).toEqual(ids.map((_, i) => i + 1));
    expect(new Set(q.placements.map((p) => p.teamId)).size).toBe(n);
    expect(q.placements.filter((p) => p.lan).map((p) => p.place)).toEqual([1, 2, 3, 4]);
    // Drawn twice, the projection is the same.
    expect(buildQualifier(ids, [], real, { advanced })).toEqual(q);
  }, 60_000);

  it('never shows a projected pick at the Swiss cut as decided', () => {
    // Eighteen in the Swiss, five rounds: records level at the second place are settled by the organizer.
    const found = Array.from({ length: 12 }, (_, seed) => played(field(22), 6, seed)).filter((x) => x.advanced);
    expect(found.length).toBeGreaterThan(0);
    const { real, advanced } = found[0];
    const upTo = Math.max(...real.map((m) => m.round));
    const before = real.filter((m) => m.round < upTo);
    expect(buildQualifier(field(22), [], before, {}).tiebreak?.decided ?? false).toBe(false);
    const decided = buildQualifier(field(22), [], before, { advanced }).tiebreak!;
    expect([decided.decided, decided.advanced.filter((id) => advanced!.includes(id)).length]).toEqual([true, advanced!.length]);
  });

  it('takes the organizer’s four, in the order of their seeds, and the four best without them', () => {
    expect(buildQualifier(field(10), ['t9', 't2', 't5', 't1'], [], {}).groupA).toEqual(['t1', 't2', 't5', 't9']);
    expect(buildQualifier(field(10), ['t9', 'gone', 't5', 't1'], [], {}).groupA).toEqual(['t1', 't2', 't3', 't4']);
  });
});

describe('the LAN’s semifinals before they are drawn', () => {
  it('cross the seeded four with the qualifier’s final, and name a team once its place is certain', () => {
    const slots = (['a', 'b'] as const).flatMap((side) => [1, 2].map((position) => lanSeed(position, side, null).place));
    expect(slots).toEqual([1, 2, 4, 3]);
    const ids = field(14);
    const { real, advanced } = played(ids, 30, 5);
    const q = buildQualifier(ids, [], real, { advanced });
    expect(lanSeed(1, 'a', q).teamId).toBe(q.placements[0].teamId);
    expect(lanSeed(1, 'a', buildQualifier(ids, [], real.filter((m) => m.round === 1), {})).teamId).toBeNull();
  });
});
