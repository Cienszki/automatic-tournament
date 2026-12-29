import { describe, expect, it } from 'vitest';
import type { ScheduleRows } from '@/features/schedule';
import { matchRow, played, PLAYOFFS, stageRow, testView } from '@/features/schedule/testing';
import { tablesDoor, tablesPlaces, shapeOf, type StageSettings } from './door';
import { formatPreview } from './preview';
import type { TablesRows } from './rows';
import { tablesData } from './standings';
import { buildTablesView, groupProgress, meeting } from './view';

const TEAMS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const group = (id: string, name: string, position: number) => ({ id, name, tier: position, color: '#c00', position, medalUrl: null });
const BRACKET: StageSettings = { kind: 'bracket', settings: { type: 'single', teams: 4, visible: true } };
const TOP2 = [{ color: '#ffff00', count: 1, from: 'top' as const }, { color: '#ffffff', count: 1, from: 'top' as const }, { color: '#880000', count: 1, from: 'bottom' as const }];

interface World { format?: 'league' | 'mmr-limited' | 'swiss'; matches?: ScheduleRows['matches']; groupTeams?: [string, string[]][]; stages?: StageSettings[]; open?: boolean; highlights?: typeof TOP2 }

/** Two groups of four, the first two of each into a bracket of four. */
function world({ format = 'mmr-limited', matches = [], groupTeams = [['g1', TEAMS.slice(0, 4)], ['g2', TEAMS.slice(4)]], stages = [{ kind: 'round_robin', settings: {} }, BRACKET], open = false, highlights = TOP2 }: World = {}) {
  const groups = [group('g1', 'Grupa Żółta', 1), group('g2', 'Grupa B', 2)];
  const teams = TEAMS.map((id) => ({ id, name: `Team ${id.toUpperCase()}`, tag: null, logoUrl: null, slug: `team-${id}`, status: 'verified' as const }));
  const schedule = testView(format, [...matches], { groups, teams, stages: [stageRow(), PLAYOFFS] });
  const rows: TablesRows = {
    stages: [{ id: 'main', kind: 'round_robin', position: 1, ranking: null, qualifier: null }, { id: 'playoffs', kind: 'bracket', position: 2, ranking: null, qualifier: null }],
    groups: groups.map((g) => ({ id: g.id, stageId: 'main', name: g.name, position: g.position, highlights })),
    groupTeams: groupTeams.flatMap(([groupId, ids]) => ids.map((teamId) => ({ groupId, teamId, seed: null }))), members: [], seeds: [],
  };
  const data = tablesData(rows, { matches, teams });
  const view = buildTablesView(schedule, data, stages);
  return { view, data, preview: formatPreview(view, data, { open, signedUp: 6, limit: 8 }) };
}
const inGroup = (id: string, a: string, b: string, over = {}) => matchRow({ id, groupId: 'g1', teamAId: a, teamBId: b, bestOf: 2, ...over });
const upper = (id: string, over = {}) => matchRow({ id, stageId: 'playoffs', bracketSide: 'upper', bracketPosition: 1, ...over });

