// The qualifier's tables at each part of it, on PDL S2's own rounds (the parity test compares the
// numbers): which tables there are, in which order their teams stand, who goes on. The engine that
// pairs the rounds says who really goes on.
import { describe, expect, it } from 'vitest';
import { buildQualifier, type QualifierResult } from '@/features/formats';
import { matchRow, stageRow, testView } from '@/features/schedule/testing';
import { derive, mulberry32, plan, scheduleOf, seedSim, type LQConfig, type LQMatch } from '@/lib/lan-qualifier/engine';
import { movesOf } from './chart';
import { TIE } from './chart-ids';
import { qualifierSections, type QualifierSection } from './sections';
import type { TablesView } from './view';

const field = (n: number) => Array.from({ length: n }, (_, i) => `t${i + 1}`);
const config = (ids: string[]): LQConfig => ({ groupA: ids.slice(0, 4), groupB: ids.slice(4), seed: Object.fromEntries(ids.map((id, i) => [id, i + 1])), placementRounds: 3 });

interface Played { ids: string[]; cfg: LQConfig; real: LQMatch[]; advanced: string[] | null }

/** A qualifier of `n` teams after `rounds` rounds, played by chance; the organizer decides as soon as he must. */
function play(rounds: number, n = 12, seed = 5): Played {
  const ids = field(n);
  const cfg = config(ids);
  const sim = seedSim(cfg.seed, n, mulberry32(seed));
  const real: LQMatch[] = [];
  let advanced: string[] | null = null;
  for (let round = 1; round <= rounds; round++) {
    let p = plan(cfg, real, { advanced }, round);
    if (p.kind === 'decide') { advanced = sim.pick(p.teams, p.spots); p = plan(cfg, real, { advanced }, round); }
    if (p.kind !== 'pairings') break;
    real.push(...p.pairings.map((pr, i): LQMatch => { const [sa, sb] = pr.b ? sim.play(pr.a, pr.b) : [2, 0]; return { id: `r${round}-${i}`, stage: pr.stage, slot: pr.slot, round, a: pr.a, b: pr.b, sa, sb, done: true, winner: sa > sb ? pr.a : pr.b }; }));
  }
  return { ids, cfg, real, advanced };
}

function viewOf({ ids, cfg, real }: Played, advanced: string[] | null): TablesView {
  const schedule = testView('swiss', real.map((m) => matchRow({
    id: m.id, round: m.round, teamAId: m.a, teamBId: m.b, status: !m.b ? 'bye' : m.done ? 'completed' : 'scheduled', scoreA: m.done ? m.sa : null, scoreB: m.done ? m.sb : null, winnerTeamId: m.winner,
  })), { stages: [stageRow({ kind: 'swiss' })] });
  const qualifier = { view: buildQualifier(ids, cfg.groupA, real as QualifierResult[], { advanced }), field: ids, stageOf: Object.fromEntries(real.map((m) => [m.id, m.stage])) };
  return { schedule, qualifier } as unknown as TablesView;
}
const after = (rounds: number, n?: number, seed?: number): TablesView => { const p = play(rounds, n, seed); return viewOf(p, p.advanced); };

const teams = (s: Pick<QualifierSection, 'rows'>) => s.rows.map((r) => r.teamId);
const section = (view: TablesView, id: string) => qualifierSections(view).find((s) => s.id === id)!;
/** Every `k` of `ids`. */
const picks = (ids: string[], k: number): string[][] => (k === 0 ? [[]] : ids.flatMap((id, i) => picks(ids.slice(i + 1), k - 1).map((rest) => [id, ...rest])));
/** The Swiss part over and nobody chosen yet, with fields and results of many kinds. */
const CUTS = [8, 10, 12, 13, 14, 16, 20].flatMap((n) => Array.from({ length: 8 }, (_, seed) => { const { finalStart } = scheduleOf(config(field(n))); return { n, seed, start: finalStart, cut: play(finalStart - 1, n, seed) }; }));

