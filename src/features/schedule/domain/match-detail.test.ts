import { describe, expect, it } from 'vitest';
import { googleCalendarUrl } from './calendar-link';
import { buildMatchDetail, type DetailRows } from './match-detail';

const member = (o: Partial<DetailRows['members'][number]>): DetailRows['members'][number] => ({
  id: 'm1', teamId: 'a', steamId64: '1', nickname: 'Ann', kind: 'player', position: 'carry', mmr: 5000, joinedAt: '2026-01-01T00:00:00.000Z', left: false, avatarUrl: null, ...o,
});
const game = (o: Partial<DetailRows['games'][number]>): DetailRows['games'][number] => ({
  id: 'g1', number: 1, dotaMatchId: 8000, radiantTeamId: 'a', direTeamId: 'b', radiantWin: true, isForfeit: false, forfeitTeamId: null, durationSeconds: 1800, picksBans: [], ...o,
});
const line = (o: Partial<DetailRows['performances'][number]>): DetailRows['performances'][number] => ({
  gameId: 'g1', steamId64: '1', teamId: 'a', heroId: 2, kills: 1, deaths: 1, assists: 1, lastHits: 100, heroDamage: 9000, towerDamage: 500, netWorth: 12000, profileName: null, ...o,
});
const standin = (o: Partial<DetailRows['standins'][number]>): DetailRows['standins'][number] => ({
  teamId: 'a', steamId64: '9', nickname: 'Sub', mmr: 4000, replacedMemberId: 'm1', games: [], avatarUrl: null, ...o,
});
const build = (o: Omit<Partial<DetailRows>, 'match'> & { match?: Partial<DetailRows['match']> }) => buildMatchDetail({
  games: [], performances: [], members: [], standins: [], casters: [], ...o,
  match: { id: 'x', teamAId: 'a', teamBId: 'b', status: 'completed', draftPenalties: [], ...o.match },
});

describe('the games of a match', () => {
  it('come in the order they were played, forfeits included, each with its winner', () => {
    const { games } = build({ games: [
      game({ id: 'g3', number: 3, dotaMatchId: null, isForfeit: true, forfeitTeamId: 'a', radiantWin: null, durationSeconds: null }),
      game({ id: 'g1', number: 1 }), game({ id: 'g2', number: 2, radiantWin: false }), game({ id: 'g4', number: 4, radiantWin: null }),
    ] });
    expect(games.map((g) => [g.number, g.winnerTeamId, g.forfeit])).toEqual([[1, 'a', false], [2, 'b', false], [3, 'b', true], [4, null, false]]);
  });

  it('list five players a side in the order of their roles, so a player is read across the games', () => {
    const performances = [1, 2, 3, 4, 5, 6].map((k) => line({ steamId64: String(k), kills: k }));
    const members = [member({ steamId64: '3', position: 'carry' }), member({ id: 'm2', steamId64: '6', position: 'hard_support' }), member({ id: 'm3', steamId64: '2', position: 'mid' })];
    const [g] = build({ games: [game({})], members, performances: [...performances, line({ steamId64: '20', teamId: 'b' }), line({ steamId64: '30', teamId: null })] }).games;
    expect(g.a.players.map((p) => p.steamId64)).toEqual(['3', '2', '6', '5', '4']);
    expect(g.b.players.map((p) => p.steamId64)).toEqual(['20']);
    expect([g.a.radiant, g.a.kills, g.b.radiant, g.b.kills]).toEqual([true, 20, false, 1]);
  });

  it('list the bans of each side in the order they were made, without a hero that was played after all', () => {
    const ban = (heroId: number, order: number, team: 0 | 1, isPick = false) => ({ heroId, order, team, isPick });
    const [g] = build({ games: [game({ picksBans: [ban(9, 3, 0), ban(8, 1, 0), ban(7, 2, 1), ban(2, 4, 0), ban(5, 5, 0, true)] })], performances: [line({ heroId: 2 })] }).games;
    expect([g.a.bans, g.b.bans]).toEqual([[8, 9], [7]]);
  });

  it('name a player by the roster, a stand-in by the request, and a guest by the profile', () => {
    const [g] = build({
      games: [game({})],
      members: [member({}), member({ id: 'm2', steamId64: '2', nickname: 'Old', left: true }), member({ id: 'm9', steamId64: '9', teamId: 'b', nickname: 'Own' })],
      standins: [standin({})],
      performances: [
        line({ steamId64: '1', kills: 9 }), line({ steamId64: '9', kills: 8, profileName: 'Profile' }), line({ steamId64: '2', kills: 7 }),
        line({ steamId64: '7', kills: 6, profileName: 'Guest' }), line({ steamId64: '8', kills: 5 }),
      ],
    }).games;
    expect(g.a.players.map((p) => [p.nickname, p.role, p.replaces, p.position])).toEqual([
      ['Ann', 'registered', null, 'carry'], ['Sub', 'standin', 'Ann', 'carry'], ['Old', 'registered', null, 'carry'], ['Guest', 'guest', null, null], [null, 'guest', null, null],
    ]);
    // Only a player of the team has a page to lead to.
    expect(g.a.players.map((p) => p.slug)).toEqual(['ann', null, null, null, null]);
  });

  it('of a live match are those that are over', () => {
    expect(build({ match: { status: 'live' }, games: [game({})] }).games).toHaveLength(1);
  });
});

