import { describe, expect, it } from 'vitest';
import { teamMatches } from './matches';
import { aMatchRow, aModel, aSeason, aTeamRow, someRows, WORDS } from './testing';
import type { MatchRow } from './season';

const at = (day: number, hour = 18) => `2026-03-${String(day).padStart(2, '0')}T${hour}:00:00.000Z`;
const done = (id: string, day: number, o: Partial<MatchRow> = {}) => aMatchRow({ id, status: 'completed', scheduledAt: at(day), completedAt: at(day, 20), scoreA: 2, scoreB: 0, ...o });
const listOf = (matches: MatchRow[], team = 'a', o: Parameters<typeof aSeason>[0] = {}) => teamMatches(aSeason({ rows: someRows({ matches }), ...o }), WORDS, team);

describe('a team’s matches', () => {
  it('start with the next one, then the played ones from the newest', () => {
    const list = listOf([done('m1', 1), done('m2', 8, { teamAId: 'c', teamBId: 'a', scoreA: 1, scoreB: 1 }), aMatchRow({ id: 'm4', scheduledAt: at(20) }), aMatchRow({ id: 'm3', scheduledAt: at(12) }), done('other', 2, { teamAId: 'b', teamBId: 'c' })]);
    expect(list.next).toMatchObject({ id: 'm3', rival: 'b', status: 'scheduled', when: '03-12T18:00', score: null });
    expect(list.rest.map((m) => [m.id, m.score, m.result])).toEqual([['m4', null, null], ['m2', [1, 1], 'drawn'], ['m1', [2, 0], 'won']]);
  });

  it('say the score from the team’s own side', () => {
    expect(listOf([done('m', 1)], 'b').rest[0]).toMatchObject({ rival: 'a', score: [0, 2], result: 'lost' });
  });

  it('put a live match before an earlier one still to come', () => {
    expect(listOf([aMatchRow({ id: 'late', scheduledAt: at(9) }), aMatchRow({ id: 'now', status: 'live', scheduledAt: at(10), scoreA: 1, scoreB: 0 })]).next).toMatchObject({ id: 'now', score: [1, 0] });
  });

  it('are ordered by when they were played, not by when the result was entered', () => {
    const model = aModel([{ id: 'g1', match: 'late-entry', radiant: 'a', dire: 'b', radiantWin: true, start: Date.parse(at(1)) / 1000 }]);
    const list = listOf([done('late-entry', 30), done('newer', 15)], 'a', { model });
    expect(list.rest.map((m) => m.id)).toEqual(['newer', 'late-entry']);
  });

  it('stand on the day of their games, else on the day they were set for', () => {
    const model = aModel([{ id: 'g1', match: 'moved', radiant: 'a', dire: 'b', radiantWin: true, start: Date.parse(at(4)) / 1000 }]);
    expect(listOf([done('moved', 9), done('given', 2, { forfeitTeamId: 'b' })], 'a', { model }).rest.map((m) => [m.id, m.when])).toEqual([['moved', '03-04'], ['given', '03-02']]);
  });

  it('leave out one without a time, and say that the team still waits', () => {
    expect(listOf([aMatchRow({ id: 'm' })])).toMatchObject({ next: null, waiting: 'undated', rest: [] });
    // A knocked out or banned team waits for nothing.
    const teams = [aTeamRow({ id: 'a', status: 'eliminated' }), aTeamRow({ id: 'b' })];
    expect(teamMatches(aSeason({ rows: someRows({ teams, matches: [aMatchRow({ id: 'm' })] }) }), WORDS, 'a').waiting).toBeNull();
    expect(listOf([aMatchRow({ id: 'm' })], 'a', { status: 'completed' }).waiting).toBeNull();
  });

  it('say in Swiss that the next rival is not known between two rounds', () => {
    const rows = someRows({ stages: [{ id: 'main', position: 1, kind: 'swiss', status: 'active' }], matches: [done('m', 1)] });
    expect(teamMatches(aSeason({ rows, format: 'swiss' }), WORDS, 'a')).toMatchObject({ waiting: 'unknown', rest: [{ round: 'runda 1' }] });
    expect(listOf([done('m', 1)]).waiting).toBeNull();
  });

  it('mark a match decided without a game as a walkover, not one forfeited after a game', () => {
    const model = aModel([{ id: 'g1', match: 'played', radiant: 'a', dire: 'b', radiantWin: true, start: Date.parse(at(1)) / 1000 }]);
    const list = listOf([done('given', 5, { forfeitTeamId: 'b' }), done('played', 1, { forfeitTeamId: 'b' })], 'a', { model });
    expect(list.rest.map((m) => [m.id, m.walkover])).toEqual([['given', true], ['played', false]]);
  });

  it('show each game from the team’s side, five heroes a side from the carry down', () => {
    const model = aModel([{ id: 'g2', match: 'm', radiant: 'b', dire: 'a', radiantWin: true, start: 2_000_000, duration: 2430 }, { id: 'g1', match: 'm', radiant: 'a', dire: 'b', radiantWin: true, start: 1_000_000 }]);
    const [first, second] = listOf([done('m', 1)], 'a', { model }).rest[0].games;
    expect([first.id, first.won, first.minutes, second.id, second.won, second.minutes]).toEqual(['g1', true, 40, 'g2', false, 41]);
    expect(first.kills[0]).toBeGreaterThan(first.kills[1]);
    expect(second.kills[0]).toBeLessThan(second.kills[1]);
    expect(second.ours.map((h) => h.name)).toEqual(['a1', 'a2', 'a3', 'a4', 'a5']);
    expect(second.theirs.map((h) => h.name)).toEqual(['b1', 'b2', 'b3', 'b4', 'b5']);
  });

  it('name the round: a matchday in a league, the bracket’s own rounds, nothing in groups', () => {
    expect(listOf([done('m', 1, { matchday: 4 })]).rest[0].round).toBe('kolejka 4');
    expect(listOf([done('m', 1, { matchday: 4 })], 'a', { format: 'mmr-limited' }).rest[0].round).toBe('');
    const stages = [{ id: 'main', position: 1, kind: 'bracket' as const, status: 'active' as const }];
    const matches = [done('semi', 1, { nextWinnerMatchId: 'last' }), done('semi2', 1, { teamAId: 'c', nextWinnerMatchId: 'last' }), done('last', 9, { round: 2 })];
    expect(teamMatches(aSeason({ rows: someRows({ stages, matches }) }), WORDS, 'a').rest.map((m) => m.round)).toEqual(['final 2', 'semifinal 1']);
  });

  it('carry the longest list of any team, so that nothing moves when the team changes', () => {
    const matches = [done('m1', 1), done('m2', 2, { teamAId: 'b', teamBId: 'c' }), aMatchRow({ id: 'm3', teamAId: 'b', teamBId: 'c', scheduledAt: at(9) })];
    const model = aModel([{ id: 'g1', match: 'm1', radiant: 'a', dire: 'b', radiantWin: true }, { id: 'g2', match: 'm1', radiant: 'a', dire: 'b', radiantWin: true }]);
    expect(listOf(matches, 'c', { model }).most).toEqual({ series: 2, games: 2, withGames: 1, inSeries: 2 });
  });
});
