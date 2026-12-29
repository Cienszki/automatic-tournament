import { describe, expect, it } from 'vitest';
import type { Model } from '@/features/stats';
import { buildMatchDetail } from './match-detail';
import { buildMatchWindow, comesFromTables } from './match-window';
import { meetingsOf, recentOf, recordOf, resultFor } from './past';
import { day, matchRow, played, testView } from './testing';

const view = testView('league', [
  matchRow({ id: 'm1', ...played(2, 0), scheduledAt: day(0) }),
  matchRow({ id: 'm2', teamBId: 'c', ...played(1, 1), scheduledAt: day(1) }),
  matchRow({ id: 'm3', teamAId: 'b', teamBId: 'a', ...played(2, 1), scheduledAt: day(2) }),
  matchRow({ id: 'show', kind: 'showmatch', ...played(0, 2), scheduledAt: day(3) }),
  matchRow({ id: 'void', ...played(0, 2), scheduledAt: day(3) }),
  matchRow({ id: 'again', replacesMatchId: 'void', ...played(2, 0), scheduledAt: day(4) }),
  matchRow({ id: 'next', scheduledAt: day(9) }),
  matchRow({ id: 'later', teamBId: 'd', scheduledAt: day(10) }),
]);
const m = (id: string) => view.season.byId.get(id)!;
const ids = (list: { id: string }[]) => list.map((x) => x.id);

describe('what was played before a match', () => {
  it('is a team’s record in series, without showmatches and results played again', () => {
    expect(recordOf(view.season, 'a')).toEqual({ won: 2, drawn: 1, lost: 1 });
    expect(recordOf(view.season, 'd')).toEqual({ won: 0, drawn: 0, lost: 0 });
  });

  it('is what was over when this match began, newest first', () => {
    expect(ids(recentOf(view.season, m('next'), 'a'))).toEqual(['again', 'show', 'm3', 'm2', 'm1']);
    expect(ids(recentOf(view.season, m('m3'), 'a'))).toEqual(['m2', 'm1']);
    expect(ids(recentOf(view.season, m('next'), 'c'))).toEqual(['m2']);
  });

  it('is read from one team’s side', () => {
    expect([resultFor(m('m1'), 'a'), resultFor(m('m1'), 'b'), resultFor(m('m2'), 'a')]).toEqual(['W', 'L', 'D']);
  });

  it('knows the earlier matches between the two teams, and none while one is not known', () => {
    expect(ids(meetingsOf(view.season, m('m3')))).toEqual(['m1']);
    expect(ids(meetingsOf(view.season, m('later')))).toEqual([]);
    expect(meetingsOf(view.season, { ...m('next'), b: null })).toEqual([]);
  });
});

describe('the window of a match', () => {
  const detail = buildMatchDetail({
    match: { id: 'm3', teamAId: 'b', teamBId: 'a', status: 'completed', draftPenalties: [] }, performances: [], members: [], standins: [], casters: [],
    games: [{ id: 'g1', number: 1, dotaMatchId: 1, radiantTeamId: 'a', direTeamId: 'b', radiantWin: true, isForfeit: false, forfeitTeamId: null, durationSeconds: 1, picksBans: [] }],
  });
  const best = { id: '7', name: 'Ann', avatar: undefined, heroes: [5, 6, 7, 8].map((heroId) => ({ heroId })) };
  const model = { games: [{ id: 'g1', mvp: { player: best } }, { id: 'other', mvp: { player: best } }], playerById: new Map([['7', best]]) } as unknown as Model;

  it('names the matches before and after it, the best player of its games and a player’s three heroes', () => {
    const w = buildMatchWindow(view, m('m3'), detail, model, []);
    expect([w.prev?.id, w.next?.id]).toEqual(['m2', 'show']);
    expect([...w.mvps]).toEqual([['g1', { steamId64: '7', name: 'Ann', avatarUrl: null }]]);
    expect([w.heroesOf('7'), w.heroesOf('8'), w.heroesOf(null)]).toEqual([[5, 6, 7], [], []]);
  });

  it('stands without statistics', () => {
    const w = buildMatchWindow(view, m('m3'), detail, null, []);
    expect([w.mvps.size, w.heroesOf('7')]).toEqual([0, []]);
  });

  it('shows the tables only for a match nobody and no match leads to', () => {
    const bracket = testView('swiss', [
      matchRow({ id: 'semi', stageId: 'playoffs', nextWinnerMatchId: 'final', nextWinnerSlot: 'a' }),
      matchRow({ id: 'open', stageId: 'playoffs', teamAId: null, teamBId: null }), matchRow({ id: 'final', stageId: 'playoffs', round: 2, teamAId: null, teamBId: null }),
    ]).season.byId;
    expect(['semi', 'open', 'final'].map((id) => comesFromTables(bracket.get(id)!))).toEqual([false, true, false]);
  });
});
