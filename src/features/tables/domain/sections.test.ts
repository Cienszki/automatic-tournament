// The qualifier's tables at each part of it, on PDL S2's own teams and rounds (the parity test
// compares the numbers): which tables there are, in which order their teams stand, who goes on.
import { describe, expect, it } from 'vitest';
import { buildQualifier, type QualifierResult } from '@/features/formats';
import { matchRow, stageRow, testView } from '@/features/schedule/domain/testing';
import { mulberry32, plan, seedSim, type LQConfig, type LQMatch } from '@/lib/lan-qualifier/engine';
import { qualifierSections } from './sections';
import type { TablesView } from './view';

const ids = Array.from({ length: 12 }, (_, i) => `t${i + 1}`);
const cfg: LQConfig = { groupA: ids.slice(0, 4), groupB: ids.slice(4), seed: Object.fromEntries(ids.map((id, i) => [id, i + 1])), placementRounds: 3 };

/** The view after `rounds` rounds, all played by chance. */
function after(rounds: number): TablesView {
  const sim = seedSim(cfg.seed, 12, mulberry32(5));
  const real: LQMatch[] = [];
  let advanced: string[] | null = null;
  for (let round = 1; round <= rounds; round++) {
    let p = plan(cfg, real, { advanced }, round);
    if (p.kind === 'decide') { advanced = sim.pick(p.teams, p.spots); p = plan(cfg, real, { advanced }, round); }
    if (p.kind !== 'pairings') break;
    real.push(...p.pairings.map((pr, i): LQMatch => { const [sa, sb] = pr.b ? sim.play(pr.a, pr.b) : [2, 0]; return { id: `r${round}-${i}`, stage: pr.stage, slot: pr.slot, round, a: pr.a, b: pr.b, sa, sb, done: true, winner: sa > sb ? pr.a : pr.b }; }));
  }
  const schedule = testView('swiss', real.map((m) => matchRow({ id: m.id, round: m.round, teamAId: m.a, teamBId: m.b, status: m.b ? 'completed' : 'bye', scoreA: m.sa, scoreB: m.sb, winnerTeamId: m.winner })), { stages: [stageRow({ kind: 'swiss' })] });
  const qualifier = { view: buildQualifier(ids, cfg.groupA, real as QualifierResult[], { advanced }), field: ids, stageOf: Object.fromEntries(real.map((m) => [m.id, m.stage])) };
  return { schedule, qualifier } as unknown as TablesView;
}

describe("the qualifier's tables", () => {
  it('are the seeded four and the Swiss field while they play', () => {
    const [seeded, swiss] = qualifierSections(after(2));
    expect([seeded.id, seeded.rows.length, seeded.lines]).toEqual(['seeded', 4, [{ after: 2, kind: 'lan', tone: 'in' }]]);
    expect([swiss.id, swiss.rows.length, swiss.lines]).toEqual(['swiss', 8, [{ after: 2, kind: 'qualifierFinal', tone: 'in' }]]);
    for (const { rows } of [seeded, swiss]) rows.forEach((r, i) => { if (i) expect(rows[i - 1].wins - rows[i - 1].losses).toBeGreaterThanOrEqual(r.wins - r.losses); });
  });

  it('then the final and the matches for places, which start at 7', () => {
    const sections = qualifierSections(after(5));
    expect(sections.map((s) => [s.id, s.rows.length])).toEqual([['seeded', 4], ['final', 4], ['places', 6]]);
    expect(sections[2].rows[0].place).toBe(7);
  });

  it('and at the end one final order, four of it on the LAN, every team once', () => {
    const sections = qualifierSections(after(12));
    expect(sections.map((s) => s.id)).toEqual(['order']);
    expect(sections[0].rows.map((r) => r.teamId).sort()).toEqual([...ids].sort());
    expect(sections[0].lines).toEqual([{ after: 4, kind: 'lan', tone: 'in' }]);
  });

  it('shares a place between teams level on series and games', () => {
    const { rows } = qualifierSections(after(1))[1];
    const level = rows.filter((r) => rows.some((o) => o !== r && o.wins === r.wins && o.gamesWon - o.gamesLost === r.gamesWon - r.gamesLost));
    for (const r of level) expect(rows.filter((o) => o.place === r.place).length).toBeGreaterThan(1);
  });
});
