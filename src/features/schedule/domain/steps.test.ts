import { describe, expect, it } from 'vitest';
import { buildSteps, nextMatches, openingStep, stepAt, stepOf, type Step } from './steps';
import { liveOf } from './live';
import { day, matchRow, PLAYOFFS, played, season, stageRow, testView } from './testing';

const keys = (steps: Step[]) => steps.map((s) => s.key);

describe('the steps of a league and a Swiss', () => {
  it('cuts a league into matchdays, with the playoffs after them', () => {
    const steps = buildSteps(season('league', [
      matchRow({ id: 'k1', matchday: 1 }), matchRow({ id: 'k2', matchday: 2, scheduledAt: day(7) }), matchRow({ id: 'p', stageId: 'playoffs', scheduledAt: day(14) }),
    ]));
    expect(steps.map((s) => [s.key, s.name, s.group])).toEqual([
      ['matchday-1', { kind: 'matchday', n: 1 }, { kind: 'matchdays' }], ['matchday-2', { kind: 'matchday', n: 2 }, { kind: 'matchdays' }],
      ['playoffs-1', { kind: 'playoffRound', n: 1 }, { kind: 'playoffs' }],
    ]);
  });

  it('names the round of a league with two legs', () => {
    const steps = buildSteps(season('league', [matchRow({ id: 'x', matchday: 1 }), matchRow({ id: 'y', round: 2, matchday: 1 })]));
    expect(steps.map((s) => [s.key, s.group])).toEqual([['round-1-matchday-1', { kind: 'leg', n: 1 }], ['round-2-matchday-1', { kind: 'leg', n: 2 }]]);
  });

  it('gives a Swiss every planned round, one not paired yet waiting for the one before', () => {
    const steps = buildSteps(season('swiss', [matchRow({ id: 'x' })], { stages: [stageRow({ kind: 'swiss', plannedRounds: 3 })] }));
    expect(steps.map((s) => [s.key, s.pendingAfter])).toEqual([['round-1', null], ['round-2', 1], ['round-3', 2]]);
  });

  it('puts the LAN after the Swiss rounds as one step, and names who sits a round out', () => {
    const steps = buildSteps(season('swiss', [
      matchRow({ id: 'x' }), matchRow({ id: 'free', teamAId: 'c', teamBId: null, status: 'bye' }), matchRow({ id: 's', stageId: 'playoffs' }), matchRow({ id: 'f', stageId: 'playoffs', round: 2 }),
    ]));
    expect(steps.map((s) => [s.key, s.matches.length, s.byes])).toEqual([['round-1', 1, ['c']], ['lan', 2, []]]);
  });

  it('keeps the step of matches that all wait for a time, without listing them', () => {
    const [step] = buildSteps(season('swiss', [matchRow({ id: 'x', scheduledAt: null, scheduleState: 'unscheduled' })]));
    expect([step.key, step.matches.length, step.undated]).toEqual(['round-1', 0, 1]);
  });

  it('has none before the draw', () => {
    expect(buildSteps(season('league', []))).toEqual([]);
  });

  it('lists the live match first, then by time, a walkover without one by when it was decided', () => {
    const [step] = buildSteps(season('league', [
      matchRow({ id: 'late', scheduledAt: day(2) }), matchRow({ id: 'early', scheduledAt: day(0), ...played() }),
      matchRow({ id: 'walkover', scheduledAt: null, completedAt: day(1), ...played() }), matchRow({ id: 'live', scheduledAt: day(1, 1), status: 'live' }),
    ]));
    expect(step.matches.map((m) => m.id)).toEqual(['live', 'early', 'walkover', 'late']);
  });
});

