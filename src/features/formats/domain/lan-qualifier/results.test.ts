import { describe, expect, it } from 'vitest';
import { qualifierResults, sentOn, type QualifierRow } from './results';

const row = (o: Partial<QualifierRow>): QualifierRow => ({
  id: 'm', kind: 'regular', code: null, round: 1, teamAId: 'a', teamBId: 'b', status: 'completed', scoreA: 2, scoreB: 1, winnerTeamId: 'a', ...o,
});
const stages = (rows: QualifierRow[], openTeams = 8) => qualifierResults(rows, openTeams).map((m) => m.stage);

describe('the stored matches of a LAN qualifier', () => {
  it('belong to a part by their slot and round', () => {
    expect(stages([row({ code: 'o1' }), row({ round: 3 }), row({ code: 'w', round: 5 }), row({ round: 4 }), row({ code: 'tb', round: 7 })])).toEqual(['A', 'B', 'F', 'P', 'P']);
    // Nine teams and more play a fourth Swiss round, and the final starts after it.
    expect(stages([row({ round: 4 }), row({ code: 'o1', round: 4 }), row({ code: 'o1', round: 5 })], 9)).toEqual(['B', 'A', 'F']);
  });

  it('count a free pass as won, a result only when it is over, and no match beside the format', () => {
    const [bye, live, draw] = qualifierResults([
      row({ status: 'bye', teamBId: null, scoreA: null, scoreB: null, winnerTeamId: null }), row({ status: 'live', winnerTeamId: null }), row({ winnerTeamId: null, scoreA: 1, scoreB: 2 }),
    ], 8);
    expect(bye).toMatchObject({ b: null, done: true, winner: 'a' });
    expect(live).toMatchObject({ done: false, winner: null, sa: 0, sb: 0 });
    expect(draw.winner).toBe('b');
    expect(stages([row({ status: 'void' }), row({ kind: 'showmatch' }), row({ teamAId: null, teamBId: null })])).toEqual([]);
  });

  it("send on the organizer's pick, else the two new teams of the final", () => {
    const final = qualifierResults([row({ code: 'o1', round: 4, teamAId: 's3', teamBId: 'x' }), row({ code: 'o2', round: 4, teamAId: 's4', teamBId: 'y' })], 8);
    const four = ['s1', 's2', 's3', 's4'];
    expect(sentOn(['p'], final, four)).toEqual(['p']);
    expect(sentOn(null, final, four)).toEqual(['x', 'y']);
    expect(sentOn([], [], four)).toBeNull();
  });
});
