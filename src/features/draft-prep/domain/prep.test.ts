// Match preparation's own rules: the teams, line-ups and matches as the live tool's context route gave
// them, the accounts a captain may paste, and what the pages read out of the engine.
import { describe, expect, it } from 'vitest';
import { draftInput, fixtureContext, fixtureModel } from '../testing/match';
import { adviceOf, brief, gamesWith, pastDrafts, poolOf, say, stopsOf } from './advice';
import { prepContext, toAccount, toSteam64, type PrepInput, type PrepStandin, type PrepTeam } from './context';
import { accountIn, benchOf, firstFive, lineupOf, waitingOf } from './lineup';
import { sheetLines, sheetText, sheetView, topHeroes } from './sheet';

const id = (n: number) => `7656119800000000${n}`;
const team = (key: string) => ({ id: key, slug: `team-${key}`, name: `Team ${key}`, tag: null, logo: null, color: '#fff', elo: 1500 });
const member = (teamId: string, n: number, position: string | null, over = {}) => ({ teamId, steamId64: id(n), nickname: `p${n}`, position, kind: 'player', leftAt: null, avatarUrl: null, ...over });
const match = (key: string, a: string, b: string, over = {}) => ({ id: key, a, b, bestOf: 2, at: null, deadline: null, when: null, done: false, ended: 0, ...over });
const standin = (matchId: string, over = {}): PrepInput['standins'][number] => ({ matchId, teamId: 'a', steamId64: id(8), profileUrl: null, name: 'Zed', replaces: id(2), games: [], status: 'approved', ...over });
const input = (over: Partial<PrepInput>): PrepInput => ({ dates: { locale: 'pl', timeZone: 'Europe/Warsaw' }, teams: ['a', 'b', 'c'].map(team), members: [member('a', 1, 'carry'), member('a', 2, 'mid'), member('b', 3, 'carry')], matches: [], standins: [], ...over });

describe('the teams', () => {
  it('have their players with a Steam account; not the coach, not those who left, and no team without a player', () => {
    const { teams } = prepContext(input({ members: [member('a', 1, 'soft_support'), member('a', 2, 'mid', { kind: 'coach' }), member('a', 3, null, { leftAt: '2026-01-01' }), member('a', 4, null, { steamId64: null }), member('a', 5, null, { kind: 'substitute' })] }));
    expect(teams.map((x) => [x.id, x.players.map((p) => [p.name, p.role])])).toEqual([['a', [['p1', 'Soft Support'], ['p5', null]]]]);
    expect(teams[0].players[0].sid32).toBe(toAccount(id(1)));
    expect(toSteam64(toAccount(id(1)))).toBe(id(1));
  });

  it('know who stood in for them before, most often first, then the latest; nobody from the roster, nobody unaccepted', () => {
    const { teams } = prepContext(input({
      matches: [match('m1', 'a', 'b', { done: true, ended: 1 }), match('m2', 'a', 'b', { done: true, ended: 2 }), match('m3', 'a', 'b', { done: true, ended: 3 })],
      standins: [standin('m1'), standin('m2', { steamId64: id(9), name: 'Yan' }), standin('m3', { steamId64: id(7), name: 'Xil' }), standin('m3', { steamId64: id(7), name: 'Xil' }), standin('m1', { steamId64: id(1) }), standin('m2', { steamId64: id(6), status: 'pending' }), standin('m1', { teamId: 'b' })],
    }));
    expect(teams[0].pastStandins.map((s) => [s.name, s.matches])).toEqual([['Xil', 2], ['Yan', 1], ['Zed', 1]]);
  });
});

describe('the matches', () => {
  it('are those still to play between known teams, the nearest first and those without a time last', () => {
    const { matches } = prepContext(input({ matches: [match('late', 'a', 'b', { at: 20 }), match('none', 'a', 'b'), match('done', 'a', 'b', { done: true, at: 1 }), match('due', 'b', 'a', { deadline: 10 }), match('empty', 'a', 'c', { at: 5 })] }));
    expect(matches.map((m) => m.id)).toEqual(['due', 'late', 'none']);
  });

  it('have their stand-ins with an account, also read from the profile’s address', () => {
    const { matches: [m] } = prepContext(input({ matches: [match('m', 'a', 'b')], standins: [
      standin('m', { games: [2] }), standin('m', { steamId64: null, profileUrl: `https://steamcommunity.com/profiles/${id(9)}/`, name: 'Yan', status: 'pending' }),
      standin('m', { steamId64: null, profileUrl: 'https://steamcommunity.com/id/named' }), standin('m', { replaces: null }), standin('other'),
    ] }));
    expect(m.standins.map((s) => [s.name, s.sid32, s.status, s.games])).toEqual([['Zed', toAccount(id(8)), 'approved', [2]], ['Yan', toAccount(id(9)), 'pending', []]]);
  });
});

