import { describe, expect, it } from 'vitest';
import { buildTeamList, orderTeams, type GroupRow, type MemberRow, type TeamListRows, type TeamRow } from './team-list';

const team = (id: string, name: string, status: TeamRow['status'] = 'verified', captainDiscord: string | null = null): TeamRow =>
  ({ id, name, logoUrl: null, status, captainDiscord });
const group = (teamId: string, groupName: string, o: Partial<GroupRow> = {}): GroupRow =>
  ({ teamId, groupId: groupName, groupName, tier: null, stagePosition: 1, groupPosition: 1, onlyGroup: false, ...o });
const build = (rows: Partial<TeamListRows>) => buildTeamList({ teams: [], members: [], groups: [], places: new Map(), form: new Map(), ...rows });

describe('buildTeamList', () => {
  it('shows the group of the earliest stage when a team plays in several, with its place there', () => {
    const [t] = build({
      teams: [team('a', 'A')],
      groups: [group('a', 'Later', { stagePosition: 2 }), group('a', 'Elite', { tier: 1 })],
      places: new Map([['Elite', new Map([['a', 3]])], ['Later', new Map([['a', 1]])]]),
    });
    expect(t.group).toEqual({ name: 'Elite', tier: 1, place: 3 });
  });

  it('shows no place before the group has a table', () => {
    const [t] = build({ teams: [team('a', 'A')], groups: [group('a', 'Grupa A')] });
    expect(t.group).toEqual({ name: 'Grupa A', tier: null, place: null });
  });

  it('shows no group that is the only one of its stage', () => {
    expect(build({ teams: [team('a', 'A')], groups: [group('a', 'Swiss', { onlyGroup: true })], places: new Map([['Swiss', new Map([['a', 7]])]]) })[0].group).toBeNull();
  });

  it('lists the first five players in role order, substitutes after players, without coaches', () => {
    const members: MemberRow[] = [
      { teamId: 'a', nickname: 'coach', kind: 'coach', position: null },
      { teamId: 'a', nickname: 'sub', kind: 'substitute', position: 'carry' },
      { teamId: 'a', nickname: 'five', kind: 'player', position: 'hard_support' },
      { teamId: 'a', nickname: 'none', kind: 'player', position: null },
      { teamId: 'a', nickname: 'one', kind: 'player', position: 'carry' },
      { teamId: 'a', nickname: 'two', kind: 'player', position: 'mid' },
    ];
    expect(build({ teams: [team('a', 'A')], members })[0].players.map((p) => p.nickname)).toEqual(['one', 'two', 'five', 'none', 'sub']);
    const six: MemberRow[] = [...members, { teamId: 'a', nickname: 'four', kind: 'player', position: 'soft_support' }];
    expect(build({ teams: [team('a', 'A')], members: six })[0].players.map((p) => p.nickname)).toEqual(['one', 'two', 'four', 'five', 'none']);
  });

  it('keeps the roster order of players with the same role', () => {
    const members: MemberRow[] = ['Zed', 'Ann'].map((nickname) => ({ teamId: 'a', nickname, kind: 'player', position: 'mid' }));
    expect(build({ teams: [team('a', 'A')], members })[0].players.map((p) => p.nickname)).toEqual(['Zed', 'Ann']);
  });

  it('lists every team with its status and Discord name, as the old page does', () => {
    const list = build({ teams: [team('a', 'A', 'rejected', ' Kapitan '), team('b', 'B', 'pending', ' '), team('c', 'C', 'eliminated')] });
    expect(list.map((t) => [t.id, t.status, t.captainDiscord])).toEqual([['a', 'rejected', 'Kapitan'], ['b', 'pending', null], ['c', 'eliminated', null]]);
    expect(list[0]).toMatchObject({ group: null, players: [], form: [] });
  });
});

describe('orderTeams', () => {
  const list = build({
    teams: [team('a', 'Zeta'), team('b', 'Łoś'), team('c', 'Lis'), team('d', 'Alfa'), team('e', 'Mak')],
    groups: [group('a', 'Elite', { tier: 1 }), group('b', 'Adept', { tier: 2 }), group('c', 'Adept', { tier: 2 }), group('e', 'Adept', { tier: 2 })],
  });

  it('orders a league by division tier, then by name, with teams in no division last', () => {
    expect(orderTeams(list, { league: true, locale: 'pl' }).map((t) => t.name)).toEqual(['Zeta', 'Lis', 'Łoś', 'Mak', 'Alfa']);
  });

  it('orders every other format by name alone, by the rules of the language', () => {
    expect(orderTeams(list, { league: false, locale: 'pl' }).map((t) => t.name)).toEqual(['Alfa', 'Lis', 'Łoś', 'Mak', 'Zeta']);
  });
});
