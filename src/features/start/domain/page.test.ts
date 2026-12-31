import { describe, expect, it } from 'vitest';
import { day, MONDAY, played } from '@/features/schedule/testing';
import { momentNow, timeLeftNow, untilNow } from './moment';
import { shortTable } from './now';
import { resultsNow } from './lines';
import { stagesNow } from './stages';
import { aStart, inGroup, playoffs, type World } from './testing';

const HOUR = 3_600_000;
const NONE = { now: null, team: null, live: null };
const GROUPS = [
  inGroup('m1', 'a', 'b', { ...played(2, 0), scheduledAt: day(-7) }), inGroup('m2', 'c', 'd', { ...played(1, 1), scheduledAt: day(-7, 2) }),
  inGroup('m3', 'a', 'c', { round: 2, scheduledAt: day(0) }), inGroup('m4', 'b', 'd', { round: 2, scheduledAt: day(1) }),
];
const GROUPS_DONE = GROUPS.map((m) => ({ ...m, ...played(2, 0) }));
const moment = (w: World, looking: Partial<Parameters<typeof momentNow>[1]> = {}) => momentNow(aStart(w).moments, { ...NONE, ...looking });

describe('the sign-ups', () => {
  const open: World = { status: 'registration', registration: { opensAt: day(-20), closesAt: day(-2), maxTeams: 8 } };
  it('say how many teams are in, the newest first, and when they end', () => {
    expect(moment(open)).toEqual({ kind: 'registration', closes: MONDAY - 48 * HOUR, closesWords: '20 czerwca, 18:00', latest: ['d', 'c', 'b', 'a'], count: 4, places: 8 });
    const page = aStart(open);
    expect(page.phase).toBe('registration');
    expect(page.now).toBeNull();
    expect(page.stages.map((s) => [s.name.kind, s.dates, s.state])).toEqual([['registration', '2–20 cze', 'now'], ['named', null, 'next'], ['named', null, 'next'], ['final', null, 'next']]);
  });
  it('are over at their end by the visitor\'s clock, whatever the page was made with', () => {
    expect(moment(open, { now: MONDAY })?.kind).toBe('draw');
    const { stages, closes } = aStart(open);
    expect(stagesNow(stages, closes, MONDAY)[0].state).toBe('done');
    expect(stagesNow(stages, closes, null)[0].state).toBe('now');
  });
  it('without an end stay open until the organizer closes them', () => {
    expect(moment({ status: 'registration' }, { now: MONDAY })).toMatchObject({ kind: 'registration', closes: null, closesWords: null, places: null });
  });
  it('closed, and nothing drawn yet: the draw', () => {
    const page = aStart({ status: 'active' });
    expect([page.phase, momentNow(page.moments, NONE)?.kind]).toEqual(['draw', 'draw']);
  });
});

describe('the group stage', () => {
  it('has the season\'s next match, or the visitor\'s own', () => {
    const page = aStart({ matches: GROUPS });
    expect(page.phase).toBe('stage');
    expect(momentNow(page.moments, NONE)).toMatchObject({ kind: 'next', ours: false, line: { id: 'm3', names: ['Team A', 'Team C'], time: '18:00', longDate: 'poniedziałek, 22 czerwca' } });
    expect(moment({ matches: GROUPS }, { team: 'd' })).toMatchObject({ kind: 'next', ours: true, line: { id: 'm4' } });
  });
  it('passes over a match that should be long over', () => {
    expect(moment({ matches: GROUPS }, { now: MONDAY + 23 * HOUR })).toMatchObject({ line: { id: 'm4' } });
  });
  it('shows a live match with its last scores, and the others under it', () => {
    const matches = [...GROUPS.slice(0, 2), { ...GROUPS[2], status: 'live' as const }, { ...GROUPS[3], status: 'live' as const }];
    expect(moment({ matches })).toMatchObject({ kind: 'live', line: { id: 'm3' }, score: [0, 0], game: 1, others: [{ line: { id: 'm4' } }] });
    const live = { matches: [{ id: 'm4', teams: [{ name: 'B', score: 1 }, { name: 'D', score: 0 }], bestOf: 2, game: 2, stream: null }] } as unknown as NonNullable<Parameters<typeof momentNow>[1]['live']>;
    expect(moment({ matches }, { live })).toMatchObject({ kind: 'live', line: { id: 'm4' }, score: [1, 0], game: 2, others: [] });
  });
  it('has the table, the visitor\'s rows with their places', () => {
    const { now } = aStart({ matches: GROUPS });
    expect(now?.kind).toBe('table');
    if (now?.kind !== 'table') return;
    expect(shortTable(now.tables, 'd').lines.map((l) => [l.team, l.place, l.record, l.points])).toEqual([['a', 1, '1–0', 2], ['c', 2, '0–1–0', 1], ['d', 2, '0–1–0', 1], ['b', 4, '0–1', 0]]);
  });
  it('has every team\'s card with its place in the table and its record', () => {
    const { cards } = aStart({ matches: GROUPS });
    expect(cards.map((c) => [c.team, c.place, c.record, c.champion, c.five.length])).toEqual([['a', 1, '1–0', false, 5], ['b', 4, '0–1', false, 5], ['c', 2, '0–1–0', false, 5], ['d', 2, '0–1–0', false, 5]]);
  });
  it('lists the latest results, and on a match day the day', () => {
    const { results } = aStart({ matches: GROUPS });
    expect(resultsNow(results, null, new Set())).toMatchObject({ matchday: false, lines: [{ id: 'm2', score: [1, 1], won: null }, { id: 'm1', won: 0 }] });
    expect(resultsNow(results, '2026-06-22', new Set())).toMatchObject({ matchday: true, lines: [{ id: 'm3' }] });
    expect(resultsNow(results, '2026-06-22', new Set(['m3'])).lines).toEqual([]);
    expect(resultsNow(results, '2026-06-25', new Set()).matchday).toBe(false);
  });
  it('puts what is on first on a match day, then what is to come, then the newest result', () => {
    const at = (h: number) => ({ scheduledAt: day(0, h) });
    const { results } = aStart({ matches: [
      inGroup('early', 'a', 'b', { ...played(2, 0), ...at(-6) }), inGroup('done', 'a', 'c', { ...played(2, 0), ...at(-4) }),
      inGroup('live', 'a', 'd', { status: 'live', ...at(0) }), inGroup('later', 'b', 'c', at(2)), inGroup('last', 'b', 'd', at(4)),
    ] });
    expect(resultsNow(results, null, new Set()).lines.map((l) => l.id)).toEqual(['live', 'later', 'last', 'done', 'early']);
  });
  it('gives a caster the matches nobody casts', () => {
    expect(aStart({ matches: GROUPS }).uncast).toMatchObject({ count: 2, lines: [{ id: 'm3' }, { id: 'm4' }] });
  });
});