describe('the pages of a tournament whose captains set the times', () => {
  const calendar = [0, 0.5, 1, 2, 3, 4, 7, 8, 9, 15, 16].map((n, i) => matchRow({ id: `c${String(i).padStart(2, '0')}`, scheduledAt: day(n), slug: `m${i}` }));

  it('puts every dated match in its week, by its first day', () => {
    const steps = buildSteps(season('mmr-limited', [...calendar].reverse()));
    expect(steps.map((s) => [s.key, s.matches.length])).toEqual([['2026-06-22', 6], ['2026-06-29', 3], ['2026-07-07', 2]]);
    expect(steps[0].days!.map((d) => [d.key, d.matches.length])).toEqual([['2026-06-22', 1], ['2026-06-23', 2], ['2026-06-24', 1], ['2026-06-25', 1], ['2026-06-26', 1]]);
  });

  it('shares a busy week out into the fewest even pages of whole days', () => {
    const busy = [4, 6, 2, 5].flatMap((n, d) => Array.from({ length: n }, (_, i) => matchRow({ id: `${d}-${i}`, scheduledAt: day(d) })));
    expect(buildSteps(season('mmr-limited', busy)).map((s) => [s.key, s.matches.length])).toEqual([['2026-06-22', 10], ['2026-06-24', 7]]);
    const one = Array.from({ length: 30 }, (_, i) => matchRow({ id: `x${i}` }));
    expect(buildSteps(season('mmr-limited', one))).toHaveLength(1);
  });

  it('leaves out byes and matches without an agreed time', () => {
    const steps = buildSteps(season('mmr-limited', [
      matchRow({ id: 'x' }), matchRow({ id: 'undated', scheduledAt: null, scheduleState: 'unscheduled' }), matchRow({ id: 'bye', status: 'bye', teamBId: null }),
      matchRow({ id: 'asked', scheduleState: 'proposed' }), matchRow({ id: 'one-team', teamBId: null }),
    ]));
    expect(steps.flatMap((s) => s.matches.map((m) => m.id))).toEqual(['x']);
  });

  it('opens any day of the season on its page, a day without matches on the next one, and no day before or after', () => {
    const steps = buildSteps(season('mmr-limited', calendar));
    expect(['2026-06-22', '2026-06-24', '2026-06-26', '2026-06-28', '2026-07-05', '2026-07-08'].map((k) => stepAt(steps, k)?.key))
      .toEqual(['2026-06-22', '2026-06-22', '2026-06-22', '2026-06-29', '2026-07-07', '2026-07-07']);
    // Each answer is stored whole: with every date allowed there would be no end to them.
    expect(steps.at(-1)!.days!.at(-1)!.key).toBe('2026-07-08');
    for (const outside of ['2026-06-21', '2026-07-09', '1000-01-01', '9999-12-31']) expect(stepAt(steps, outside), outside).toBeNull();
    expect(stepAt(steps, 'round-1')).toBeNull();
    for (const wrong of ['2026-13-45', '2026-06-22zzz', '2026-06-22-2', 'x2026-06-22']) expect(stepAt(steps, wrong), wrong).toBeNull();
  });
});

describe('the addresses of steps', () => {
  const steps = buildSteps(season('league', [matchRow({ id: 'x', matchday: 1 }), matchRow({ id: 'p1', stageId: 'playoffs' }), matchRow({ id: 'p2', stageId: 'playoffs', round: 2 })]));
  it('knows its own, the playoffs without a round as their first, and nothing else', () => {
    expect(['matchday-1', 'playoffs', 'playoffs-2', 'matchday-9', '2026-06-22'].map((k) => stepAt(steps, k)?.key)).toEqual(['matchday-1', 'playoffs-1', 'playoffs-2', undefined, undefined]);
  });
});