describe('the rosters', () => {
  it('list the current players in role order with their stand-ins, without coaches', () => {
    const { rosters } = build({
      match: { status: 'scheduled' },
      members: [
        member({ id: 'm5', steamId64: '5', nickname: 'Five', position: 'hard_support', mmr: 0 }), member({}), member({ id: 'c', kind: 'coach', nickname: 'Coach' }),
        member({ id: 'gone', steamId64: '6', nickname: 'Gone', left: true }), member({ id: 'b1', teamId: 'b', nickname: 'Bea', position: null }),
      ],
      standins: [standin({ nickname: 'Late', games: [3, 2] }), standin({ nickname: 'Early', games: [1], mmr: 0 })],
    });
    expect(rosters.a.map((p) => [p.nickname, p.mmr])).toEqual([['Ann', 5000], ['Five', null]]);
    expect(rosters.a[0].standins).toEqual([{ steamId64: '9', nickname: 'Early', avatarUrl: null, mmr: null, games: [1] }, { steamId64: '9', nickname: 'Late', avatarUrl: null, mmr: 4000, games: [2, 3] }]);
    expect(rosters.b.map((p) => p.nickname)).toEqual(['Bea']);
    expect([...rosters.a, ...rosters.b].map((p) => p.slug)).toEqual(['ann', 'five', 'bea']);
  });

  it('hold the teams of the matches an open slot waits for', () => {
    expect(Object.keys(build({ match: { teamBId: null }, members: [member({}), member({ id: 'c1', teamId: 'c' }), member({ id: 'd1', teamId: 'd' })] }).rosters)).toEqual(['a', 'c', 'd']);
  });
});

describe('penalties, stand-ins and casters', () => {
  it('say what was decided and nothing about who decided it', () => {
    const issued = { issuedBy: 'uid', issuedAt: '2026-11-01T00:00:00.000Z', id: 'p' };
    const detail = build({ match: { draftPenalties: [{ teamId: 'a', level: 2, games: [1, 2], reason: ' late ', ...issued }, { teamId: 'b', level: 1, games: [] }] }, members: [member({})], standins: [standin({ games: [2, 1] }), standin({ replacedMemberId: null })] });
    expect(detail.penalties).toEqual([{ teamId: 'a', level: 2, games: [1, 2], reason: 'late' }, { teamId: 'b', level: 1, games: [], reason: null }]);
    expect(detail.standins).toEqual([{ teamId: 'a', nickname: 'Sub', replaces: 'Ann', games: [1, 2] }, { teamId: 'a', nickname: 'Sub', replaces: null, games: [] }]);
  });

  it('name a stand-in requested twice for the same player once', () => {
    const standins = [standin({ games: [2] }), standin({ games: [1] }), standin({ replacedMemberId: 'm2' }), standin({ replacedMemberId: 'm2', games: [1] })];
    expect(build({ members: [member({}), member({ id: 'm2', steamId64: '2', nickname: 'Bob' })], standins }).standins.map((s) => [s.replaces, s.games]))
      .toEqual([['Ann', [1, 2]], ['Bob', []]]);
  });

  it('put the main caster first, else whoever came first, and keep one without a nickname', () => {
    const c = (name: string | null, isMain = false) => ({ name, avatarUrl: null, streamUrl: null, isMain });
    const names = (casters: DetailRows['casters']) => build({ match: { status: 'scheduled' }, casters }).casters.map((x) => [x.name, x.main]);
    expect(names([c('A'), c(null), c('B', true)])).toEqual([['B', true], ['A', false], [null, false]]);
    expect(names([c(null, true), c('A'), c('B')])).toEqual([[null, true], ['A', false], ['B', false]]);
    expect(names([c(null)])).toEqual([[null, true]]);
    expect(build({ casters: [c('A', true)] }).casters).toHaveLength(1);
  });

  it('link only to web addresses', () => {
    const links = (url: string | null) => {
      const [caster] = build({ match: { status: 'scheduled' }, casters: [{ name: 'A', avatarUrl: url, streamUrl: url, isMain: true }] }).casters;
      return [caster.avatarUrl, caster.streamUrl];
    };
    for (const url of ['https://twitch.tv/a', 'http://example.test/a']) expect(links(url)).toEqual([url, url]);
    expect(links('twitch.tv/a')).toEqual(['https://twitch.tv/a', 'https://twitch.tv/a']);
    for (const url of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', '', null]) expect(links(url), String(url)).toEqual([null, null]);
  });
});

describe('googleCalendarUrl', () => {
  it('names the moment in UTC, two hours long', () => {
    const url = new URL(googleCalendarUrl('Liga - A vs B', Date.parse('2026-11-05T22:30:00.000Z')));
    expect(url.searchParams.get('dates')).toBe('20261105T223000Z/20261106T003000Z');
    expect(url.searchParams.get('text')).toBe('Liga - A vs B');
    expect(url.searchParams.has('location')).toBe(false);
    expect(new URL(googleCalendarUrl('x', 0, 'https://twitch.tv/liga')).searchParams.get('location')).toBe('https://twitch.tv/liga');
  });
});
