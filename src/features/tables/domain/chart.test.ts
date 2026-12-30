import { describe, expect, it } from 'vitest';
import { buildQualifier } from '@/features/formats';
import { matchRow, played, season, stageRow } from '@/features/schedule/testing';
import { mulberry32, plan, seedSim, type LQConfig, type LQMatch } from '@/lib/lan-qualifier/engine';
import { CHART, chartOf, comingOf, movesOf, openRound, plainSwiss, rowLimits } from './chart';
import { TIE } from './chart-ids';

const field = (n: number) => Array.from({ length: n }, (_, i) => `t${i + 1}`);

/** A qualifier of `n` teams played by chance; its last round only paired. */
function qualifier(n: number, rounds: number, seed = 3) {
  const ids = field(n);
  const cfg: LQConfig = { groupA: ids.slice(0, 4), groupB: ids.slice(4), seed: Object.fromEntries(ids.map((id, i) => [id, i + 1])), placementRounds: 3 };
  const sim = seedSim(cfg.seed, n, mulberry32(seed));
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
  return buildQualifier(ids, ids.slice(0, 4), real, { advanced });
}

describe('the chart of a Swiss', () => {
  const q = qualifier(12, 3);
  const chart = chartOf(q);

  it('puts every match into the column of its round, once, the seeded four above', () => {
    const drawn = chart.cells.flatMap((c) => c.buckets.flatMap((b) => b.matches.map((m) => ({ id: m.id, col: c.col, round: m.round, band: c.band, stage: m.stage }))));
    expect(drawn.map((m) => m.id).sort()).toEqual(q.matches.map((m) => m.id).sort());
    for (const m of drawn) expect([m.col, m.band]).toEqual([m.round, m.stage === 'A' || m.stage === 'F' ? 'top' : 'bottom']);
    expect([chart.cols, chart.after, chart.bands]).toEqual([q.totalRounds, 2, ['top', 'bottom']]);
  });

  it('groups a round by the record its teams came with, the best first', () => {
    const second = chart.cells.find((c) => c.band === 'bottom' && c.col === 2)!;
    expect(second.buckets.map((b) => b.record)).toEqual(['1–0', '0–1']);
    for (const c of chart.cells) for (const b of c.buckets) for (const m of b.matches) expect(b.record.split(' / ')).toEqual([...new Set([m.recA, m.recB].slice(0, m.b ? 2 : 1).map((r) => r.join('–')))]);
  });

  it('names each part of the qualifier where it starts, once', () => {
    const labels = chart.cells.flatMap((c) => (c.label ? [[c.label, c.band]] : []));
    expect(labels).toEqual([['seeded', 'top'], ['final', 'top'], ['swiss', 'bottom'], ['places', 'bottom']]);
  });

  it('says who can still come to a group nobody has paired, where they are few', () => {
    const [early, late] = [qualifier(12, 1), qualifier(12, 2)];
    const drawn = [chartOf(early), chartOf(late)];
    const coming = comingOf(early, drawn[0]);
    // The seeded four can still come to each of their next three matches; eight of the Swiss say nothing.
    expect(coming.size).toBe(3);
    expect(comingOf(late, drawn[1]).size).toBeGreaterThan(0);
    expect(coming.size).toBeGreaterThan(0);
    for (const [id, teams] of coming) {
      const bucket = drawn[0].cells.flatMap((c) => c.buckets).find((b) => b.id === id)!;
      expect(teams.length).toBeLessThanOrEqual(6);
      // Whoever the projection sends there, and is not certain to play elsewhere, is among them.
      for (const m of bucket.matches) for (const team of [m.a, m.b]) if (team && !m.known?.[0] && !m.known?.[1]) expect(teams).toContain(team);
    }
    expect(openRound(q)).toBe(3);
  });

  it("follows every team from its first match to its last, through the tiebreak's box where there is one", () => {
    const moves = movesOf(q);
    for (const team of field(12)) {
      const mine = q.matches.filter((m) => m.a === team || m.b === team).sort((a, b) => a.round - b.round).map((m) => m.id);
      const road = moves.filter((m) => m.team === team);
      const inTie = q.tiebreak?.teams.includes(team) ?? false;
      expect(road.filter((m) => m.from !== TIE).map((m) => m.from)).toEqual(mine.slice(0, -1));
      expect(road.filter((m) => m.to !== TIE).map((m) => m.to)).toEqual(mine.slice(1));
      expect(road.some((m) => m.to === TIE)).toBe(inTie);
    }
    expect(moves.filter((m) => m.from.startsWith('r1-')).every((m) => m.tone !== 'open' && m.shown)).toBe(true);
    expect(moves.filter((m) => m.from.startsWith('r3-')).every((m) => m.tone === 'open')).toBe(true);
  });

  it('says where a team ends only once its place is certain', () => {
    // After two rounds one place is: the winner of the two seeded winners is on the LAN.
    expect([...chart.ends.values()]).toEqual([{ lan: true, place: 1 }]);
    const over = qualifier(12, 9);
    const ends = [...chartOf(over).ends.values()];
    expect(ends.map((e) => e.place).sort((a, b) => a - b)).toEqual(over.placements.filter((p) => p.round <= over.after).map((p) => p.place).sort((a, b) => a - b));
    expect(ends.filter((e) => e.lan).length).toBeGreaterThanOrEqual(2);
  });
});

