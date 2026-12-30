// The live state from the matches, and the matches and steps in the search.
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import messages from '../../../../messages/pl.json';
import { scheduleToFind } from './find';
import { comingOf, liveOf } from './live';
import { day, matchRow, played, stageRow, testView } from './testing';
import type { Words } from './words';

const words = (namespace: 'schedule' | 'rounds') => createTranslator({ locale: 'pl', messages, namespace }) as unknown;
const W = { t: words('schedule'), r: words('rounds') } as Words;

describe('the live state of a tournament', () => {
  it('holds each live match with its score, its game and where to watch it, in the order they started', () => {
    const view = testView('league', [
      matchRow({ id: 'later', slug: 'team-c-vs-team-d', teamAId: 'c', teamBId: 'd', status: 'live', scheduledAt: day(0, 2) }),
      matchRow({ id: 'first', slug: 'team-a-vs-team-b', status: 'live', scoreA: 1, scoreB: 0, scheduledAt: day(0) }),
      matchRow({ id: 'tomorrow', scheduledAt: day(1) }),
    ]);
    expect(liveOf(view)).toEqual({
      matches: [
        { id: 'team-a-vs-team-b', teams: [{ name: 'Team A', tag: null, logoUrl: null, score: 1 }, { name: 'Team B', tag: null, logoUrl: null, score: 0 }], game: 2, bestOf: 3, stream: 'https://twitch.tv/liga' },
        { id: 'team-c-vs-team-d', teams: [{ name: 'Team C', tag: null, logoUrl: null, score: 0 }, { name: 'Team D', tag: null, logoUrl: null, score: 0 }], game: 1, bestOf: 3, stream: 'https://twitch.tv/liga' },
      ],
      next: Date.parse(day(1)),
    });
  });

  it('is empty when nothing is played and no time is agreed', () => {
    expect(liveOf(testView('league', [matchRow({ id: 'x', ...played() }), matchRow({ id: 'y', scheduledAt: null, scheduleState: 'unscheduled' })]))).toEqual({ matches: [], next: null });
  });
});

describe('what is next, for the phone’s bar', () => {
  it('has the next match first, then each team’s own, with their times in words', () => {
    const coming = comingOf(testView('league', [
      matchRow({ id: '2', slug: 'c-vs-d', teamAId: 'c', teamBId: 'd', scheduledAt: day(2) }), matchRow({ id: '3', slug: 'b-vs-c', teamAId: 'b', teamBId: 'c', scheduledAt: day(4) }),
      matchRow({ id: '1', slug: 'a-vs-b', scheduledAt: day(1) }), matchRow({ id: '0', ...played() }),
    ]));
    expect(coming.map((m) => [m.id, m.when])).toEqual([['a-vs-b', 'wt 18:00'], ['c-vs-d', 'śr 18:00']]);
    expect(coming[0]).toEqual({
      id: 'a-vs-b', at: Date.parse(day(1)), when: 'wt 18:00', whenLong: 'wtorek 23 czerwca, 18:00',
      teams: [{ id: 'a', name: 'Team A', tag: null, logoUrl: null }, { id: 'b', name: 'Team B', tag: null, logoUrl: null }],
    });
  });

  it('leaves out a time the captains have not agreed on, and has no name for a team nobody knows', () => {
    const open = matchRow({ id: 'x', slug: 'a-vs-b', scheduledAt: day(1), scheduleState: 'unscheduled' });
    expect(comingOf(testView('mmr-limited', [open]))).toEqual([]);
    expect(comingOf(testView('mmr-limited', [matchRow({ id: 'x', scheduledAt: day(1), scheduleState: 'proposed' })]))).toEqual([]);
    expect(comingOf(testView('league', [matchRow({ id: 'f', slug: 'final', teamBId: null, scheduledAt: day(1) })]))[0].teams).toEqual([expect.objectContaining({ id: 'a' }), null]);
  });

  it('is the match Terminarz itself calls next', () => {
    const view = testView('swiss', [matchRow({ id: 'old', scheduledAt: day(0) }), matchRow({ id: 'done', scheduledAt: day(3), ...played() }), matchRow({ id: 'next', slug: 'next', scheduledAt: day(5) })]);
    expect(comingOf(view).map((m) => m.at)).toEqual([liveOf(view).next]);
  });
});

describe('the schedule in the search', () => {
  it('names the steps as Terminarz does, with the leg where there are two', () => {
    const swiss = testView('swiss', [matchRow({ id: 'x' })], { stages: [stageRow({ kind: 'swiss', plannedRounds: 2 })] });
    expect(scheduleToFind(swiss, W).steps.map((s) => [s.place, s.title])).toEqual([
      [{ kind: 'schedule', step: 'round-1' }, 'Runda 1'], [{ kind: 'schedule', step: 'round-2' }, 'Runda 2'],
    ]);
    const legs = testView('league', [matchRow({ id: 'x', matchday: 1 }), matchRow({ id: 'y', round: 2, matchday: 1 })]);
    expect(scheduleToFind(legs, W).steps.map((s) => s.title)).toEqual(['Runda 1, Kolejka 1', 'Runda 2, Kolejka 1']);
  });

  it('finds a match by its address, with its score, its time and its place in the season; nobody plays a bye', () => {
    const { matches, played: any } = scheduleToFind(testView('swiss', [
      matchRow({ id: '1', slug: 'team-a-vs-team-b', ...played(2, 1) }), matchRow({ id: '2', slug: 'team-c-vs-team-d', teamAId: 'c', teamBId: 'd', scheduledAt: null }),
      matchRow({ id: '3', teamBId: null, status: 'bye' }),
    ]), W);
    expect(any).toBe(true);
    expect(matches.map((m) => [m.id, m.teamA, m.teamB, m.sub])).toEqual([
      ['team-a-vs-team-b', 'a', 'b', '2:1, pon 22 cze, 18:00, Runda 1'], ['team-c-vs-team-d', 'c', 'd', 'Runda 1'],
    ]);
  });
});
