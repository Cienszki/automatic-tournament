import { describe, expect, it } from 'vitest';
import { contest, cup, match, stage, tableOf, won } from '../testing/contest';
import type { ContestGroup } from './contest';
import { finalMatch, finalPlaces, placesOfTeams, stillIn, teamsOnPlaces } from './placings';

const NOBODY = new Set<string>();
const bracketStage = stage({ id: 'cup', kind: 'bracket', position: 2 });
const bracket = (matches: ReturnType<typeof cup>) => contest({ stages: [bracketStage], matches });

describe('the final places of a bracket', () => {
  it('are unknown until the final is won', () => {
    expect(finalPlaces(bracket(cup(false)))).toEqual([]);
  });

  it('put the losers of both semi-finals on places 3 to 4', () => {
    const places = finalPlaces(bracket(cup()));
    expect(places).toEqual([{ from: 1, to: 1, teamIds: ['p'] }, { from: 2, to: 2, teamIds: ['r'] }, { from: 3, to: 4, teamIds: ['q', 's'] }]);
    expect(teamsOnPlaces(places, 3, 4)).toEqual(['q', 's']);
    expect(teamsOnPlaces(places, 1, 4)).toEqual(['p', 'r', 'q', 's']);
    // Nothing decided between the two: a prize for the third place alone has no winner to show.
    expect(teamsOnPlaces(places, 3, 3)).toEqual([]);
    expect(teamsOnPlaces(places, 5, 8)).toEqual([]);
  });

  it('are known for a team as soon as it is out, while others still play', () => {
    expect(placesOfTeams(bracket(cup(false)))).toEqual({ q: [3, 4], s: [3, 4] });
    expect(placesOfTeams(bracket(cup()))).toEqual({ p: [1, 1], r: [2, 2], q: [3, 4], s: [3, 4] });
  });

  it('are split by a match for third place', () => {
    const third = won('t', 's', 'q', { bracketSide: 'third_place' });
    const matches = [...cup(true, [{ nextLoserMatchId: 't' }, { nextLoserMatchId: 't' }]), third];
    expect(finalPlaces(bracket(matches)).map((x) => x.teamIds)).toEqual([['p'], ['r'], ['s'], ['q']]);
    const open = matches.map((m) => (m.id === 't' ? { ...m, status: 'scheduled' as const, winnerTeamId: null } : m));
    expect(finalPlaces(bracket(open)).map((x) => x.teamIds)).toEqual([['p'], ['r']]);
  });

  it('follow the lower bracket of a double elimination', () => {
    // u1, u2 -> uf -> gf; their losers play l1, its winner meets the loser of uf in lf -> gf.
    const matches = [
      won('u1', 'a', 'b', { nextWinnerMatchId: 'uf', nextLoserMatchId: 'l1' }), won('u2', 'c', 'd', { nextWinnerMatchId: 'uf', nextLoserMatchId: 'l1' }),
      won('uf', 'a', 'c', { nextWinnerMatchId: 'gf', nextLoserMatchId: 'lf' }), won('l1', 'd', 'b', { nextWinnerMatchId: 'lf', bracketSide: 'lower' }),
      won('lf', 'd', 'c', { nextWinnerMatchId: 'gf', bracketSide: 'lower' }), won('gf', 'd', 'a', { bracketSide: 'final' }),
    ];
    expect(finalPlaces(bracket(matches)).map((x) => x.teamIds)).toEqual([['d'], ['a'], ['c'], ['b']]);
    // Lost in the upper bracket, still in; lost in the lower one, out.
    const running = bracket(matches.map((m) => (['lf', 'gf'].includes(m.id) ? { ...m, status: 'scheduled' as const, winnerTeamId: null } : m)));
    expect(stillIn(running, NOBODY)).toEqual({ teamIds: ['a', 'c', 'd'], of: 4 });
  });

  it('take no notice of byes, voided matches and showmatches', () => {
    const extra = [
      match({ id: 'bye', teamAId: 'p', status: 'bye', winnerTeamId: 'p', nextWinnerMatchId: 's1' }),
      won('old', 's', 'r', { status: 'void' }), won('show', 'x', 'y', { kind: 'showmatch' }),
    ];
    expect(finalPlaces(bracket([...cup(), ...extra])).map((x) => x.teamIds)).toEqual([['p'], ['r'], ['q', 's']]);
  });

  it('stand although a grand-final reset was never needed, or matches were added beside the bracket', () => {
    const reset = match({ id: 'reset', round: 3, bracketSide: 'final', teamAId: 'p', teamBId: 'r' });
    const linked = cup(true, [{}, {}, { nextWinnerMatchId: 'reset', nextLoserMatchId: 'reset' }]);
    const places = [['p'], ['r'], ['q', 's']];
    for (const matches of [[...linked, reset], [...linked, { ...reset, kind: 'other' as const }], [...cup(), { ...reset, kind: 'tiebreak' as const }], [...cup(), won('extra', 's', 'q', { kind: 'other' })]]) {
      expect(finalPlaces(bracket(matches)).map((x) => x.teamIds)).toEqual(places);
      expect(finalMatch(bracket(matches))?.id).toBe('f');
      expect(stillIn(bracket(matches), NOBODY)?.teamIds).toEqual(['p']);
    }
  });

  it('wait for a reset that is needed, and follow it once it is played', () => {
    // a wins the upper bracket, b comes back through the lower one and wins the first final.
    const start = [
      won('uf', 'a', 'b', { nextWinnerMatchId: 'gf', nextLoserMatchId: 'lf' }), won('lf', 'b', 'c', { bracketSide: 'lower', nextWinnerMatchId: 'gf' }),
      won('gf', 'b', 'a', { bracketSide: 'final', nextWinnerMatchId: 'reset', nextLoserMatchId: 'reset' }),
    ];
    const pending = match({ id: 'reset', bracketSide: 'final', teamAId: 'b', teamBId: 'a' });
    expect(finalPlaces(bracket([...start, pending]))).toEqual([]);
    expect(stillIn(bracket([...start, pending]), NOBODY)?.teamIds).toEqual(['a', 'b']);
    expect(finalPlaces(bracket([...start, won('reset', 'a', 'b', { bracketSide: 'final' })])).map((x) => x.teamIds)).toEqual([['a'], ['b'], ['c']]);
  });

  it('come from the rematch where a match was played again', () => {
    const again = won('again', 'r', 'p', { kind: 'rematch', replacesMatchId: 'f', bracketSide: null });
    expect(finalPlaces(bracket([...cup(), again])).map((x) => x.teamIds)).toEqual([['r'], ['p'], ['q', 's']]);
    expect(finalMatch(bracket([...cup(), again]))?.id).toBe('again');
    expect(finalPlaces(bracket([...cup(), { ...again, status: 'scheduled', winnerTeamId: null }]))).toEqual([]);
  });

  it('know the final itself', () => {
    expect(finalMatch(bracket(cup()))?.id).toBe('f');
    expect(finalMatch(contest({ stages: [stage({ id: 'league' })] }))).toBeNull();
  });
});

