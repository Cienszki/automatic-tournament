import { describe, expect, it } from 'vitest';
import { isReplayed, matchAt, neighbours, recordBefore } from './season';
import { day, matchRow, played, season } from './testing';

const only = (over: Parameters<typeof matchRow>[0], format: 'league' | 'mmr-limited' = 'mmr-limited', rows = {}) => season(format, [matchRow(over)], rows).matches[0];

describe('when a match is played', () => {
  const at = Date.parse(day(0));
  const waiting = { deadlineAt: day(6) };
  it('says the time of a confirmed match, and no deadline', () => {
    expect(only({ id: 'x', ...waiting })).toMatchObject({ at, deadline: null });
  });
  it('says the deadline while the captains have not agreed, or a team is not known', () => {
    for (const over of [{ scheduleState: 'proposed' as const }, { scheduleState: 'unscheduled' as const }, { teamBId: null }]) {
      expect(only({ id: 'x', ...waiting, ...over })).toMatchObject({ at: null, deadline: Date.parse(day(6)) });
    }
  });
  it('keeps the time the organizer set for a bracket match without teams', () => {
    expect(only({ id: 'x', teamAId: null, teamBId: null }, 'league').at).toBe(at);
  });
  it('keeps an agreed time while a new one is proposed, and says the new one', () => {
    const proposals = [{ matchId: 'x', originalAt: day(0), proposedAt: day(1) }];
    expect(only({ id: 'x', scheduleState: 'proposed' }, 'mmr-limited', { proposals })).toMatchObject({ at, proposedAt: Date.parse(day(1)) });
    const first = [{ matchId: 'x', originalAt: null, proposedAt: day(0) }];
    expect(only({ id: 'x', scheduleState: 'proposed', ...waiting }, 'mmr-limited', { proposals: first })).toMatchObject({ at: null, proposedAt: null });
  });
  it('keeps the time of a played match whatever its state', () => {
    expect(only({ id: 'x', scheduleState: 'unscheduled', ...played() }).at).toBe(at);
  });
});

describe('a match among the others', () => {
  it('has no score before it starts, and 0:0 once it is live', () => {
    expect(only({ id: 'x', scoreA: 0, scoreB: 0 })).toMatchObject({ scoreA: null, scoreB: null });
    expect(only({ id: 'x', status: 'live' })).toMatchObject({ scoreA: 0, scoreB: 0 });
  });
  it('knows its winner from the score when none is stored', () => {
    expect(only({ id: 'x', ...played(0, 2) }).winnerId).toBe('b');
    expect(only({ id: 'x', ...played(1, 1) }).winnerId).toBeNull();
  });
  it('leaves a cancelled match out', () => {
    expect(season('league', [matchRow({ id: 'x', status: 'void' })]).matches).toEqual([]);
  });
  it('links a replay with the match it replaced', () => {
    const s = season('league', [matchRow({ id: 'x', ...played(1, 1) }), matchRow({ id: 'y', kind: 'rematch', replacesMatchId: 'x' })]);
    expect([s.byId.get('x')!.replacedBy, isReplayed(s.byId.get('x')!), isReplayed(s.byId.get('y')!)]).toEqual(['y', true, false]);
  });
  it('knows a bracket slot by the match that sends a team into it, and its round by name', () => {
    const s = season('league', [
      matchRow({ id: 's1', stageId: 'playoffs', nextWinnerMatchId: 'f', nextWinnerSlot: 'a' }), matchRow({ id: 's2', stageId: 'playoffs', nextWinnerMatchId: 'f', nextWinnerSlot: 'b', nextLoserMatchId: 't', nextLoserSlot: 'a' }),
      matchRow({ id: 't', stageId: 'playoffs', round: 2, bracketSide: 'third_place' }), matchRow({ id: 'f', stageId: 'playoffs', round: 2 }),
    ]);
    expect(s.byId.get('f')!.feeders).toEqual({ a: { matchId: 's1', result: 'winner' }, b: { matchId: 's2', result: 'winner' } });
    expect(s.byId.get('t')!.feeders.a).toEqual({ matchId: 's2', result: 'loser' });
    expect(['s1', 't', 'f'].map((id) => s.byId.get(id)!.bracket!.kind)).toEqual(['semifinal', 'third', 'final']);
  });
  it('counts a Swiss record before the round, a bye as a win and a replayed match not at all', () => {
    const s = season('swiss', [
      matchRow({ id: 'r1', ...played(0, 2) }), matchRow({ id: 'r2', round: 2, teamAId: 'a', teamBId: null, status: 'bye' }),
      matchRow({ id: 'r3', round: 3, ...played(2, 1) }), matchRow({ id: 'r3b', round: 3, kind: 'rematch', replacesMatchId: 'r3', ...played(0, 2) }), matchRow({ id: 'r4', round: 4 }),
    ]);
    expect(recordBefore(s, s.byId.get('r1')!, 'a')).toBeNull();
    expect(recordBefore(s, s.byId.get('r4')!, 'a')).toEqual({ won: 1, lost: 2 });
  });
});

describe('the match before and after', () => {
  const s = season('league', [
    matchRow({ id: 'second', scheduledAt: day(1) }), matchRow({ id: 'first', slug: 'a-vs-b' }), matchRow({ id: 'undated', scheduledAt: null }), matchRow({ id: 'third', stageId: 'playoffs', scheduledAt: day(9) }),
  ]);
  it('follows time across rounds, past matches without one', () => {
    expect(neighbours(s, 'second')).toMatchObject({ prev: { id: 'first' }, next: { id: 'third' } });
    expect(neighbours(s, 'first').prev).toBeNull();
    expect(neighbours(s, 'undated')).toEqual({ prev: null, next: null });
  });
  it('finds a match by its slug, or by the id its old address had', () => {
    expect([matchAt(s, 'a-vs-b')?.id, matchAt(s, 'first')?.id, matchAt(s, 'nobody')]).toEqual(['first', 'first', null]);
  });
});
