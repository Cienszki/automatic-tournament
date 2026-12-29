import { describe, expect, it } from 'vitest';
import { bandTeams, signUps } from './band';
import { teamColors } from './colors';
import { teamDirectory } from './directory';
import { standingAmong } from './season';
import { takesPart } from './status';
import { aMatchRow, aModel, aSeason, aTeamRow, five, someRows } from './testing';

const only = (o: Parameters<typeof aTeamRow>[0], more = {}) => teamDirectory(aSeason({ rows: someRows({ teams: [aTeamRow(o)], ...more }) }), 'pl')[0];

describe('the teams of the band', () => {
  it('stand by name in the tournament’s language, whatever their case, and never by results', () => {
    const names = ['Zorza', 'łódź', 'Lew', 'Ćmy', 'cisza', ' Ala'];
    const list = teamDirectory(aSeason({ rows: someRows({ teams: names.map((name, i) => aTeamRow({ id: `t${i}`, name })) }) }), 'pl');
    expect(list.map((t) => t.name)).toEqual(['Ala', 'cisza', 'Ćmy', 'Lew', 'łódź', 'Zorza']);
  });

  it('say the numbers with the place among the teams, and nothing before the first game', () => {
    const rows = someRows({ members: [...five('a', { mmr: 5000 }), ...five('b', { mmr: 4000 }), ...five('c')] });
    const before = teamDirectory(aSeason({ rows }), 'pl');
    expect(before.map((t) => [t.record, t.score, t.mmr])).toEqual([
      [null, null, { value: 25_000, place: 1, of: 2, average: 5000 }], [null, null, { value: 20_000, place: 2, of: 2, average: 4000 }], [null, null, null],
    ]);
    const model = aModel([{ id: 'g1', match: 'm', radiant: 'a', dire: 'b', radiantWin: true }, { id: 'g2', match: 'm', radiant: 'b', dire: 'a', radiantWin: false }]);
    const [a, b, c] = teamDirectory(aSeason({ rows, model }), 'pl');
    expect([a.record, b.record, c.record]).toEqual([[2, 0], [0, 2], null]);
    expect([a.score!.place, b.score!.place, a.score!.of, c.score]).toEqual([1, 2, 2, null]);
    expect(a.score!.value).toBeGreaterThan(b.score!.value);
  });

  it('share a place when they are level', () => {
    expect([5, 5, 3].map((v) => standingAmong(v, [5, 5, 3, null])!.place)).toEqual([1, 1, 3]);
    expect(standingAmong(null, [1])).toBeNull();
  });

  it('take no motto from an answer that says there is none', () => {
    for (const none of ['brak motto', 'Brak motta', '  ', null]) expect(only({ id: 'a', motto: none }).motto).toBeNull();
    expect(only({ id: 'a', motto: ' Jazda ' }).motto).toBe('Jazda');
  });

  it('show the stored colour and shape only for the logo they were measured on', () => {
    const crest = { logo: 'https://x/a.png', color: '#ff0000', ratio: 1.2, background: '#101010', x: [0.1, 0.9], y: [0, 1] } as const;
    const team = { id: 'a', logoUrl: 'https://x/a.png', crest: { ...crest, x: [0.1, 0.9] as [number, number], y: [0, 1] as [number, number] } };
    expect(only(team)).toMatchObject({ color: '#ff0000', shape: { ratio: 1.2, background: '#101010' } });
    const changed = only({ ...team, logoUrl: 'https://x/new.png' });
    expect(changed.shape).toBeNull();
    expect(changed.color).toBe(teamColors([{ id: 'a', registeredAt: '', logoColor: null }]).get('a'));
  });

  it('name the group only where the first stage with groups has several', () => {
    const groups = [{ id: 'g1', stageId: 'main', name: 'Elite' }, { id: 'g2', stageId: 'main', name: 'Adept' }];
    const groupTeams = [{ groupId: 'g1', teamId: 'a' }, { groupId: 'g2', teamId: 'b' }];
    const list = (o: object) => teamDirectory(aSeason({ rows: someRows({ groups, groupTeams, ...o }) }), 'pl').map((t) => t.group);
    expect(list({})).toEqual(['Elite', 'Adept', null]);
    expect(list({ groups: groups.slice(0, 1) })).toEqual([null, null, null]);
  });
});