describe('an end shown in the chart', () => {
  /** A qualifier stopped in the middle of a round, and the ways it can go on from there. */
  function stopped(seed: number, rounds: number, open: number) {
    const ids = field(12);
    const cfg: LQConfig = { groupA: ids.slice(0, 4), groupB: ids.slice(4), seed: Object.fromEntries(ids.map((id, i) => [id, i + 1])), placementRounds: 3 };
    const go = (real: LQMatch[], to: number, by: number, advanced: string[] | null) => {
      const sim = seedSim({}, 12, mulberry32(by));
      const out = real.map((m) => { if (m.done) return m; const [sa, sb] = sim.play(m.a, m.b!); return { ...m, sa, sb, done: true, winner: sa > sb ? m.a : m.b }; });
      let on = advanced;
      for (let round = Math.max(0, ...out.map((m) => m.round)) + 1; round <= to; round++) {
        let p = plan(cfg, out, { advanced: on }, round);
        if (p.kind === 'decide') { on = sim.pick(p.teams, p.spots); p = plan(cfg, out, { advanced: on }, round); }
        if (p.kind !== 'pairings') break;
        out.push(...p.pairings.map((pr, i): LQMatch => { const [sa, sb] = pr.b ? sim.play(pr.a, pr.b) : [2, 0]; return { id: `r${round}-${i}`, stage: pr.stage, slot: pr.slot, round, a: pr.a, b: pr.b, sa, sb, done: true, winner: sa > sb ? pr.a : pr.b }; }));
      }
      return { real: out, advanced: on };
    };
    const { real, advanced } = go([], rounds, seed, null);
    // The last matches of the round are still to be played.
    const last = real.filter((m) => m.round === rounds && m.b).slice(-open).map((m) => m.id);
    const now = real.map((m): LQMatch => (last.includes(m.id) ? { ...m, sa: 0, sb: 0, done: false, winner: null } : m));
    return { ends: chartOf(buildQualifier(ids, cfg.groupA, now, { advanced })).ends, finals: [1, 2, 3, 4].map((by) => { const over = go(now, 30, by, advanced); return buildQualifier(ids, cfg.groupA, over.real, { advanced: over.advanced }).placements; }) };
  }

  it('is never taken back, however the open matches end', () => {
    let shown = 0;
    let hidden = 0;
    for (let seed = 0; seed < 6; seed++) for (const rounds of [2, 3, 4, 5, 6, 7]) for (const open of [1, 2]) {
      const { ends, finals } = stopped(seed, rounds, open);
      for (const [key, end] of ends) {
        const team = key.slice(key.lastIndexOf(':') + 1);
        for (const places of finals) expect(places.find((p) => p.teamId === team), `${seed} ${rounds} ${open} ${key}`).toMatchObject({ place: end.place, lan: end.lan });
        shown++;
      }
      if (ends.size < 12) hidden++;
    }
    expect([shown > 50, hidden > 20]).toEqual([true, true]);
  });
});

describe('how tall a row of the chart may be', () => {
  /** The tallest pair of columns with rows of a height, laid out one by one. */
  const height = (chart: ReturnType<typeof chartOf>, row: number) => {
    const column = (band: string, col: number) => {
      const { buckets } = chart.cells.find((c) => c.band === band && c.col === col)!;
      return buckets.reduce((sum, b) => sum + CHART.record + (b.tie ? 2 + b.tie.teams.length * row : b.matches.length * (2 * row + CHART.between) + (b.matches.length - 1) * CHART.cardGap), 0) + Math.max(0, buckets.length - 1) * CHART.bucketGap;
    };
    const tall = chart.bands.map((band) => Math.max(...Array.from({ length: chart.cols }, (_, i) => column(band, i + 1))));
    return CHART.head + chart.bands.length * CHART.label + (chart.bands.length - 1) * CHART.bandGap + tall.reduce((a, b) => a + b, 0);
  };

  it.each([8, 10, 12, 16, 22, 32])('fits a page exactly at the limit it gives, for %i teams', (n) => {
    const chart = chartOf(qualifier(n, 2));
    const limits = rowLimits(chart);
    const row = Math.min(...limits.map((l) => (CHART.height - l.fixed) / l.rows));
    expect(height(chart, row)).toBeCloseTo(CHART.height, 5);
    for (const at of [CHART.minRow, 40, CHART.maxRow]) expect(Math.max(...limits.map((l) => l.fixed + l.rows * at))).toBeCloseTo(height(chart, at), 5);
  });
});

describe('a Swiss without a LAN', () => {
  const swiss = (over = {}) => season('swiss', [
    matchRow({ id: 'a', teamAId: 'a', teamBId: 'b', ...played(2, 0) }), matchRow({ id: 'b', teamAId: 'c', teamBId: null, status: 'bye' }),
    matchRow({ id: 'c', round: 2, teamAId: 'a', teamBId: 'c' }),
  ], { stages: [stageRow({ kind: 'swiss', plannedRounds: 4, ...over })] });

  it('is the lower half alone, with room for the planned rounds and a free pass as a win', () => {
    const q = plainSwiss(swiss());
    const chart = chartOf(q);
    expect([chart.bands, chart.cols, chart.after, chart.cells.map((c) => c.label)]).toEqual([['bottom'], 4, 1, [null, null, null, null]]);
    expect(chart.cells[1].buckets.map((b) => b.record)).toEqual(['1–0']);
    expect(chart.ends.size).toBe(0);
  });
});
