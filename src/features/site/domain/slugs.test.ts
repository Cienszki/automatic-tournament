import { describe, expect, it } from 'vitest';
import { ID } from './places';
import { playerSlugs, teamSlugs, type NamedMember, type NamedTeam } from './slugs';

const team = (id: string, name: string, day: number): NamedTeam => ({ id, name, registeredAt: `2026-01-${String(day).padStart(2, '0')}T00:00:00.000Z` });
const member = (id: string, nickname: string, day: number, o: Partial<NamedMember> = {}): NamedMember =>
  ({ id, teamId: 'a', steamId64: `7656${id}`, nickname, joinedAt: new Date(`2026-01-${String(day).padStart(2, '0')}T00:00:00Z`), ...o });

describe('teamSlugs', () => {
  it('writes a name without Polish marks, spaces and signs', () => {
    expect([...teamSlugs([team('1', 'Żółte Łosie!', 1), team('2', 'LATE-GAMING', 2), team('3', '  Psy  ', 3)]).values()]).toEqual(['zolte-losie', 'late-gaming', 'psy']);
  });

  it('gives a shared name to the team that registered first, whatever the order of the rows', () => {
    const rows = [team('new', 'PSY', 5), team('old', 'Psy', 1)];
    expect(teamSlugs(rows)).toEqual(new Map([['old', 'psy'], ['new', 'psy-2']]));
    expect(teamSlugs([...rows].reverse())).toEqual(teamSlugs(rows));
  });

  it('never changes an address when another team registers', () => {
    const before = [team('1', 'Psy', 1), team('2', 'Koty', 2)];
    const after = teamSlugs([team('3', 'Psy', 3), ...before]);
    for (const [id, slug] of teamSlugs(before)) expect(after.get(id)).toBe(slug);
  });

  it('settles teams registered at the same moment by their id', () => {
    expect(teamSlugs([team('b', 'Psy', 1), team('a', 'Psy', 1)]).get('a')).toBe('psy');
  });

  it('uses the id of a team whose name has no letters an address can hold', () => {
    const slugs = teamSlugs([team('2f2hIwd', '龙战队', 1), team('__', '!!!', 2)]);
    expect([...slugs.values()]).toEqual(['2f2hiwd', 'x']);
    for (const slug of slugs.values()) expect(slug).toMatch(ID);
  });
});

describe('playerSlugs', () => {
  it('is unique in a team, and starts over in the next', () => {
    const slugs = playerSlugs([member('1', 'Doge', 1), member('2', 'doge', 2), member('3', 'Doge', 3, { teamId: 'b' })]);
    expect(slugs).toEqual(new Map([['1', 'doge'], ['2', 'doge-2'], ['3', 'doge']]));
  });

  it('gives a person who left and came back one name', () => {
    const slugs = playerSlugs([member('1', 'Doge', 1, { steamId64: 'x' }), member('2', 'Doge', 9, { steamId64: 'x' }), member('3', 'Doge', 5)]);
    expect([slugs.get('1'), slugs.get('2'), slugs.get('3')]).toEqual(['doge', 'doge', 'doge-2']);
  });
});