describe("the qualifier's tables", () => {
  it('are the seeded four and the Swiss field while they play', () => {
    const [seeded, swiss] = qualifierSections(after(2));
    expect([seeded.id, seeded.rows.length, seeded.lines]).toEqual(['seeded', 4, [{ after: 2, kind: 'lan', tone: 'in' }, { after: 4, kind: 'qualifierFinal', tone: 'step' }]]);
    expect([swiss.id, swiss.rows.length, swiss.lines]).toEqual(['swiss', 8, [{ after: 2, kind: 'qualifierFinal', tone: 'in' }, { after: 8, kind: 'places', tone: 'step' }]]);
  });

  it('order the teams by series, then by the difference of games, then by seed', () => {
    for (const rounds of [1, 2]) for (let seed = 0; seed < 8; seed++) for (const { rows } of qualifierSections(after(rounds, 12, seed))) {
      const keys = rows.map((r) => [-(r.wins - r.losses), -(r.gamesWon - r.gamesLost), Number(r.teamId.slice(1))]);
      expect(keys).toEqual([...keys].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]));
      rows.forEach((r, i) => expect(r.place).toBe(1 + keys.findIndex((k) => k[0] === keys[i][0] && k[1] === keys[i][1])));
    }
    // Both happen in these: level series parted by games, and teams level on both.
    const { rows } = section(after(1), 'swiss');
    expect(new Set(rows.map((r) => `${r.wins}`)).size).toBeLessThan(new Set(rows.map((r) => r.place)).size);
    expect(new Set(rows.map((r) => r.place)).size).toBeLessThan(rows.length);
  });

  it('then the final and the matches for places, which start at 7', () => {
    const sections = qualifierSections(after(5));
    expect(sections.map((s) => [s.id, s.rows.length])).toEqual([['seeded', 4], ['final', 4], ['places', 6]]);
    expect(sections[2].rows[0].place).toBe(7);
  });

  it('and at the end one final order from the first place to the last, four of it on the LAN', () => {
    for (const n of [12, 14]) {
      const over = play(20, n);
      const [order, ...others] = qualifierSections(viewOf(over, over.advanced));
      expect([order.id, others]).toEqual(['order', []]);
      const { placements } = derive(over.cfg, over.real, { advanced: over.advanced });
      expect(order.rows.map((r) => [r.place, r.teamId])).toEqual(placements.map((p) => [p.place, p.teamId]));
      expect(order.rows.map((r) => r.place)).toEqual(field(n).map((_, i) => i + 1));
      expect(order.lines).toEqual([{ after: 4, kind: 'lan', tone: 'in' }, { after: n, kind: 'out', tone: 'out' }]);
    }
  });
});

