import { describe, expect, it } from 'vitest';
import { teamMatches } from './matches';
import { aMatchRow, aModel, aSeason, aTeamRow, PLAYOFFS, someRows, WORDS, type MatchRow } from './testing';

const at = (day: number, hour = 18) => `2026-03-${String(day).padStart(2, '0')}T${hour}:00:00.000Z`;
const done = (id: string, day: number, o: Partial<MatchRow> = {}) => aMatchRow({ id, status: 'completed', scheduledAt: at(day), completedAt: at(day, 20), scoreA: 2, scoreB: 0, ...o });
const listOf = (matches: MatchRow[], team = 'a', o: Parameters<typeof aSeason>[0] = {}) => teamMatches(aSeason({ matches, ...o }), WORDS, team);

describe('a team’s matches', () => {
  it('start with the next one, then the played ones from the newest', () => {
    const list = listOf([done('m1', 1), done('m2', 8, { teamAId: 'c', teamBId: 'a', scoreA: 1, scoreB: 1 }), aMatchRow({ id: 'm4', scheduledAt: at(20) }), aMatchRow({ id: 'm3', scheduledAt: at(12) }), done('other', 2, { teamAId: 'b', teamBId: 'c' })]);
    expect(list.next).toMatchObject({ id: 'm3', rival: 'b', status: 'upcoming', when: 'czw 12 mar, 19:00', place: { kind: 'match', id: 'm3' }, score: null });
    expect(list.rest.map((m) => [m.id, m.score, m.result])).toEqual([['m4', null, null], ['m2', [1, 1], 'drawn'], ['m1', [2, 0], 'won']]);
  });

  it('say the score from the team’s own side', () => {
    expect(listOf([done('m', 1)], 'b').rest[0]).toMatchObject({ rival: 'a', score: [0, 2], result: 'lost' });
  });

  it('put a live match before an earlier one still to come', () => {
    expect(listOf([aMatchRow({ id: 'late', scheduledAt: at(9) }), aMatchRow({ id: 'now', status: 'live', scheduledAt: at(10), scoreA: 1, scoreB: 0 })]).next).toMatchObject({ id: 'now', score: [1, 0] });
  });

  it('leave a match whose time passed without a result among the others: the next one is Terminarz’s', () => {
    const list = listOf([aMatchRow({ id: 'forgotten', scheduledAt: at(2) }), done('m', 8), aMatchRow({ id: 'ahead', scheduledAt: at(12) })]);
    expect([list.next?.id, list.rest.map((m) => m.id)]).toEqual(['ahead', ['forgotten', 'm']]);
  });

  it('are ordered by when they were played, not by when the result was entered', () => {
    const list = listOf([done('late-entry', 1, { completedAt: at(30) }), done('newer', 15)]);
    expect(list.rest.map((m) => m.id)).toEqual(['newer', 'late-entry']);
  });

  it('stand on the day of their first game, else on the day they were set for', () => {
    const list = listOf([done('moved', 9, { firstGameAt: at(4) }), done('given', 2, { forfeitTeamId: 'b' })]);
    expect(list.rest.map((m) => [m.id, m.when])).toEqual([['moved', '4 mar'], ['given', '2 mar']]);
  });

  it('say no day for a walkover nobody had set one for: its result’s date is not a day of play', () => {
    const list = listOf([done('given', 5, { scheduledAt: null, forfeitTeamId: 'b' }), done('m', 1)]);
    expect(list.rest.map((m) => [m.id, m.when, m.walkover])).toEqual([['given', '', true], ['m', '1 mar', false]]);
  });

  it('leave out one without a time, and say that the team still waits', () => {
    expect(listOf([aMatchRow({ id: 'm' })])).toMatchObject({ next: null, waiting: 'undated', rest: [] });
    // A knocked out or banned team waits for nothing.
    const teams = [aTeamRow({ id: 'a', status: 'eliminated' }), aTeamRow({ id: 'b' })];
    expect(teamMatches(aSeason({ rows: someRows({ teams }), matches: [aMatchRow({ id: 'm' })] }), WORDS, 'a').waiting).toBeNull();
    expect(listOf([aMatchRow({ id: 'm' })], 'a', { status: 'completed' }).waiting).toBeNull();
  });

  it('say in Swiss that the next rival is not known between two rounds', () => {
    const rows = someRows({ stages: [{ id: 'main', position: 1, kind: 'swiss', status: 'active' }] });
    expect(listOf([done('m', 1)], 'a', { rows, format: 'swiss' })).toMatchObject({ waiting: 'unknown', rest: [{ round: 'Runda 1' }] });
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
    expect(listOf([done('m', 1, { matchday: 4 })]).rest[0].round).toBe('Kolejka 4');
    expect(listOf([done('m', 1, { matchday: 4 })], 'a', { format: 'mmr-limited' }).rest[0].round).toBe('');
    const bracket = (id: string, day: number, o: Partial<MatchRow> = {}) => done(id, day, { stageId: 'playoffs', nextWinnerMatchId: 'last', nextWinnerSlot: id === 'semi' ? 'a' : 'b', ...o });
    const matches = [bracket('semi', 1), bracket('semi2', 1, { teamAId: 'c' }), bracket('last', 9, { round: 2, nextWinnerMatchId: null })];
    expect(listOf(matches).rest.map((m) => m.round)).toEqual(['Finał', 'Półfinał']);
    // The organizer's own name for a round, as Terminarz says it.
    expect(listOf(matches, 'a', { playoffs: { ...PLAYOFFS, roundNames: { final: 'Finał LAN' } } }).rest[0].round).toBe('Finał LAN');
  });

  it('say what an unusual match is instead of its round', () => {
    const list = listOf([done('show', 9, { kind: 'showmatch' }), done('again', 5, { kind: 'rematch', replacesMatchId: 'first' }), done('first', 1)], 'a', { format: 'swiss' });
    expect(list.rest.map((m) => m.round)).toEqual(['Showmatch', 'Powtórka', 'Powtórzony']);
  });

  it('carry the longest list of any team, so that nothing moves when the team changes', () => {
    const matches = [done('m1', 1), done('m2', 2, { teamAId: 'b', teamBId: 'c' }), aMatchRow({ id: 'm3', teamAId: 'b', teamBId: 'c', scheduledAt: at(9) })];
    const model = aModel([{ id: 'g1', match: 'm1', radiant: 'a', dire: 'b', radiantWin: true }, { id: 'g2', match: 'm1', radiant: 'a', dire: 'b', radiantWin: true }]);
    expect(listOf(matches, 'c', { model }).most).toEqual({ series: 2, games: 2, withGames: 1, inSeries: 2 });
  });
});