describe('the tables of a season', () => {
  it("orders a group by the one ranking and gives it its name's address, the organizer's marks and lines", () => {
    const { view } = world({ matches: [inGroup('m1', 'a', 'b', played(0, 2)), inGroup('m2', 'c', 'd', played(1, 1))] });
    expect(view.kind).toBe('groups');
    expect(view.groups.map((g) => [g.slug, g.name, g.color])).toEqual([['grupa-zolta', 'Grupa Żółta', null], ['grupa-b', 'Grupa B', null]]);
    expect(view.groups[0].rows.map((r) => [r.teamId, r.place, r.record.points])).toEqual([['b', 1, 2], ['c', 2, 1], ['d', 2, 1], ['a', 4, 0]]);
    expect(view.groups[0].marks.map((m) => m?.color ?? null)).toEqual(['#ffff00', '#ffffff', null, '#880000']);
    expect(view.groups[0].lines).toEqual([{ after: 2, kind: 'playoffs', tone: 'in' }, { after: 3, kind: 'stay', tone: 'out' }, { after: 4, kind: 'out', tone: 'out' }]);
  });

  it("keeps a division's colour and says promotion and relegation in a league", () => {
    const { view } = world({ format: 'league', stages: [{ kind: 'round_robin', settings: {} }] });
    expect([view.kind, view.groups[0].color]).toEqual(['divisions', '#c00']);
    expect(view.groups[1].lines.map((l) => [l.after, l.kind])).toEqual([[2, 'promotion'], [3, 'stay'], [4, 'relegation']]);
  });

  it('says how far a group is: its matches in groups, its matchday in a league', () => {
    const days = [1, 2, 3].map((n) => inGroup(`m${n}`, 'a', TEAMS[n], { matchday: n, ...(n === 1 ? played() : {}) }));
    expect(groupProgress(world({ matches: days }).view, 'g1')).toEqual({ kind: 'played', n: 1, of: 3 });
    expect(groupProgress(world({ format: 'league', matches: days }).view, 'g1')).toEqual({ kind: 'matchday', n: 2, of: 3 });
    expect(groupProgress(world().view, 'g2')).toBeNull();
    // A free pass, a tiebreak and a showmatch are none of the group's matches.
    const more = [...days, inGroup('bye', 'c', 'd', { teamBId: null, status: 'bye' }), inGroup('tb', 'a', 'b', { kind: 'tiebreak', ...played(1, 0) }), inGroup('show', 'c', 'd', { kind: 'showmatch' }), matchRow({ id: 'other', groupId: 'g2', teamAId: 'e', teamBId: 'f' })];
    expect(groupProgress(world({ matches: more }).view, 'g1')).toEqual({ kind: 'played', n: 1, of: 3 });
    expect(groupProgress(world({ format: 'league', matches: more }).view, 'g1')).toEqual({ kind: 'matchday', n: 2, of: 3 });
    expect(groupProgress(world({ matches: days.map((m) => ({ ...m, ...played(1, 1) })) }).view, 'g1')).toEqual({ kind: 'played', n: 3, of: 3 });
  });

  it('finds the match of two teams whichever of them is at home, a replay over the one it replaced, never a showmatch', () => {
    const { view } = world({ matches: [
      inGroup('first', 'a', 'b', { ...played(1, 0), status: 'void' }), inGroup('again', 'b', 'a', { replacesMatchId: 'first' }), inGroup('show', 'c', 'd', { kind: 'showmatch' }),
    ] });
    expect([meeting(view, 'g1', 'a', 'b')?.id, meeting(view, 'g1', 'b', 'a')?.id, meeting(view, 'g1', 'c', 'd'), meeting(view, 'g2', 'a', 'b')]).toEqual(['again', 'again', null, null]);
  });
});

describe('the lines of the groups once the bracket is drawn', () => {
  // Sixteen places; the first free passes go to the best of the two groups.
  const real = (byes: number) => [1, 2, 3, 4].flatMap((round) => Array.from({ length: 2 ** (4 - round) }, (_, i) => matchRow({
    id: `r${round}-${i + 1}`, stageId: 'playoffs', bracketSide: round === 4 ? 'final' : 'upper', round, bracketPosition: i + 1, teamAId: round === 1 ? 'a' : null, teamBId: round === 1 && i >= byes ? 'b' : null,
    status: round === 1 && i < byes ? 'bye' : 'scheduled', nextWinnerMatchId: round === 4 ? null : `r${round + 1}-${Math.ceil((i + 1) / 2)}`, nextWinnerSlot: i % 2 ? 'b' : 'a',
  })));
  const sixteen: StageSettings[] = [{ kind: 'round_robin', settings: {} }, { kind: 'bracket', settings: { type: 'single', teams: 16, visible: true } }];
  const highlights = [TOP2[0], { ...TOP2[1], count: 2 }];
  const lines = (byes: number) => world({ stages: sixteen, highlights, matches: real(byes) }).view.groups[0].lines.map((l) => [l.after, l.kind === 'round' ? l.round.kind : l.kind, l.tone]);

  it('say in which round each part enters it, when the free passes are as many as the first of the groups', () => {
    expect(lines(2)).toEqual([[1, 'quarterfinal', 'step'], [3, 'eighthfinal', 'in'], [4, 'out', 'out']]);
  });

  it('say only who goes on when they are not', () => {
    expect(lines(6)).toEqual([[3, 'playoffs', 'in'], [4, 'out', 'out']]);
    expect(lines(0)).toEqual([[3, 'playoffs', 'in'], [4, 'out', 'out']]);
  });
});