describe('the playoffs', () => {
  const knownFinal = { teamAId: 'a', teamBId: 'c' };
  const semis = { s1: { teamAId: 'a', teamBId: 'b', scheduledAt: day(7) }, s2: { teamAId: 'c', teamBId: 'd', scheduledAt: day(8) }, f: { scheduledAt: day(10) }, t: { scheduledAt: day(10) } };
  it('show the round being played and the way to the final', () => {
    const page = aStart({ matches: [...GROUPS_DONE, ...playoffs({ ...semis, s1: { ...semis.s1, ...played(2, 1) } })] });
    expect(page.phase).toBe('playoffs');
    expect(page.now).toMatchObject({ kind: 'playoffs', round: 'Półfinał', rounds: [{ name: 'Półfinał', state: 'now' }, { name: 'Finał', state: 'next' }], pairs: [{ id: 's1' }, { id: 's2' }] });
    expect(page.stages.map((s) => [s.id, s.dates, s.state])).toEqual([['main', '15–23 cze', 'done'], ['playoffs', '29–30 cze', 'now'], ['final', null, 'next']]); // captains agree on the day once both finalists are known
  });
  it('have the match for third place before the final, not in it', () => {
    const results = { s1: { ...semis.s1, ...played(2, 1), winnerTeamId: 'a' }, s2: { ...semis.s2, ...played(2, 0), winnerTeamId: 'c' } };
    const page = aStart({ matches: [...GROUPS_DONE, ...playoffs({ ...results, t: { teamAId: 'b', teamBId: 'd', scheduledAt: day(9) }, f: { ...knownFinal, scheduledAt: day(12) } })] });
    expect(page.stages.map((s) => [s.id, s.dates])).toEqual([['main', '15–23 cze'], ['playoffs', '29 cze – 1 lip'], ['final', '4 lip']]);
  });
  const over = [...GROUPS_DONE, ...playoffs({ s1: { ...semis.s1, ...played(2, 1), winnerTeamId: 'a' }, s2: { ...semis.s2, ...played(2, 0), winnerTeamId: 'c' }, f: { ...knownFinal, ...played(1, 2), winnerTeamId: 'c' }, t: { teamAId: 'b', teamBId: 'd', ...played(2, 0), winnerTeamId: 'b' } })];
  it('end with the champion, the final and the placings behind them', () => {
    const page = aStart({ matches: over, status: 'completed', places: { a: [2, 2], b: [3, 3], c: [1, 1], d: [4, 4] } });
    expect(page.phase).toBe('over');
    expect(momentNow(page.moments, { ...NONE, now: MONDAY })).toEqual({ kind: 'champion', team: 'c', final: { id: 'f', loser: 'a', score: '2:1' } });
    expect(page.now).toEqual({ kind: 'placings', places: [{ team: 'a', place: [2, 2] }, { team: 'b', place: [3, 3] }, { team: 'd', place: [4, 4] }] });
    expect(page.stages.every((s) => s.state === 'done')).toBe(true);
    expect(page.cards.find((c) => c.champion)?.team).toBe('c');
  });
});

describe('the clock of the moment', () => {
  it('counts whole days, then hours, minutes and seconds', () => {
    expect([timeLeftNow(3 * 24 * HOUR + 5, 0), timeLeftNow(26 * HOUR, 0), timeLeftNow(65_000, 0), timeLeftNow(5, 5)]).toEqual([{ days: 3 }, { clock: '26:00:00' }, { clock: '01:05' }, null]);
  });
  it('says how far a match is in minutes, hours or days', () => {
    expect([untilNow(20_000, 0), untilNow(5 * HOUR, 0), untilNow(49 * HOUR, 0), untilNow(0, 1)]).toEqual([{ unit: 'minutes', n: 1 }, { unit: 'hours', n: 5 }, { unit: 'days', n: 2 }, null]);
  });
});