describe('the Swiss cut', () => {
  const open = CUTS.filter(({ cut, start }) => plan(cut.cfg, cut.real, {}, start).kind === 'decide');

  it('is reached with and without teams level at it', () => {
    expect(open.length).toBeGreaterThan(10);
    expect(open.length).toBeLessThan(CUTS.length);
  });

  it('while the organizer decides: the level teams share the place, by seed as in the chart, and no line runs through them', () => {
    for (const { cut, start } of open) {
      const p = plan(cut.cfg, cut.real, {}, start);
      if (p.kind !== 'decide') throw new Error('no tie');
      const view = viewOf(cut, null);
      const { rows, lines } = section(view, 'swiss');
      const place = 2 - p.spots + 1;
      expect(lines).toEqual([]);
      expect(rows.filter((r) => r.place === place).map((r) => r.teamId)).toEqual(p.teams);
      expect(teams({ rows }).slice(place - 1, place - 1 + p.teams.length)).toEqual(p.teams);
      // The chart's box holds the same teams and lights nobody.
      const q = view.qualifier!.view!;
      expect(q.tiebreak).toMatchObject({ teams: p.teams, decided: false });
      expect(new Set(movesOf(q).filter((m) => m.from === TIE).map((m) => m.tone))).toEqual(new Set(['open']));
    }
  });

  it('once decided, whoever is chosen: over the line stand exactly the teams that play the final', () => {
    let tried = 0;
    for (const { cut, start } of open) {
      const p = plan(cut.cfg, cut.real, {}, start);
      if (p.kind !== 'decide') throw new Error('no tie');
      for (const advanced of picks(p.teams, p.spots)) {
        tried++;
        const next = plan(cut.cfg, cut.real, { advanced }, start);
        if (next.kind !== 'pairings') throw new Error('no final');
        const finalists = next.pairings.filter((x) => x.stage === 'F').flatMap((x) => [x.a, x.b!]).filter((id) => !cut.cfg.groupA.includes(id));
        const view = viewOf(cut, advanced);
        const { rows, lines } = section(view, 'swiss');
        expect(lines).toEqual([{ after: 2, kind: 'qualifierFinal', tone: 'in' }, { after: rows.length, kind: 'places', tone: 'step' }]);
        expect(teams({ rows }).slice(0, 2).sort()).toEqual([...finalists].sort());
        const [on, off] = [rows.filter((r) => advanced.includes(r.teamId)), rows.filter((r) => p.teams.includes(r.teamId) && !advanced.includes(r.teamId))];
        expect([new Set(on.map((r) => r.place)), new Set(off.map((r) => r.place))]).toEqual([new Set([3 - p.spots]), new Set([3])]);
        // In the chart the chosen leave the box as winners and the rest as beaten.
        const out = movesOf(view.qualifier!.view!).filter((m) => m.from === TIE);
        expect(out.filter((m) => m.tone === 'won').map((m) => m.team).sort()).toEqual([...advanced].sort());
        expect(out.filter((m) => m.tone === 'lost').map((m) => m.team).sort()).toEqual(teams({ rows: off }).sort());
      }
    }
    expect(tried).toBeGreaterThan(40);
  });

  it('without teams level at it: the line stands after the two that play the final', () => {
    for (const { cut, start } of CUTS.filter((x) => !open.includes(x))) {
      const { rows, lines } = section(viewOf(cut, null), 'swiss');
      const next = plan(cut.cfg, cut.real, {}, start);
      const finalists = next.kind === 'pairings' ? next.pairings.filter((x) => x.stage === 'F').flatMap((x) => [x.a, x.b!]) : [];
      expect([lines.map((l) => l.after), teams({ rows }).slice(0, 2).every((id) => finalists.includes(id))]).toEqual([[2, rows.length], true]);
    }
  });

  it('is not there while a Swiss match is open, and there as soon as they are over, whatever the seeded four still play', () => {
    for (const { cut } of open.slice(0, 6)) {
      const last = (stage: string) => [...cut.real].reverse().find((m) => m.stage === stage && m.b)!;
      const without = (m: LQMatch): Played => ({ ...cut, real: cut.real.map((x) => (x === m ? { ...x, done: false, winner: null, sa: 0, sb: 0 } : x)) });
      expect(section(viewOf(without(last('B')), null), 'swiss').lines).toHaveLength(2);
      const early = viewOf(without(last('A')), null);
      expect(section(early, 'swiss').lines).toEqual([]);
      expect(movesOf(early.qualifier!.view!).filter((m) => m.to === TIE).every((m) => m.shown)).toBe(true);
    }
  });
});

describe('the matches for places', () => {
  it('leave level teams level once their rounds are over, until the matches between them are played', () => {
    let level = 0;
    for (const { n, seed } of CUTS) {
      const { placementEnd } = scheduleOf(config(field(n)));
      for (let round = placementEnd; round < placementEnd + 4; round++) {
        const p = play(round, n, seed);
        const found = section(viewOf(p, p.advanced), 'places');
        if (!found) break;
        const d = derive(p.cfg, p.real, { advanced: p.advanced });
        expect(teams(found)).toEqual(d.restOrder);
        // Teams share a place exactly while the engine still has them play one another.
        const next = plan(p.cfg, p.real, { advanced: p.advanced }, round + 1);
        const playing = new Set(next.kind === 'pairings' ? next.pairings.filter((x) => x.slot === 'tb').flatMap((x) => [x.a, x.b!]) : []);
        const shared = found.rows.filter((r) => found.rows.some((o) => o !== r && o.place === r.place));
        for (const id of playing) expect(teams({ rows: shared })).toContain(id);
        // The best seed of an odd group sits a round out: at most one more than those who play.
        for (const place of new Set(shared.map((r) => r.place))) expect(shared.filter((r) => r.place === place && !playing.has(r.teamId)).length).toBeLessThanOrEqual(1);
        level += shared.length;
      }
    }
    expect(level).toBeGreaterThan(20);
  });
});
