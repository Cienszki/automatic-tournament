import { describe, expect, it } from 'vitest';
import { accountLinks, playerPage } from './player-page';
import { findPlayer, findTeam, type MemberRow } from './season';
import { heroesOf, teamPage } from './team-page';
import { accountOf, aMatchRow, aMemberRow, aModel, aSeason, aTeamRow, five, someRows, WORDS } from './testing';

const model = aModel([
  { id: 'g1', match: 'm', radiant: 'a', dire: 'b', radiantWin: true, start: 1_772_000_000, pb: [[90, 0, 1, 1], [10, 1, 1, 2], [91, 0, 0, 3], [15, 1, 0, 4]] },
  { id: 'g2', match: 'm', radiant: 'b', dire: 'a', radiantWin: false, start: 1_772_010_000, pb: [[90, 0, 0, 1], [16, 1, 1, 2]] },
]);
const pubs = (...ids: number[]) => ({ overall: ids.map((heroId) => ({ heroId, games: 10, win: 5 })), recent: ids.slice(0, 1).map((heroId) => ({ heroId, games: 4, win: 3 })) });
const page = (members: MemberRow[], o: Parameters<typeof aSeason>[0] = {}) => teamPage(aSeason({ rows: someRows({ members }), ...o }), WORDS, 'a');

describe('a team’s page', () => {
  it('lists the line-up in role order, then the substitutes; not the coach, nor one who left', () => {
    const members = [aMemberRow({ id: 'sub', teamId: 'a', kind: 'substitute', position: 'carry' }), ...five('a').reverse(), aMemberRow({ id: 'left', teamId: 'a', leftAt: '2026-02-01T00:00:00.000Z' }), aMemberRow({ id: 'trener', teamId: 'a', kind: 'coach' })];
    expect(page(members).players.map((p) => p.name)).toEqual(['a1', 'a2', 'a3', 'a4', 'a5', 'sub']);
    expect(page(members).coach).toBeNull();
    expect(page(members, { coaches: true }).coach).toBe('trener');
  });

  it('gives points only to those who played, and marks the best', () => {
    const { players } = page([...five('a'), aMemberRow({ id: 'new', teamId: 'a', kind: 'substitute' })], { model });
    expect(players.at(-1)).toMatchObject({ name: 'new', score: null, best: false });
    expect(players.filter((p) => p.best).length).toBeGreaterThanOrEqual(1);
    expect(Math.max(...players.map((p) => p.score ?? -Infinity))).toBe(players.find((p) => p.best)!.score);
  });

  it('draws a player’s heroes of the season, before it the ones of public games', () => {
    const members = five('a', { pubs: pubs(7, 8, 9) });
    expect(page(members).players[0].heroes).toEqual([7]);
    expect(page(members, { model }).players[0]).toMatchObject({ heroes: [10], recent: [{ hero: 7, games: 4, won: 3 }] });
    expect(page(members).players[0].overall.map((h) => h.hero)).toEqual([7, 8, 9]);
  });

  it('shows no MMR where the tournament has none', () => {
    expect(page(five('a', { mmr: 0 })).players[0].mmr).toBeNull();
    expect(page(five('a', { mmr: 4321 })).players[0].mmr).toBe(4321);
  });

  it('tells how the team plays only after its first game', () => {
    expect(page(five('a')).style).toBeNull();
    expect(teamPage(aSeason({ model }), WORDS, 'c').style).toBeNull();
    const style = page(five('a'), { model }).style!;
    // It was Radiant once; the first pick was the other team's in g1 (dire), its own in g2.
    expect(style).toMatchObject({ games: 2, radiant: 1, firstPick: { n: 1, of: 2 }, bansAgainst: [{ hero: 90, games: 2 }], bansBy: [{ hero: 91, games: 1 }] });
    expect(style.picks.length).toBeLessThanOrEqual(4);
  });

  it('names every hero it draws', () => {
    const p = page(five('a', { pubs: pubs(7) }), { model, matches: [aMatchRow({ id: 'm', status: 'completed', scheduledAt: '2026-02-20T18:00:00.000Z' })] });
    const heroes = heroesOf(p);
    expect(heroes).toEqual(expect.arrayContaining([7, 90, 91, 10, 15]));
    expect(new Set(heroes).size).toBe(heroes.length);
  });
});

