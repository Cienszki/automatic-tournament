import { describe, expect, it } from 'vitest';
import { buildSchedule, type Schedule, type ScheduleFormat, type ScheduleMatch, type ScheduleRows } from './schedule';

let n = 0;
const match = (o: Partial<ScheduleMatch> = {}): ScheduleMatch => ({
  id: `m${String(++n).padStart(3, '0')}`, stageKind: 'round_robin', groupId: 'g1', round: 1, matchday: 1, teamAId: 'a', teamBId: 'b', bestOf: 2,
  status: 'scheduled', scheduleState: 'confirmed', scheduledAt: '2026-11-05T18:00:00.000Z', completedAt: null, scoreA: null, scoreB: null, code: null, ...o,
});
const teams = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: `Team ${id}`, logoUrl: null }));
const groups = [
  { id: 'g2', name: 'Challenger', tier: 2, color: '#222222', position: 1 },
  { id: 'g1', name: 'Elite', tier: 1, color: null, position: 2 },
];
const build = (format: ScheduleFormat, rows: Partial<ScheduleRows>): Schedule =>
  buildSchedule({ matches: [], teams, groups: [], ...rows }, { format, locale: 'pl', timeZone: 'Europe/Warsaw' });
const league = (rows: Partial<ScheduleRows>) => {
  const { layout } = build('league', rows);
  if (layout.format !== 'league') throw new Error('not a league');
  return layout.rounds;
};
const swiss = (rows: Partial<ScheduleRows>) => {
  const { layout } = build('swiss', rows);
  if (layout.format !== 'swiss') throw new Error('not swiss');
  return layout.rounds;
};
const calendar = (rows: Partial<ScheduleRows>) => {
  const { layout } = build('mmr-limited', rows);
  if (layout.format !== 'mmr-limited') throw new Error('not a calendar');
  return layout.columns;
};

describe('what a schedule shows', () => {
  const hidden = [
    match({ scheduledAt: null }), match({ scheduleState: 'unscheduled' }), match({ status: 'bye', teamBId: null }), match({ status: 'void' }),
  ];

  it('shows only matches with a real date, except in Swiss', () => {
    const shown = match();
    expect(calendar({ matches: [...hidden, shown] }).flatMap((c) => c.cards.map((x) => x.id))).toEqual([shown.id]);
    expect(build('league', { matches: hidden }).matches).toBe(0);
    // Swiss: undated and unscheduled too; byes apart; a cancelled match never.
    const [round] = swiss({ matches: [...hidden, shown] });
    expect(round.cards.map((c) => c.id)).toEqual([hidden[1].id, shown.id, hidden[0].id]);
    expect(round.byeTeams).toEqual(['Team a']);
  });

  // The old site has no cancelled match (one is deleted), so its page never had one to show.
  it('never shows a cancelled match, played or not, in any format', () => {
    const cancelled = [match({ status: 'void' }), match({ status: 'void', stageKind: 'bracket' }), match({ status: 'void', scoreA: 2, scoreB: 0 })];
    for (const format of ['league', 'swiss', 'mmr-limited'] as const) expect(build(format, { matches: cancelled, groups })).toMatchObject({ matches: 0, teams: {} });
  });

  it('shows a proposed date, as the old page does', () => {
    expect(build('mmr-limited', { matches: [match({ scheduleState: 'proposed' })] }).matches).toBe(1);
  });

  it('names each playing team once and no other', () => {
    expect(build('mmr-limited', { matches: [match(), match()] }).teams).toEqual({ a: { name: 'Team a', logoUrl: null }, b: { name: 'Team b', logoUrl: null } });
  });

  it('keeps a side that is not decided yet empty', () => {
    expect(calendar({ matches: [match({ teamBId: null })] })[0].cards[0]).toMatchObject({ a: 'a', b: null });
  });

  it('writes the date in the tournament’s zone and leaves out what is not known', () => {
    const [round] = swiss({ matches: [match({ scheduledAt: '2026-11-05T23:30:00.000Z' }), match({ scheduledAt: null })] });
    expect(round.cards[0]).toMatchObject({ date: 'piątek, 6 lis', time: '00:30', at: Date.parse('2026-11-05T23:30:00.000Z') });
    expect(round.cards[1]).toMatchObject({ date: null, time: null, at: null });
  });

  it('dates a finished match by its own date, and by its result only without one', () => {
    const done = { status: 'completed', completedAt: '2026-11-09T10:00:00.000Z', scoreA: 2, scoreB: 0 } as const;
    const [round] = swiss({ matches: [match({ ...done }), match({ ...done, scheduledAt: null })] });
    expect(round.cards.map((c) => c.date)).toEqual(['czwartek, 5 lis', 'poniedziałek, 9 lis']);
  });
});

