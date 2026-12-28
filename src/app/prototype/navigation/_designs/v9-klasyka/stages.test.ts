import { describe, expect, it } from 'vitest';
import { seasonAt } from '../../_shared/season/season';
import { aBundle, day } from '../../_shared/season/testing';
import { buildWorld } from '../../_shared/season/world';
import { MY_TEAM, shownWords, wordOf } from './model';
import { bucketsOf, nowOf, placingsOf, seriesRecord, stepsOf, type SwissTeam } from './stages';

// Two groups of two (days 0 to 8), then a final on day 20.
const world = buildWorld(aBundle());
const at = (n: number, hours = 0) => seasonAt(world, day(n, hours), { state: 'season' });

describe('Etap turnieju', () => {
  it('lists the stages in order, the final as its own', () => {
    expect(stepsOf(at(2)).map((s) => [s.kind, s.state])).toEqual([
      ['registration', 'done'], ['draw', 'done'], ['stage', 'now'], ['final', 'next'],
    ]);
  });
  it('marks registration while it is open, and nothing after the final', () => {
    expect(stepsOf(at(-15)).find((s) => s.state === 'now')?.kind).toBe('registration');
    expect(stepsOf(at(21)).every((s) => s.state === 'done')).toBe(true);
  });
  it('marks the final when it is the next match', () => {
    expect(stepsOf(at(10)).find((s) => s.state === 'now')?.kind).toBe('final');
  });
  it('shows each group’s leaders during the groups, and the placings after the final', () => {
    const groups = nowOf(at(2));
    expect(groups?.kind).toBe('groups');
    if (groups?.kind === 'groups') expect(groups.groups.map((g) => g.rows[0].team.id)).toEqual(['red', 'green']);
    expect(nowOf(at(-15))).toBeNull();
    expect(placingsOf(at(21)).map((p) => [p.place, p.team.id])).toEqual([[1, 'red'], [2, 'green']]);
  });
  it('shows the playoffs’ current round once only the bracket is left', () => {
    const now = nowOf(at(10));
    expect(now?.kind).toBe('playoffs');
    if (now?.kind === 'playoffs') expect(now.pairs.map((m) => m.id)).toEqual(['final']);
  });
});

// A Swiss stage of four teams, one round played (red beat blue, green beat gold), round 2 to come.
const swissWorld = buildWorld(aBundle({
  stages: [{ id: 'sw', position: 1, kind: 'swiss', name: 'Swiss', ranking: null, bestOf: 3, settings: {} }],
  groups: [{ id: 'S', stageId: 'sw', name: 'Swiss', position: 0, tier: null, color: null, medalUrl: null, highlights: [] }],
  groupTeams: ['red', 'blue', 'green', 'gold'].map((teamId) => ({ groupId: 'S', teamId, seed: null })),
  matches: aBundle().matches.slice(0, 2).map((m) => ({ ...m, stageId: 'sw', groupId: 'S' })).concat(
    { ...aBundle().matches[0], id: 'r2', stageId: 'sw', groupId: 'S', round: 2, a: 'red', b: 'green', status: 'scheduled', scheduledAt: day(5), scoreA: null, scoreB: null, winnerId: null },
  ),
}));

describe('Etap turnieju in Swiss', () => {
  it('puts every team in the column of its record, written with the en dash', () => {
    const now = nowOf(seasonAt(swissWorld, day(3), { state: 'season' }));
    expect(now?.kind).toBe('swiss');
    if (now?.kind !== 'swiss') return;
    expect(now.buckets.map((b) => [`${b.w}–${b.l}`, b.teams.map((x) => x.team.id).sort()])).toEqual([['1–0', ['green', 'red']], ['0–1', ['blue', 'gold']]]);
  });
  it('counts a bye as a win and an unplayed match not at all', () => {
    const m = (over: object) => ({ a: 'x', b: 'y', status: 'done', winnerId: 'x', ...over }) as never;
    expect(seriesRecord('x', [m({}), m({ winnerId: 'y' }), m({ status: 'bye', b: null }), m({ status: 'upcoming', winnerId: null })])).toEqual({ w: 2, l: 1 });
  });
  it('keeps seeded teams in their record column, the teams through first and those out last', () => {
    const team = (id: string) => ({ id, name: id }) as SwissTeam['team'];
    const x = (id: string, w: number, l: number, status: SwissTeam['status'] = null, seeded = false): SwissTeam => ({ team: team(id), w, l, status, seeded });
    const buckets = bucketsOf([x('a', 1, 0), x('s1', 1, 0, null, true), x('b', 0, 1, 'out'), x('c', 0, 1), x('d', 1, 0, 'through')]);
    expect(buckets.map((b) => [b.w, b.l, b.teams.map((t) => t.team.id)])).toEqual([[1, 0, ['d', 'a', 's1']], [0, 1, ['c', 'b']]]);
  });
});

describe('the words', () => {
  it('has Start only without a logo, the card game when it is on, Moja drużyna for a member', () => {
    expect(shownWords(at(2), { logo: true, team: false })).toEqual(['schedule', 'tables', 'teams', 'stats', 'pickem', 'cards']);
    expect(shownWords(at(2), { logo: false, team: true })).toEqual(['start', 'schedule', 'tables', 'teams', 'stats', 'pickem', 'cards', 'myteam']);
  });
  it('puts the card game and the team’s own pages under their words', () => {
    expect(wordOf({ kind: 'card-game' })).toBe('cards');
    expect(wordOf(MY_TEAM)).toBe('myteam');
    expect(wordOf({ kind: 'account', tab: 'availability' })).toBe('myteam');
    expect(wordOf({ kind: 'account', tab: 'profile' })).toBeNull();
  });
});
