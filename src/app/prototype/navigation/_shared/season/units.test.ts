import { describe, expect, it } from 'vitest';
import type { SeasonMatch } from './cut';
import { HOUR } from './time';
import { buildUnits, currentUnit, unitByKey } from './units';

const ZONE = 'Europe/Warsaw';
/** Monday 22 June 2026, 18:00 in Warsaw. */
const MON = Date.UTC(2026, 5, 22, 16);
const day = (n: number, hours = 0) => MON + n * 24 * HOUR + hours * HOUR;

let next = 0;
function match(over: Partial<SeasonMatch>): SeasonMatch {
  const id = over.id ?? `m${++next}`;
  const at = over.at === undefined ? day(0) : over.at;
  return {
    id, slug: id, stageId: 'main', stageKind: 'round_robin', groupId: null, round: 1, matchday: null, kind: 'regular', replacesMatchId: null,
    a: 'a', b: 'b', feederA: null, feederB: null, bestOf: 3, bye: false, at, start: at ?? 0, end: (at ?? 0) + 2 * HOUR,
    status: 'upcoming', scoreA: null, scoreB: null, winnerId: null, forfeit: false, side: null, position: 0, code: null,
    nextWinner: null, nextLoser: null, lqStage: null, lqSlot: null, games: [], invented: false, place: { kind: 'match', id },
    ...over,
  } as SeasonMatch;
}

describe('the steps of a league and a Swiss', () => {
  it('cuts a league into matchdays, with the playoffs after them', () => {
    const units = buildUnits('league', [
      match({ id: 'k1', matchday: 1 }), match({ id: 'k2', matchday: 2, at: day(7) }),
      match({ id: 'p', stageKind: 'bracket', round: 1, at: day(14) }),
    ], ZONE, 0, false);
    expect(units.map((u) => [u.key, u.label, u.group])).toEqual([['k1', 'Kolejka 1', 'Kolejki'], ['k2', 'Kolejka 2', 'Kolejki'], ['p1', 'Playoffy, runda 1', 'Playoffy']]);
  });
  it('gives a Swiss every round, a round not paired yet waiting for the one before', () => {
    const units = buildUnits('swiss', [match({ id: 'r1', stageKind: 'swiss', round: 1 })], ZONE, 3, true);
    expect(units.map((u) => [u.key, u.label, u.pending ?? 0])).toEqual([['r1', 'Runda 1', 0], ['r2', 'Runda 2', 1], ['r3', 'Runda 3', 2]]);
  });
  it('puts the LAN after the Swiss rounds as one step', () => {
    const units = buildUnits('swiss', [match({ stageKind: 'swiss' }), match({ stageKind: 'bracket', round: 1 }), match({ stageKind: 'bracket', round: 2 })], ZONE, 1, true);
    expect(units.map((u) => [u.key, u.label, u.matches.length])).toEqual([['r1', 'Runda 1', 1], ['lan', 'Finały LAN', 2]]);
  });
  it('opens on the step with something live or still to play, else the last', () => {
    const done = { status: 'done' as const, scoreA: 2, scoreB: 0, winnerId: 'a' };
    const units = buildUnits('league', [match({ matchday: 1, ...done }), match({ matchday: 2, at: day(7) }), match({ matchday: 3, at: day(14) })], ZONE, 0, false);
    expect(currentUnit(units, day(1), ZONE)).toBe(1);
    const over = buildUnits('league', [match({ matchday: 1, ...done }), match({ matchday: 2, at: day(7), ...done })], ZONE, 0, false);
    expect(currentUnit(over, day(30), ZONE)).toBe(1);
  });
});

describe('the calendar of an MMR-limited tournament', () => {
  const list = [0, 0.5, 1, 2, 3, 4, 7, 8, 9, 15, 16].map((n, i) => match({ id: `c${String(i).padStart(2, '0')}`, at: day(n), groupId: 'A' }));
  const units = buildUnits('mmr-limited', [...list].reverse(), ZONE, 0, false);
  it('puts every dated match in date order, five to a column, named by its dates', () => {
    expect(units.map((u) => u.matches.map((m) => m.id))).toEqual([['c00', 'c01', 'c02', 'c03', 'c04'], ['c05', 'c06', 'c07', 'c08', 'c09'], ['c10']]);
    expect(units.map((u) => [u.key, u.short, u.label])).toEqual([
      ['2026-06-22', '22–25 cze', '22–25 czerwca'], ['2026-06-26', '26 cze – 7 lip', '26 czerwca – 7 lipca'], ['2026-07-08', '8 lip', '8 lipca'],
    ]);
  });
  it('keeps date order inside a column, a live match included', () => {
    const live = buildUnits('mmr-limited', [match({ id: 'x', at: day(0) }), match({ id: 'y', at: day(1), status: 'live' })], ZONE, 0, false);
    expect(live[0].matches.map((m) => m.id)).toEqual(['x', 'y']);
  });
  it('leaves out byes and matches without a date', () => {
    const some = buildUnits('mmr-limited', [match({ id: 'a' }), match({ id: 'b', at: null }), match({ id: 'c', status: 'bye' })], ZONE, 0, false);
    expect(some.flatMap((u) => u.matches.map((m) => m.id))).toEqual(['a']);
  });
  it('gives two columns that start on one day their own addresses', () => {
    const busy = buildUnits('mmr-limited', Array.from({ length: 7 }, (_, i) => match({ id: `d${i}`, at: day(0, i * 0.1) })), ZONE, 0, false);
    expect(busy.map((u) => u.key)).toEqual(['2026-06-22', '2026-06-22-2']);
  });
  it('opens on the column with the next match, and an old address of a day on its column', () => {
    const played = buildUnits('mmr-limited', list.map((m, i) => (i < 6 ? { ...m, status: 'done' as const, scoreA: 2, scoreB: 1, winnerId: 'a' } : m)), ZONE, 0, false);
    expect(currentUnit(played, day(3, 4), ZONE)).toBe(1);
    expect(unitByKey(units, '2026-06-30', ZONE)?.key).toBe('2026-06-26');
    expect(unitByKey(units, '2026-07-05', ZONE)).toBeNull();
    expect(unitByKey(units, '2026-06-26', ZONE)?.key).toBe('2026-06-26');
  });
  it('separates the playoffs from the group stage in the tabs', () => {
    const cup = buildUnits('mmr-limited', [0, 1, 2, 3, 4, 20].map((n) => match({ at: day(n), stageKind: n > 10 ? 'bracket' : 'round_robin' })), ZONE, 0, false);
    expect(cup.map((u) => u.group)).toEqual(['Faza grupowa', 'Playoffy']);
  });
});