describe('the final places of tables', () => {
  const group = (id: string, tier: number | null, teamIds: string[], position = 1): ContestGroup => ({ id, stageId: 'league', tier, teamIds, position });
  const league = (groups: ContestGroup[], over = {}) => {
    const matches = groups.flatMap((g) => [won(`${g.id}-1`, g.teamIds[0], g.teamIds[1], { stageId: 'league', groupId: g.id, bracketSide: null })]);
    return contest({ stages: [stage({ id: 'league', status: 'complete' })], groups, matches, tables: groups.map((g) => tableOf(g, matches)), ...over });
  };

  it('put a league\'s divisions one under another', () => {
    const c = league([group('challenger', 2, ['c', 'd']), group('elite', 1, ['a', 'b'])]);
    expect(finalPlaces(c).map((x) => [x.from, x.teamIds])).toEqual([[1, ['a']], [2, ['b']], [3, ['c']], [4, ['d']]]);
  });

  it('are unknown while it is played, and between groups that stand side by side', () => {
    expect(finalPlaces(league([group('g', null, ['a', 'b'])], { stages: [stage({ id: 'league' })] }))).toEqual([]);
    expect(finalPlaces(league([group('g', null, ['a', 'b'])], { stages: [stage({ id: 'league' })], finished: true }))).toHaveLength(2);
    expect(finalPlaces(league([group('g1', null, ['a', 'b']), group('g2', null, ['c', 'd'], 2)]))).toEqual([]);
    expect(finalPlaces(contest({}))).toEqual([]);
  });

  it('share a place when the table does', () => {
    const c = contest({ stages: [stage({ id: 'league', status: 'complete' })], groups: [group('g', null, ['a', 'b'])], tables: [tableOf(group('g', null, ['a', 'b']), [])] });
    expect(finalPlaces(c)).toEqual([{ from: 1, to: 2, teamIds: ['a', 'b'] }]);
  });

  it('leave only the top division in the running for the first place', () => {
    const c = league([group('elite', 1, ['a', 'b']), group('challenger', 2, ['c', 'd'])], { stages: [stage({ id: 'league' })] });
    expect(stillIn(c, NOBODY)).toEqual({ teamIds: ['a', 'b'], of: 4 });
  });
});