describe('a team’s status', () => {
  const matches = [aMatchRow({ id: 'm' })];
  const shown = (status: Parameters<typeof aTeamRow>[0]['status'], drawn: boolean, tournament: 'active' | 'completed' = 'active') => {
    const team = teamDirectory(aSeason({ rows: someRows({ teams: [aTeamRow({ id: 'a', status })] }), matches: drawn ? matches : [], status: tournament }), 'pl')[0];
    return [team.status, team.out];
  };

  it('is said while the organizer still decides, and later only when it stops or warns the team', () => {
    expect(shown('pending', false)).toEqual(['pending', false]);
    expect(shown('verified', false)).toEqual(['verified', false]);
    expect(shown('verified', true)).toEqual([null, false]);
    expect(shown('pending', true)).toEqual([null, false]);
    expect(shown('banned', true)).toEqual(['banned', true]);
    expect(shown('warning', true)).toEqual(['warning', false]);
  });

  it('is not said of the eliminated once everything is played: the table says how far each came', () => {
    expect(shown('eliminated', true)).toEqual(['eliminated', true]);
    expect(shown('eliminated', true, 'completed')).toEqual([null, false]);
  });
});

describe('a rejected team', () => {
  const people = [...five('a', { mmr: 5000 }), ...five('b', { mmr: 9000 }), ...five('c', { mmr: 4000 })];
  const teams = [aTeamRow({ id: 'a' }), aTeamRow({ id: 'b', status: 'rejected' }), aTeamRow({ id: 'c' })];

  it('says so before the draw and after it, grey, and has no place among the others', () => {
    for (const matches of [[], [aMatchRow({ id: 'm', teamBId: 'c' })]]) {
      const [a, b, c] = teamDirectory(aSeason({ rows: someRows({ teams, members: people }), matches }), 'pl');
      expect([b.status, b.out]).toEqual(['rejected', true]);
      // 1 of 1 is no place: the header names one only among several.
      expect([a, b, c].map((t) => [t.mmr!.place, t.mmr!.of])).toEqual([[1, 2], [1, 1], [2, 2]]);
    }
  });

  it('leaves the colours of the teams beside it as they are without it', () => {
    const colors = (list: typeof teams) => teamDirectory(aSeason({ rows: someRows({ teams: list }) }), 'pl').filter(takesPart).map((t) => t.color);
    expect(colors(teams)).toEqual(colors([teams[0], teams[2]]));
  });
});

describe('the sign-ups', () => {
  const registration = { enabled: true, maxTeams: 16, closesAt: '2026-05-01T18:00:00.000Z' };
  const when = (iso: string) => iso.slice(0, 10);

  it('count the places without the rejected teams, and end with the draw', () => {
    const teams = [aTeamRow({ id: 'a' }), aTeamRow({ id: 'b', status: 'pending' }), aTeamRow({ id: 'c', status: 'rejected' })];
    expect(signUps(aSeason({ rows: someRows({ teams }), status: 'registration' }), registration, when))
      .toEqual({ taken: 2, places: 16, open: true, closes: { at: registration.closesAt, when: '2026-05-01' } });
    expect(signUps(aSeason({ rows: someRows({ teams }), matches: [aMatchRow({ id: 'm' })] }), registration, when)).toBeNull();
  });

  it('are closed once the tournament runs, and need no limit and no date', () => {
    expect(signUps(aSeason(), registration, when)).toMatchObject({ open: false, closes: null });
    expect(signUps(aSeason({ status: 'registration' }), { enabled: true }, when)).toEqual({ taken: 3, places: null, open: true, closes: null });
  });
});

describe('what the browser gets of a team', () => {
  it('is a short name, the line-up’s addresses in its order, and widths that grow with the name', () => {
    const rows = someRows({ teams: [aTeamRow({ id: 'a', name: 'Bardzo Długa Nazwa Drużyny', tag: 'BDN' }), aTeamRow({ id: 'b', name: 'OGC' })] });
    const theme = { fonts: { header: 'Inter', body: 'Inter' } } as unknown as Parameters<typeof bandTeams>[2];
    const [long, brief] = bandTeams(aSeason({ rows }), 'pl', theme);
    expect([long.short, brief.short, long.players]).toEqual(['BDN', 'OGC', ['a1', 'a2', 'a3', 'a4', 'a5']]);
    expect(long.fit.line).toBeGreaterThan(brief.fit.line);
    // The letters for a missing logo are the widest in a wide heading font.
    const [plain, wide] = ['local-logik-2', 'local-logik-extended-9'].map((header) => bandTeams(aSeason({ rows }), 'pl', { fonts: { header, body: 'Inter' } } as unknown as typeof theme)[0].fit);
    expect(wide.letters).toBeGreaterThan(plain.letters);
    expect(wide.lettersText).toBe(plain.lettersText);
    // On two lines the box may be narrower than on one.
    expect(long.fit.title).toBeLessThan(long.fit.line);
  });
});
