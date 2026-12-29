import { describe, expect, it } from 'vitest';
import { computeStandings } from '../standings';
import { ROUND_ROBIN_DEFAULT } from '../ranking/defaults';
import type { StandingRow, StandingsMatch, TiebreakerValue } from '../ranking/types';
import { tieNotes } from './ties';

const row = (teamId: string, points: number, tiebreakers: TiebreakerValue[], played = 3): StandingRow => ({
  teamId, teamName: teamId, place: 1, sharedPlace: false, tiebreakers,
  record: { played, wins: 0, draws: 0, losses: 0, gamesWon: 0, gamesLost: 0, points, neustadtl: 0, buchholz: 0 },
});

describe('why level teams stand in their order', () => {
  it('lists the rules that were applied to them, what each gave and which decided', () => {
    const notes = tieNotes([
      row('a', 9, []),
      row('b', 6, [{ rule: 'head_to_head', value: 3 }]),
      row('c', 6, [{ rule: 'head_to_head', value: 0 }, { rule: 'neustadtl', value: 7.5 }]),
      row('d', 6, [{ rule: 'head_to_head', value: 0 }, { rule: 'neustadtl', value: 4 }]),
    ]);
    expect(notes.has('a')).toBe(false);
    expect(notes.get('c')).toBe(notes.get('b'));
    expect(notes.get('b')).toEqual({
      rules: ['head_to_head', 'neustadtl'],
      rows: [{ teamId: 'b', values: [3, null], by: 0 }, { teamId: 'c', values: [0, 7.5], by: 1 }, { teamId: 'd', values: [0, 4], by: null }],
    });
  });

  it('says nothing before the first match, nor of teams no rule was asked about', () => {
    expect(tieNotes([row('a', 0, [{ rule: 'lower_mmr', value: 1 }], 0), row('b', 0, [{ rule: 'lower_mmr', value: 2 }], 0)]).size).toBe(0);
    expect(tieNotes([row('a', 3, []), row('b', 3, [])]).size).toBe(0);
  });

  it('decides as the table itself does', () => {
    const match = (id: string, teamAId: string, teamBId: string, scoreA: number, scoreB: number): StandingsMatch => ({ id, teamAId, teamBId, scoreA, scoreB, status: 'completed', kind: 'regular', replaced: false, round: 1 });
    const { rows } = computeStandings({
      teams: ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id })), rules: ROUND_ROBIN_DEFAULT,
      matches: [match('1', 'a', 'b', 0, 2), match('2', 'a', 'c', 2, 0), match('3', 'b', 'd', 0, 2), match('4', 'c', 'd', 0, 2), match('5', 'a', 'd', 2, 0), match('6', 'b', 'c', 2, 0)],
    });
    for (const note of tieNotes(rows).values()) {
      note.rows.forEach((r, i) => {
        if (r.by === null) return;
        expect(r.values[r.by]).not.toBe(note.rows[i + 1].values[r.by]);
        expect(r.values.slice(0, r.by)).toEqual(note.rows[i + 1].values.slice(0, r.by));
      });
    }
  });
});