describe('who is still in', () => {
  const groups: ContestGroup[] = [{ id: 'g', stageId: 'groups', position: 1, tier: null, teamIds: ['p', 'q', 'r', 's', 'x', 'banned'] }];
  const stages = [stage({ id: 'groups' }), bracketStage];
  const played = won('g1', 'p', 'x', { stageId: 'groups', groupId: 'g', bracketSide: null });

  it('is nobody before the draw', () => {
    expect(stillIn(contest({ stages, groups }), NOBODY)).toBeNull();
  });

  it('is everyone in the group stage but those thrown out', () => {
    expect(stillIn(contest({ stages, groups, matches: [played] }), new Set(['banned']))).toEqual({ teamIds: ['p', 'q', 'r', 's', 'x'], of: 6 });
  });

  it('is still everyone while the bracket waits for teams, and its field once it is complete', () => {
    const empty = cup(false).map((m) => ({ ...m, teamAId: null, teamBId: null, status: 'scheduled' as const, winnerTeamId: null }));
    expect(stillIn(contest({ stages, groups, matches: [played, ...empty] }), NOBODY)?.teamIds).toHaveLength(6);
    expect(stillIn(contest({ stages, groups, matches: [played, ...cup(false)] }), NOBODY)).toEqual({ teamIds: ['p', 'r'], of: 6 });
  });

  it('counts a semi-finalist out although a match for third place waits', () => {
    const matches = [...cup(false, [{ nextLoserMatchId: 't' }, { nextLoserMatchId: 't' }]), match({ id: 't', teamAId: 'q', teamBId: 's', bracketSide: 'third_place' })];
    expect(stillIn(contest({ stages, groups, matches }), NOBODY)?.teamIds).toEqual(['p', 'r']);
  });
});

describe('the LAN qualifier', () => {
  const A = ['a1', 'a2', 'a3', 'a4'];
  const B = ['b1', 'b2', 'b3', 'b4'];
  const groups: ContestGroup[] = [{ id: 'swiss', stageId: 'q', position: 1, tier: null, teamIds: [...A, ...B] }];
  const q = stage({ id: 'q', kind: 'swiss', lan: { groupA: A, advanced: null } });
  const swiss = (id: string, round: number, w: string, l: string) => won(id, w, l, { stageId: 'q', groupId: 'swiss', round, bracketSide: null });
  const slot = (id: string, round: number, code: string, w: string, l: string) => ({ ...swiss(id, round, w, l), code });
  const open = [swiss('1', 1, 'b1', 'b2'), swiss('2', 1, 'b3', 'b4'), swiss('3', 2, 'b1', 'b3'), swiss('4', 2, 'b2', 'b4')];

  it('keeps everyone in while the open group plays', () => {
    expect(stillIn(contest({ stages: [q], groups, matches: [...open.slice(0, 3), { ...open[3], status: 'live', winnerTeamId: null }] }), NOBODY)?.teamIds).toHaveLength(8);
  });

  it('puts out the teams below the cut once the organizer settled it, and never gives final places', () => {
    const decided = { ...q, status: 'complete' as const, lan: { groupA: A, advanced: ['b2'] } };
    const c = contest({ stages: [decided], groups, matches: open, tables: [tableOf(groups[0], open)] });
    expect(stillIn(c, NOBODY)).toEqual({ teamIds: [...A, 'b1', 'b2'], of: 8 });
    expect(finalPlaces(c)).toEqual([]);
  });

  it('puts out the last two of its Final', () => {
    const final = [slot('o1', 4, 'o1', 'a3', 'b2'), slot('o2', 4, 'o2', 'a4', 'b1'), slot('w', 5, 'w', 'a3', 'a4'), slot('l', 5, 'l', 'b1', 'b2'), slot('d', 6, 'd', 'a4', 'b1')];
    const decided = { ...q, lan: { groupA: A, advanced: ['b2'] } };
    expect(stillIn(contest({ stages: [decided], groups, matches: [...open, ...final] }), NOBODY)).toEqual({ teamIds: A, of: 8 });
  });
});