describe('a league', () => {
  it('has rounds of matchdays with every division side by side, in tier order, empty ones too', () => {
    const rounds = league({ groups, matches: [match({ round: 2, matchday: 1 }), match({ matchday: 2 }), match({ matchday: 1, groupId: 'g2' })] });
    expect(rounds.map((r) => [r.number, r.matchdays.map((d) => d.number)])).toEqual([[1, [1, 2]], [2, [1]]]);
    expect(rounds[0].matchdays[0].columns.map((c) => [c.name, c.cards.length])).toEqual([['Elite', 0], ['Challenger', 1]]);
  });

  it('keeps a match of no known division in a column of its own', () => {
    const [round] = league({ groups, matches: [match(), match({ groupId: null }), match({ groupId: 'gone' })] });
    expect(round.matchdays[0].columns.map((c) => [c.name, c.cards.length])).toEqual([['Elite', 1], ['Challenger', 0], [null, 2]]);
  });

  it('puts live matches first, then by time', () => {
    const late = match({ scheduledAt: '2026-11-07T18:00:00.000Z' });
    const early = match({ scheduledAt: '2026-11-06T18:00:00.000Z' });
    const live = match({ scheduledAt: '2026-11-08T18:00:00.000Z', status: 'live' });
    const [round] = league({ groups, matches: [late, early, live] });
    expect(round.matchdays[0].columns[0].cards.map((c) => c.id)).toEqual([live.id, early.id, late.id]);
  });

  it('puts the playoffs after the rounds, by bracket round, in one column', () => {
    const po = (round: number) => match({ stageKind: 'bracket', groupId: null, matchday: null, round, code: 'U1' });
    const rounds = league({ groups, matches: [po(2), po(1), match()] });
    expect(rounds.map((r) => r.number)).toEqual([1, null]);
    expect(rounds[1].matchdays.map((d) => [d.number, d.columns.length])).toEqual([[1, 1], [2, 1]]);
    expect(rounds[1].matchdays[0].columns[0].cards[0].playoff).toBe('U1');
  });

  it('shows only a bracket code people use', () => {
    const code = (c: string | null) => calendar({ matches: [match({ stageKind: 'bracket', code: c })] })[0].cards[0].playoff;
    expect([code('U1A'), code('GF'), code('lb-r1-m3'), code(null)]).toEqual(['U1A', 'GF', '', '']);
  });

  it('shows one column when the league has no divisions', () => {
    const [round] = league({ matches: [match({ groupId: null, matchday: null })] });
    expect(round.matchdays[0]).toMatchObject({ number: 1, columns: [{ name: null, cards: [{ bestOf: 2 }] }] });
  });
});

describe('a Swiss tournament', () => {
  it('orders a round: live, dated, undated, finished in the order they ended', () => {
    const m = [
      match({ status: 'completed', completedAt: '2026-11-03T20:00:00.000Z' }), match({ status: 'completed', completedAt: '2026-11-02T20:00:00.000Z' }),
      match({ scheduledAt: null }), match({ scheduledAt: '2026-11-06T18:00:00.000Z' }), match({ scheduledAt: '2026-11-04T18:00:00.000Z' }),
      match({ status: 'live' }),
    ].map((x) => ({ ...x, stageKind: 'swiss' as const }));
    expect(swiss({ matches: m })[0].cards.map((c) => c.id)).toEqual([5, 4, 3, 2, 1, 0].map((i) => m[i].id));
  });

  it('ends with the playoffs', () => {
    const rounds = swiss({ matches: [match({ stageKind: 'bracket', code: 'GF' }), match({ stageKind: 'swiss', round: 2 }), match({ stageKind: 'swiss', round: 1 })] });
    expect(rounds.map((r) => r.number)).toEqual([1, 2, null]);
    expect(rounds[2].cards[0].playoff).toBe('GF');
  });
});

describe('the calendar', () => {
  it('stacks the matches in date order, five to a column, labelled by the days they cover', () => {
    const matches = [9, 3, 1, 2, 8, 5].map((day) => match({ scheduledAt: `2026-11-0${day}T18:00:00.000Z` }));
    const columns = calendar({ matches });
    expect(columns.map((c) => [c.label, c.cards.length])).toEqual([['1–8 lis', 5], ['9 lis', 1]]);
    expect(columns[0].cards.map((c) => c.time)).toEqual(Array(5).fill('19:00'));
  });

  it('labels a column by the days of the tournament’s zone', () => {
    expect(calendar({ matches: [match({ scheduledAt: '2026-11-05T23:30:00.000Z' })] })[0].label).toBe('6 lis');
  });

  it('keeps matches at the same time in the order of their ids', () => {
    const [x, y] = [match(), match()];
    expect(calendar({ matches: [y, x] })[0].cards.map((c) => c.id)).toEqual([x.id, y.id]);
  });
});