describe('a player’s panel', () => {
  const season = aSeason({ model, matches: [aMatchRow({ id: 'm', slug: 'a-vs-b', matchday: 3, status: 'completed', scheduledAt: '2026-02-20T18:00:00.000Z' })] });

  it('has the games from the oldest, each with its rival, round and points', () => {
    const p = playerPage(season, WORDS, findPlayer(season, 'a', 'a1')!);
    expect(p.games.map((g) => [g.id, g.rival, g.round, g.won, g.kda])).toEqual([['g1', 'b', 'Kolejka 3', true, [8, 2, 12]], ['g2', 'b', 'Kolejka 3', true, [8, 2, 12]]]);
    // Each leads to its match, on the day the match stands on everywhere.
    expect(p.games.map((g) => [g.date, g.place])).toEqual(Array(2).fill(['20 lut', { kind: 'match', id: 'a-vs-b' }]));
    expect(p).toMatchObject({ record: [2, 0], kda: [8, 2, 12], season: [{ hero: 10, games: 2, won: 2 }], score: { place: 1, of: 2 } });
    expect(p.games.every((g) => g.points !== null)).toBe(true);
  });

  it('is there without a game too, with no numbers', () => {
    expect(playerPage(season, WORDS, findPlayer(season, 'c', 'c1')!)).toMatchObject({ record: null, kda: null, score: null, season: [], games: [] });
  });

  it('gives three links of an account from any of its forms, and Steam alone from a short address', () => {
    const id = '76561198035416974';
    expect(accountLinks({ steamId64: id })).toMatchObject({ name: '75151246', links: [{ site: 'Steam' }, { site: 'Dotabuff', href: 'https://www.dotabuff.com/players/75151246' }, { site: 'OpenDota' }] });
    expect(accountLinks({ profileUrl: `https://steamcommunity.com/profiles/${id}/` })!.links).toHaveLength(3);
    expect(accountLinks({ profileUrl: 'https://steamcommunity.com/id/szpako/' })).toEqual({ name: 'szpako', links: [{ site: 'Steam', href: 'https://steamcommunity.com/id/szpako/' }] });
    expect(accountLinks({ profileUrl: 'javascript:alert(1)' })).toBeNull();
    expect(accountLinks({})).toBeNull();
  });
});

describe('an address', () => {
  const season = aSeason({ rows: someRows({
    teams: [aTeamRow({ id: 'a', name: 'Kępski Kryształ' })],
    members: [aMemberRow({ id: 'old', teamId: 'a', nickname: 'Doge', steamId64: accountOf('doge'), leftAt: '2026-02-01T00:00:00.000Z' }), aMemberRow({ id: 'back', teamId: 'a', nickname: 'Doge', steamId64: accountOf('doge'), joinedAt: '2026-03-01T00:00:00.000Z' }), aMemberRow({ id: 'coach', teamId: 'a', kind: 'coach', nickname: 'Trener' })],
  }) });

  it('names a team by its name or its old id', () => {
    expect(findTeam(season, 'kepski-krysztal')?.id).toBe('a');
    expect(findTeam(season, 'a')?.id).toBe('a');
    expect(findTeam(season, 'b')).toBeNull();
  });

  it('names the roster entry of a player who left and came back, and never a coach', () => {
    for (const address of ['doge', accountOf('doge')]) expect(findPlayer(season, 'a', address)?.id).toBe('back');
    expect(findPlayer(season, 'a', 'old')?.id).toBe('old');
    expect(findPlayer(season, 'a', 'trener')).toBeNull();
  });
});