describe('the step Terminarz opens on, without a clock', () => {
  const opens = (matches: Parameters<typeof season>[1], format: 'league' | 'swiss' | 'mmr-limited' = 'league') => {
    const s = season(format, matches);
    return openingStep(s, buildSteps(s))?.key ?? null;
  };

  it('is the one with a live match, even behind the next one', () => {
    expect(opens([matchRow({ id: 'x', matchday: 1, status: 'live' }), matchRow({ id: 'y', matchday: 2, scheduledAt: day(-1) })])).toBe('matchday-1');
  });

  it('is the one with the next match', () => {
    expect(opens([matchRow({ id: 'x', matchday: 1, ...played() }), matchRow({ id: 'y', matchday: 2, scheduledAt: day(7) }), matchRow({ id: 'z', matchday: 3, scheduledAt: day(14) })])).toBe('matchday-2');
  });

  it('is not held back by a match later results have overtaken', () => {
    expect(opens([matchRow({ id: 'stuck', matchday: 1 }), matchRow({ id: 'x', matchday: 2, scheduledAt: day(7), ...played() }), matchRow({ id: 'y', matchday: 3, scheduledAt: day(14) })])).toBe('matchday-3');
    // On the same day it may still be played.
    expect(opens([matchRow({ id: 'evening', matchday: 1, scheduledAt: day(7, 2) }), matchRow({ id: 'x', matchday: 2, scheduledAt: day(7), ...played() })])).toBe('matchday-1');
  });

  it('waits for the times of the round after the last results, and stays on the last round when all is over', () => {
    const none = { scheduledAt: null, scheduleState: 'unscheduled' as const };
    expect(opens([matchRow({ id: 'x', ...played() }), matchRow({ id: 'y', round: 2, ...none })], 'swiss')).toBe('round-2');
    expect(opens([matchRow({ id: 'x', ...none }), matchRow({ id: 'y', round: 2, ...none })], 'swiss')).toBe('round-1');
    expect(opens([matchRow({ id: 'x', ...played() }), matchRow({ id: 'y', round: 2, scheduledAt: day(3), ...played() })], 'swiss')).toBe('round-2');
    expect(opens([])).toBeNull();
  });

  // Given on day 1 for a match of day 14, before most of the season was played.
  const early = { ...played(), scheduledAt: day(14), completedAt: day(1), forfeitTeamId: 'b' };

  it('is not carried ahead by a walkover given before its day', () => {
    expect(opens([matchRow({ id: 'x', matchday: 1, ...played() }), matchRow({ id: 'y', matchday: 2, scheduledAt: day(7) }), matchRow({ id: 'given', matchday: 3, ...early }), matchRow({ id: 'z', matchday: 3, scheduledAt: day(15) })])).toBe('matchday-2');
    // Nor when the round in between waits for its times.
    expect(opens([matchRow({ id: 'x', matchday: 1, ...played() }), matchRow({ id: 'y', matchday: 2, scheduledAt: null, scheduleState: 'unscheduled' }), matchRow({ id: 'given', matchday: 3, ...early }), matchRow({ id: 'z', matchday: 3, scheduledAt: null, scheduleState: 'unscheduled' })])).toBe('matchday-2');
    // When everything is over, the last step stays the last, walkover or not.
    expect(opens([matchRow({ id: 'x', matchday: 1, ...played() }), matchRow({ id: 'given', matchday: 3, ...early })])).toBe('matchday-3');
  });

  it('nor are the next match, each team’s own and the polling', () => {
    const view = testView('mmr-limited', [matchRow({ id: 'x', ...played() }), matchRow({ id: 'given', ...early }), matchRow({ id: 'y', teamAId: 'a', teamBId: 'c', scheduledAt: day(7) })]);
    expect([...view.next]).toEqual(['y']);
    expect([...view.nextOf].map(([team, m]) => [team, m.id])).toEqual([['a', 'y'], ['c', 'y']]);
    expect(liveOf(view).next).toBe(Date.parse(day(7)));
  });

  it('gives a team no next match that later results have overtaken, as the schedule names none', () => {
    const { nextOf, next } = testView('mmr-limited', [matchRow({ id: 'stuck' }), matchRow({ id: 'x', teamAId: 'c', teamBId: 'd', scheduledAt: day(7), ...played() }), matchRow({ id: 'y', teamAId: 'a', teamBId: 'c', scheduledAt: day(8) })]);
    expect([nextOf.get('a')?.id, nextOf.get('b')?.id, [...next]]).toEqual(['y', undefined, ['y']]);
  });

  it('names the next match, and those that start with it', () => {
    const s = season('mmr-limited', [matchRow({ id: 'x', ...played() }), matchRow({ id: 'y', scheduledAt: day(2) }), matchRow({ id: 'z', scheduledAt: day(2) }), matchRow({ id: 'later', scheduledAt: day(3) })]);
    expect(nextMatches(s).map((m) => m.id)).toEqual(['y', 'z']);
  });
});

describe('the step of a match', () => {
  it('is where it is listed, or would be; a match no page lists stands over the opening one', () => {
    const swiss = season('swiss', [matchRow({ id: 'x', ...played() }), matchRow({ id: 'y', round: 2, scheduledAt: null, scheduleState: 'unscheduled' })], { stages: [stageRow({ kind: 'swiss' }), PLAYOFFS] });
    expect(stepOf(swiss, buildSteps(swiss), swiss.byId.get('y')!)?.key).toBe('round-2');
    const pages = season('mmr-limited', [matchRow({ id: 'x', ...played() }), matchRow({ id: 'y', scheduledAt: null, scheduleState: 'unscheduled' })]);
    expect(stepOf(pages, buildSteps(pages), pages.byId.get('y')!)?.key).toBe('2026-06-22');
  });
});
