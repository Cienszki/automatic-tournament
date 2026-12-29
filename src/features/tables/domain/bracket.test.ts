import { describe, expect, it } from 'vitest';
import type { SeasonMatch } from '@/features/schedule';
import { matchRow, played, season } from '@/features/schedule/testing';
import { emptyBracket, nearMatches, nextSlots, openSlot } from './bracket';

/** Four teams, double elimination: two openers, the upper final, the losers' match, the lower final, the grand final. */
const bracket = (first = {}): readonly SeasonMatch[] => {
  const m = (id: string, side: 'upper' | 'lower' | 'final', round: number, position: number, over = {}) => matchRow({ id, stageId: 'playoffs', bracketSide: side, round, bracketPosition: position, teamAId: null, teamBId: null, ...over });
  const to = (winner: string | null, ws: 'a' | 'b' | null, loser: string | null = null, ls: 'a' | 'b' | null = null) => ({ nextWinnerMatchId: winner, nextWinnerSlot: ws, nextLoserMatchId: loser, nextLoserSlot: ls });
  return season('mmr-limited', [
    m('u1', 'upper', 1, 1, { teamAId: 'a', teamBId: 'b', ...to('uf', 'a', 'l1', 'a'), ...first }), m('u2', 'upper', 1, 2, { teamAId: 'c', teamBId: 'd', ...to('uf', 'b', 'l1', 'b') }),
    m('uf', 'upper', 2, 1, to('gf', 'a', 'lf', 'b')), m('l1', 'lower', 1, 1, to('lf', 'a')), m('lf', 'lower', 2, 1, to('gf', 'b')), m('gf', 'final', 1, 1),
  ]).matches;
};
const byId = (list: readonly SeasonMatch[]) => new Map(list.map((m) => [m.id, m]));

describe('an open place of a bracket', () => {
  it('shows who can still come: the two of the match before, or the match a loser comes down from', () => {
    const map = byId(bracket());
    expect(openSlot(map, map.get('uf')!, 'b')).toEqual({ down: false, teams: ['c', 'd'], from: 'u2' });
    expect(openSlot(map, map.get('l1')!, 'a')).toEqual({ down: true, teams: ['a', 'b'], from: 'u1' });
    expect(openSlot(map, map.get('gf')!, 'a')).toMatchObject({ down: false, teams: ['a', 'b', 'c', 'd'] });
    // Every team can still come there.
    expect(openSlot(map, map.get('u1')!, 'a')).toBeNull();
  });

  it('knows the winner once the match before is over, also before the team was written into it', () => {
    const map = byId(bracket({ ...played(2, 0), winnerTeamId: 'a' }));
    expect(openSlot(map, map.get('uf')!, 'a')?.teams).toEqual(['a']);
    expect(openSlot(map, map.get('uf')!, 'b')?.teams).toEqual(['c', 'd']);
    expect(openSlot(map, map.get('l1')!, 'a')?.teams).toEqual(['b']);
  });

  it('is closed where the loser of a free pass would come: it waits for nobody and lights nothing, and the next places keep their crests', () => {
    const list = bracket({ teamBId: null, status: 'bye', winnerTeamId: 'a' });
    const map = byId(list);
    expect(openSlot(map, map.get('l1')!, 'a')).toBeNull();
    expect(openSlot(map, map.get('l1')!, 'b')).toMatchObject({ down: true, teams: ['c', 'd'] });
    // Its winner is whoever loses in the other opener.
    expect(openSlot(map, map.get('lf')!, 'a')).toMatchObject({ down: false, teams: ['c', 'd'], from: 'l1' });
    expect(openSlot(map, map.get('gf')!, 'b')?.teams).toEqual(['c', 'd', 'a']);
    expect(nearMatches(list).get('l1')).not.toContain('u1');
  });

  it('lights the matches its teams come from and go to, and nothing else', () => {
    const near = nearMatches(bracket());
    expect([...near.get('uf')!].sort()).toEqual(['gf', 'lf', 'u1', 'u2', 'uf']);
    expect([...near.get('u1')!].sort()).toEqual(['l1', 'u1', 'uf']);
  });

  it("lights a team's next match, up and down", () => {
    expect([...nextSlots(bracket()).get('a')!].sort()).toEqual(['l1', 'uf']);
  });
});

describe('a bracket nobody has drawn up', () => {
  it.each([[4, 3], [8, 7], [16, 15], [12, 15]])('for %i teams has %i matches, each fed by two before it', (teams, matches) => {
    const list = emptyBracket(teams, { early: 3, final: 5 });
    expect(list).toHaveLength(matches);
    const map = byId(list);
    for (const m of list.filter((x) => x.round > 1)) for (const side of ['a', 'b'] as const) expect(map.get(m.feeders[side]!.matchId)?.nextWinner).toBe(m.id);
    expect(list.filter((m) => m.bestOf === 5).map((m) => m.side)).toEqual(['final']);
    expect(list.every((m) => m.bracket !== null)).toBe(true);
  });
});