describe('the line-up', () => {
  const { teams } = prepContext(input({ members: [member('a', 6, null), member('a', 5, 'hard_support'), member('a', 1, 'mid'), member('a', 2, 'carry'), member('a', 3, 'carry'), member('a', 4, 'offlane'), member('a', 7, null)] }));
  const a: PrepTeam = teams[0];
  const reported = (status: PrepStandin['status']): PrepStandin => ({ teamId: 'a', replaces: id(1), sid32: '80', name: 'Zed', status, games: [] });

  it('is one player for each position, then whoever is left, five at most', () => {
    expect(firstFive(a, []).map((s) => [s.name, s.role])).toEqual([['p2', 'Carry'], ['p1', 'Mid'], ['p4', 'Offlane'], ['p5', 'Hard Support'], ['p6', null]]);
    expect(benchOf(a, firstFive(a, [])).map((s) => [s.name, s.origin])).toEqual([['p3', 'bench'], ['p7', 'bench']]);
  });

  it('takes an accepted stand-in in; one who waits is only offered; the captain’s change wins', () => {
    expect(firstFive(a, [reported('approved')])[1]).toMatchObject({ name: 'Zed', role: 'Mid', origin: 'approved', replaces: 'p1', sid64: toSteam64('80') });
    const line = lineupOf(a, [reported('pending')]);
    expect(line[1].name).toBe('p1');
    expect(waitingOf(a, [reported('pending')], line).map((s) => s.name)).toEqual(['Zed']);
    const own = { ...line[1], key: '80', sid32: '80', name: 'Zed', origin: 'pending' as const };
    const changed = lineupOf(a, [reported('pending')], { 1: own });
    expect(changed[1].name).toBe('Zed');
    expect(waitingOf(a, [reported('pending')], changed)).toEqual([]);
  });

  it('reads the account out of what a captain pastes', () => {
    expect([id(1), `https://steamcommunity.com/profiles/${id(1)}`, 'https://www.dotabuff.com/players/2272', 'opendota.com/players/2272/matches', ' 2272 '].map(accountIn)).toEqual([toAccount(id(1)), toAccount(id(1)), '2272', '2272', '2272']);
    expect(['Bociarnia', 'https://steamcommunity.com/id/named', '12', ''].map(accountIn)).toEqual([null, null, null, null]);
  });
});

describe('what the pages read out of the engine, for a real season', () => {
  const model = fixtureModel();
  const { teams: [us, them] } = fixtureContext();
  const d = draftInput(model, us, them);
  const rival = d.them.players[0];

  it('a player’s heroes by games are those with the most games, each with the counts of the season', () => {
    const pool = poolOf(rival, 'all', 5);
    const games = pool.map((h) => gamesWith(rival, h).games);
    expect(games).toEqual([...games].sort((x, y) => y - x));
    const own = model.games.flatMap((g) => g.perfs).filter((p) => p.player?.id === rival.p.sid64 && p.heroId === pool[0]);
    expect(gamesWith(rival, pool[0])).toEqual({ games: own.length, wins: own.filter((p) => p.win).length });
    expect(own.length).toBeGreaterThan(0);
    const chance = poolOf(rival, 'chance', 5).map((h) => rival.like.get(h)!);
    expect(chance).toEqual([...chance].sort((x, y) => y - x));
  });

  it('the bans against a player each take one of their heroes', () => {
    const all = [...d.them.players, ...d.us.players].map((pm) => ({ pm, stops: stopsOf(d, pm) }));
    expect(all.some(({ stops }) => stops.length > 0)).toBe(true);
    for (const { pm, stops } of all) {
      expect(stops.length).toBeLessThanOrEqual(4);
      for (const s of stops) expect(pm.like.get(s.hero)).toBeGreaterThan(0);
    }
  });

  it('a team’s earlier drafts are all its games, the newest first, each move by the side that made it', () => {
    const past = pastDrafts(model, them.id);
    const games = model.games.filter((g) => g.radiant === them.id || g.dire === them.id);
    expect(past.drafts).toHaveLength(games.length);
    expect(past.drafts.map((x) => x.start)).toEqual([...past.drafts.map((x) => x.start)].sort((x, y) => y - x));
    expect(past.wins).toBe(games.filter((g) => g.radiantWin === (g.radiant === them.id)).length);
    const bans = past.drafts.flatMap((x) => x.moves.filter((m) => m.theirs && !m.pick).map((m) => m.hero));
    for (const [hero, n] of past.bans) expect(bans.filter((h) => h === hero)).toHaveLength(n);
  });

  it('advises our move, expects theirs, and ends with the draft', () => {
    const [first, second] = [adviceOf(d, 6), adviceOf({ ...d, usFirst: false }, 6)];
    expect([first.ours, first.pick, first.ideas.length]).toEqual([true, false, 6]);
    expect(first.ideas[0].strength).toBe(1);
    expect([second.ours, second.ideas.every((x) => x.chance !== undefined && x.reason)]).toEqual([false, true]);
    expect(adviceOf({ ...d, steps: d.meta ? [...d.meta.keys()].slice(0, 24) : [] }, 6).done).toBe(true);
  });

  it('writes the engine’s reasons as sentences', () => {
    const label = 'odbiera: Leduu — 45% że wybiera przed naszymi następnymi banami';
    expect(say(label)).toBe('zabiera bohatera graczowi Leduu (45% szans, że wybierze przed naszymi następnymi banami)');
    expect(brief(label)).toBe('przeciw: Leduu');
  });

  it('the sheet names both orders and both ways to start, its roles as icons on the page and words in the copy', () => {
    const lines = sheetLines({ input: d, rival: them.name, when: 'pt., 2 sty, 20:00', bestOf: 3, word: (key) => key, hero: String });
    expect(lines[0]).toBe(`**versus ${them.name}** · pt., 2 sty, 20:00 · Bo3`);
    expect(lines.filter((l) => /weStart|theyStart/.test(l))).toHaveLength(2);
    expect(sheetText(lines)).not.toMatch(/⟦|⟧/);
    expect(sheetText(lines)).toContain(topHeroes(rival, 4).join(', '));
    const heading = sheetView(lines)[0];
    expect(heading).toEqual({ bold: true, parts: [`versus ${them.name} · pt., 2 sty, 20:00 · Bo3`] });
    expect(sheetView(lines)[3].parts.some((p) => typeof p !== 'string')).toBe(true);
  });
});
