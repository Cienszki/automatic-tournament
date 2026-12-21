import { describe, expect, it } from 'vitest';
import type { SeasonMatch } from './cut';
import { HOUR } from './time';
import { buildUnits, currentUnit } from './units';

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