describe('where Tabela opens', () => {
  const swiss: StageSettings[] = [{ kind: 'swiss', settings: { format: 'lan-qualifier' } }];
  const m = (stageKind: string, status: string) => ({ stageKind, status });

  it('opens the bracket once the playoffs start: a match of theirs began, or nothing is left before them', () => {
    const shape = shapeOf([{ kind: 'round_robin', settings: {} }, BRACKET]);
    expect(tablesDoor(shape, [])).toBe('tables');
    expect(tablesDoor(shape, [m('round_robin', 'upcoming'), m('bracket', 'upcoming'), m('bracket', 'bye')])).toBe('tables');
    expect(tablesDoor(shape, [m('round_robin', 'upcoming'), m('bracket', 'live')])).toBe('bracket');
    expect(tablesDoor(shape, [m('round_robin', 'done'), m('bracket', 'upcoming')])).toBe('bracket');
  });

  it('opens a Swiss chart, then the LAN; without a bracket always the tables', () => {
    const lan = shapeOf(swiss);
    expect(lan).toEqual({ lan: true, swiss: true, bracket: null });
    expect([tablesDoor(lan, [m('swiss', 'done')]), tablesDoor(lan, [m('swiss', 'done'), m('bracket', 'upcoming')])]).toEqual(['swiss', 'lan']);
    expect(tablesPlaces(lan).map((p) => p.kind)).toEqual(['swiss', 'tables', 'lan']);
    const league = shapeOf([{ kind: 'round_robin', settings: {} }]);
    expect([tablesDoor(league, [m('round_robin', 'done')]), tablesPlaces(league).length]).toEqual(['tables', 1]);
  });

  it('hides a bracket the organizer hides', () => {
    const hidden = shapeOf([{ kind: 'bracket', settings: { type: 'double', teams: 8, visible: false } }]);
    expect([hidden.bracket, tablesPlaces(hidden).map((p) => p.kind), tablesDoor(hidden, [m('bracket', 'done')])]).toEqual([null, ['tables'], 'tables']);
  });
});

describe('before the draw', () => {
  it('tells the season stage by stage and draws the tables empty, with their marks', () => {
    const { view, preview } = world({ groupTeams: [], open: true });
    expect(view.drawn).toBe(false);
    expect(preview.stages).toEqual([
      { id: 'registration', kind: 'registration', now: true, n: 6, of: 8 }, { id: 'draw', kind: 'draw', now: false },
      { id: 'main', kind: 'groups', now: false, name: 'Liga', groups: 2, each: 2 }, { id: 'playoffs', kind: 'bracket', now: false, name: 'Playoffy', teams: 4, double: false },
    ]);
    expect(preview.tables.map((t) => [t.name, t.rows, t.marks.map((x) => x?.color ?? null)])).toEqual([['Grupa Żółta', 4, ['#ffff00', '#ffffff', null, '#880000']], ['Grupa B', 4, ['#ffff00', '#ffffff', null, '#880000']]]);
  });

  it('says from the marks alone how far the first of a group go: past the round in which they are free', () => {
    const [first, second, last] = TOP2;
    const lines = (count: number) => world({ groupTeams: [], highlights: [first, { ...second, count }, last] }).preview.tables[0].lines.map((l) => [l.after, l.kind, l.kind === 'round' ? l.round.kind : null]);
    expect(lines(2)).toEqual([[1, 'round', 'semifinal'], [3, 'round', 'quarterfinal'], [4, 'out', null]]);
    expect(lines(1)).toEqual([[2, 'playoffs', null], [3, 'stay', null], [4, 'out', null]]);
  });

  it('is waiting for the draw once registration has closed', () => {
    expect(world({ groupTeams: [] }).preview.stages.map((s) => s.now)).toEqual([false, true, false, false]);
  });

  it('shows the whole empty bracket from the start, its first matches unknown', () => {
    const { bracket } = world({ groupTeams: [] }).view;
    expect(bracket.map((m) => [m.round, m.position, m.side, m.a, m.nextWinner])).toEqual([[1, 1, 'upper', null, 'empty-2-1'], [1, 2, 'upper', null, 'empty-2-1'], [2, 1, 'final', null, null]]);
    expect(world({ matches: [upper('real')] }).view.bracket.map((m) => m.id)).toEqual(['real']);
  });
});
