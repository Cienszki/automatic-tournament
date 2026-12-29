import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import messages from '../../../../messages/pl.json';
import { seasonCalendar } from './calendar';
import { stepTabs } from './step-tabs';
import { buildSteps } from './steps';
import { day, matchRow, played, PLAYOFFS, season, stageRow, testView } from './testing';
import { kindWords, matchContext, momentWords, sideWords, stepName, untilWords, type Translator, type Words } from './words';

const t = createTranslator({ locale: 'pl', messages, namespace: 'schedule' }) as unknown as Translator;
const r = createTranslator({ locale: 'pl', messages, namespace: 'rounds' }) as unknown as Words['r'];
const W = { t, r };
const bracket = [
  matchRow({ id: 'sf0', stageId: 'playoffs', bracketSide: 'upper', bracketPosition: 0, teamAId: 'c', teamBId: 'd', nextWinnerMatchId: 'f', nextWinnerSlot: 'a' }),
  matchRow({ id: 'sf', stageId: 'playoffs', bracketSide: 'upper', bracketPosition: 1, nextWinnerMatchId: 'f', nextWinnerSlot: 'b' }),
  matchRow({ id: 'f', stageId: 'playoffs', round: 2, bracketSide: 'upper', bracketPosition: 1, teamAId: 'c', teamBId: null, scheduledAt: null, scheduleState: 'unscheduled', deadlineAt: day(23) }),
];

describe('the words of the schedule', () => {
  it('writes days as the live site does', () => {
    const s = season('league', []);
    expect(momentWords(Date.parse(day(3, 2)), s)).toBe('czw 25.06, 20:00');
    expect(momentWords(Date.parse(day(3, 2)), s, 'named')).toBe('czw 25 cze, 20:00');
    expect(stepName(t, { kind: 'days', from: Date.parse(day(0)), to: Date.parse(day(4)) }, s)).toBe('22–26 cze');
    expect(stepName(t, { kind: 'days', from: Date.parse(day(0)), to: Date.parse(day(4)) }, s, 'long')).toBe('22–26 czerwca');
  });

  it('says where a team comes from, and the organizer’s deadline until there is a time', () => {
    const s = season('mmr-limited', bracket);
    const final = s.byId.get('f')!;
    expect(sideWords(W, s, final, 'a').text).toBe('Team C');
    expect(sideWords(W, s, final, 'b')).toEqual({ team: null, text: 'Zwycięzca półfinału' });
    expect(untilWords(t, final, s)).toBe('do 15 lip');
    expect(untilWords(t, { ...final, deadline: null }, s)).toBe(t('toBeSet'));
  });

  it('names what is unusual about a match', () => {
    const s = season('mmr-limited', [matchRow({ id: 'old', ...played() }), matchRow({ id: 'new', kind: 'rematch', replacesMatchId: 'old' })]);
    expect(kindWords(t, s.byId.get('old')!)).toBe('Powtórzony');
    expect(kindWords(t, s.byId.get('new')!)).toBe('Powtórka');
  });

  it('places a match out of any step', () => {
    const groups = [{ id: 'g1', name: 'Elite', tier: 1, color: null, position: 1, medalUrl: null }, { id: 'g2', name: 'Adept', tier: 2, color: null, position: 2, medalUrl: null }];
    const league = season('league', [matchRow({ id: 'm', groupId: 'g1', matchday: 2 }), ...bracket], { groups });
    const steps = buildSteps(league);
    expect(matchContext(W, league, league.byId.get('m')!, steps)).toBe('Elite, Kolejka 2');
    expect(matchContext(W, league, league.byId.get('f')!, steps)).toBe('Finał');
  });
});

describe('the folder tabs', () => {
  it('gives the step Terminarz opens on the section’s own address, and marks a live one', () => {
    const view = testView('swiss', [matchRow({ id: 'x', ...played() }), matchRow({ id: 'y', round: 2, status: 'live' }), matchRow({ id: 'z', round: 3 })], { stages: [stageRow({ kind: 'swiss' }), PLAYOFFS] });
    expect(stepTabs(view, t)).toEqual([
      { key: 'round-1', place: { kind: 'schedule', step: 'round-1' }, label: 'Runda 1', group: 'rounds', dot: false },
      { key: 'round-2', place: { kind: 'schedule' }, label: 'Runda 2', group: 'rounds', dot: true },
      { key: 'round-3', place: { kind: 'schedule', step: 'round-3' }, label: 'Runda 3', group: 'rounds', dot: false },
    ]);
  });

  it('names a tab of days in full where there is room for it, as the phone’s bar has', () => {
    const view = testView('swiss', [matchRow({ id: 'x' })], { stages: [stageRow({ kind: 'swiss' })] });
    const days = { ...view, steps: [{ ...view.steps[0], name: { kind: 'days' as const, from: Date.parse(day(0)), to: Date.parse(day(4)) } }] };
    expect(stepTabs(days, t)[0]).toMatchObject({ label: '22–26 cze', title: '22–26 czerwca' });
  });
});

describe('the season’s calendar', () => {
  const input = {
    status: 'registration', registrationClosesAt: day(0), startsAt: day(7), endsAt: day(30), groups: 2, teams: 17,
    stages: [PLAYOFFS, stageRow({ name: 'Faza grupowa', bestOf: 2 })],
  };
  it('says only what the organizer stored, the stages in their order', () => {
    const [signUp, draw, group, playoffs] = seasonCalendar(input);
    expect(signUp).toMatchObject({ state: 'now', closes: Date.parse(day(0)), teams: 17 });
    expect(draw).toMatchObject({ state: 'next', swiss: false, groups: 2 });
    expect(group).toMatchObject({ name: 'Faza grupowa', groups: 2, from: Date.parse(day(7)), until: null });
    expect(playoffs).toMatchObject({ groups: null, from: null, until: Date.parse(day(30)) });
  });
  it('moves to the draw once sign-ups are closed', () => {
    expect(seasonCalendar({ ...input, status: 'active' }).map((e) => e.state)).toEqual(['done', 'now', 'next', 'next']);
  });
});
