import { describe, expect, it } from 'vitest';
import { day, played } from '@/features/schedule/testing';
import { presentationSchema, themeSchema, type Presentation } from '@/platform/db/schema/json';
import { defaultTheme } from '../../../../scripts/seed/defaults';
import { accountOf, aModel } from '@/features/teams/testing';
import { bestFive, lastCards, pickemTeaser, winnerOf, winnerPicks } from './games';
import { startHero, startWords } from './hero';
import { lineup, memberTeam } from './member';
import { recordOf } from './teams';
import { aStart, inGroup, world } from './testing';

const PLAYED = [inGroup('m1', 'a', 'b', { ...played(2, 0), scheduledAt: day(-7) }), inGroup('m2', 'a', 'c', { ...played(1, 1), round: 2, scheduledAt: day(-6) })];
const MODEL = aModel([
  { id: 'g1', match: 'm1', radiant: 'a', dire: 'b', radiantWin: true, start: 1_780_000_000 }, { id: 'g2', match: 'm1', radiant: 'b', dire: 'a', radiantWin: false, start: 1_780_010_000 },
  { id: 'g3', match: 'm2', radiant: 'a', dire: 'c', radiantWin: false, start: 1_780_090_000 },
]);

describe("whom people pick to win", () => {
  it('reads both kinds of answer', () => {
    expect([winnerOf({ kind: 'placement-baskets', baskets: { place_1: ['a'], place_2: ['b'] } }), winnerOf({ kind: 'placement-baskets', baskets: {} }), winnerOf({ kind: 'team-scores', scores: { b: 3, a: 3, c: 1 } })]).toEqual(['a', null, 'a']);
  });
  const picks = winnerPicks([{ kind: 'team-scores', scores: { b: 1 } }, { kind: 'team-scores', scores: { b: 1 } }, { kind: 'team-scores', scores: { c: 1 } }, { kind: 'team-scores', scores: {} }]);
  it('counts them, and has the champion among the teams even when nobody believed in them', () => {
    const { season } = world({ matches: PLAYED });
    expect(picks).toEqual({ total: 3, byTeam: { b: 2, c: 1 } });
    expect(pickemTeaser(season, picks, { champion: null, deadline: '2026-06-20T18:00:00Z' })).toEqual({ champion: null, closes: Date.parse('2026-06-20T18:00:00Z'), teams: [{ team: 'b', share: 67 }, { team: 'c', share: 33 }] });
    expect(pickemTeaser(season, picks, { champion: 'a', deadline: undefined })).toMatchObject({ champion: 'a', closes: Date.parse(day(-7)), teams: [{ team: 'b' }, { team: 'c' }, { team: 'a', share: 0 }] });
  });
  it('has the teams without numbers before the first answer', () => {
    expect(pickemTeaser(world().season, { total: 0, byTeam: {} }, { champion: null, deadline: undefined })?.teams).toEqual(['a', 'b', 'c', 'd'].map((team) => ({ team, share: null })));
  });
});

describe('the games of the last round', () => {
  it('have the best at every position of the last round with points', () => {
    const { season, view, shell } = world({ matches: PLAYED, model: MODEL });
    const five = bestFive(season, view.schedule, shell.theme)!;
    expect(five.map((p) => p.role)).toEqual(['carry', 'mid', 'offlane', 'soft_support', 'hard_support']);
    expect(five.every((p) => p.team === 'c')).toBe(true);
    expect(bestFive({ ...season, model: null }, view.schedule, shell.theme)).toBeNull();
  });
  it('have nobody of an earlier round', () => {
    const apart = world({ matches: [inGroup('m1', 'a', 'b', { ...played(2, 0), scheduledAt: day(-14) }), PLAYED[1]], model: MODEL });
    expect(apart.view.schedule.steps.map((s) => [...s.ids])).toEqual([['m1'], ['m2']]);
    const teams = bestFive(apart.season, apart.view.schedule, apart.shell.theme)!.map((p) => p.team);
    expect(new Set(teams)).toEqual(new Set(['c']));
    // Each point is of that round's one game, not of the season.
    const last = MODEL.games.find((g) => g.matchId === 'm2')!.perfs;
    expect(bestFive(apart.season, apart.view.schedule, apart.shell.theme)!.map((p) => p.points)).toEqual(['carry', 'mid', 'offlane', 'soft_support', 'hard_support'].map((_, i) => last.find((x) => x.pid === accountOf(`c${i + 1}`))!.score));
  });
  it('have three cards of the last series, the strongest in the middle', () => {
    const cards = lastCards(MODEL, 'league');
    expect(cards).toHaveLength(3);
    expect(cards.map((c) => c.id.split(':')[1])).toEqual(['m2', 'm2', 'm2']);
    expect(cards[1].ovr).toBeGreaterThanOrEqual(cards[0].ovr);
    expect(cards[0].ovr).toBeGreaterThanOrEqual(cards[2].ovr);
    expect(new Set(cards.map((c) => c.player.name)).size).toBe(3);
    expect(lastCards(null, 'league')).toEqual([]);
  });
  it('are on the page only where the organizer turned them on', () => {
    const off = aStart({ matches: PLAYED, model: MODEL });
    const on = aStart({ matches: PLAYED, model: MODEL, features: { pickem: true, fantasy: true, cards: true } });
    expect([off.pickem, off.fantasy, off.deck]).toEqual([null, null, []]);
    expect([on.pickem?.teams.length, on.fantasy?.length, on.deck.length]).toEqual([4, 5, 3]);
    expect(on.record).toMatchObject({ opponent: expect.any(String), date: expect.stringMatching(/^\d+ \p{L}+$/u) });
  });
});

describe("a member's own part", () => {
  const mine = (id: string) => { const { season, view, shell } = world({ matches: PLAYED, model: MODEL }); return memberTeam(season, view, shell.theme, { id, stage: true }); };
  it('has the five with their heroes, the place, the record and the form', () => {
    const team = mine('a');
    expect(team).toMatchObject({ id: 'a', place: 1, record: '1–1–0', form: ['won', 'drawn'] });
    expect(team.five.map((p) => [p.name, p.steamId, p.hero > 0, p.points !== null])).toEqual([1, 2, 3, 4, 5].map((n) => [`a${n}`, accountOf(`a${n}`), true, true]));
    const { played: some, order } = lineup(team.five);
    expect(some).toBe(true);
    expect(order[0].points).toBe(Math.max(...team.five.map((p) => p.points!)));
  });
  it('says nothing of a proposed time, which no public page shows', () => {
    const proposals = [{ matchId: 'm3', proposedAt: day(3), originalAt: null, teamId: 'b' }];
    const { season, view, shell } = world({ matches: [...PLAYED, inGroup('m3', 'b', 'a', { round: 3, scheduledAt: day(3), scheduleState: 'proposed' })], model: MODEL, proposals });
    expect(memberTeam(season, view, shell.theme, { id: 'a', stage: true })).toEqual(mine('a'));
  });
  it('has the five by position before their first game', () => {
    const { played: some, order } = lineup(mine('d').five);
    expect([some, order.map((p) => p.role)]).toEqual([false, ['carry', 'mid', 'offlane', 'soft_support', 'hard_support']]);
  });
});

it("counts a team's free win in its record, and a showmatch or a match played again never", () => {
  const { view } = world({ matches: [...PLAYED, inGroup('show', 'a', 'd', { kind: 'showmatch', ...played(0, 2) }), inGroup('bye', 'a', 'a', { teamBId: null, round: 3, status: 'bye' }), inGroup('again', 'b', 'a', { replacesMatchId: 'm1', ...played(2, 0) })] });
  expect(recordOf(view.schedule, 'a')).toBe('1–1–1');
  expect(recordOf(view.schedule, 'd')).toBeNull();
});

it('counts a level series with a game given up as a draw, one nobody came to as lost by both', () => {
  const { view } = world({ matches: [
    inGroup('half', 'a', 'b', { ...played(1, 1), forfeitTeamId: 'b' }), inGroup('empty', 'a', 'c', { round: 2, ...played(0, 0) }),
  ] });
  expect(['a', 'b', 'c'].map((id) => recordOf(view.schedule, id))).toEqual(['0–1–1', '0–1–0', '0–1']);
});

describe('the first screen', () => {
  const theme = themeSchema.parse({ ...defaultTheme(), logos: { main: '/logos/x.png' } });
  const hero = (over: Record<string, unknown>) => startHero(presentationSchema.parse({ hero: { layout: 'logo-promo', ...over }, sponsor: { enabled: false, slides: [] }, links: {}, prizesPage: {} }), theme, 'Liga');
  const clip = { url: 'https://x.pl/a.mp4', mobileUrl: 'https://x.pl/m.mp4', posterUrl: 'https://x.pl/a.jpg' };
  it("without the organizer's choice is the style nearest to the page they made", () => {
    expect(hero({}).style).toBe('logo');
    expect(hero({ promoImageUrl: '/p.jpg' }).style).toBe('clip');
    expect(hero({ layout: 'three-images', leftImageUrl: '/l.png' })).toMatchObject({ style: 'sides', left: { kind: 'picture', src: '/l.png' }, right: { kind: 'hero', hero: { id: 69 } } });
    expect(hero({ layout: 'video', media: { full: { type: 'video', video: clip } } })).toMatchObject({ style: 'full-clip', clip });
    expect(hero({ media: { promo: { type: 'video', video: clip } } })).toMatchObject({ style: 'clip', clip, glow: false, socials: 'corner' });
  });
  it('is what the organizer chose, or the logo where the chosen style has no clip', () => {
    expect(hero({ style: 'triptych', glow: true, socials: 'title', heroes: [{ id: 1 }, { id: 2, mirror: true }] })).toMatchObject({ style: 'triptych', glow: true, socials: 'title', gallery: [{ hero: { id: 1 } }, { hero: { id: 2, mirror: true } }, { hero: { id: 69 } }] });
    expect(['band', 'full-clip', 'clip'].map((style) => hero({ style }).style)).toEqual(['logo', 'logo', 'logo']);
  });
  it('cuts a logo only by the frame measured for this very file', () => {
    const frame = { src: '/logos/x.png', ratio: 2, x: [0.1, 0.9], y: [0.2, 0.8] };
    expect(hero({ logoFrame: frame }).logo).toEqual({ src: '/logos/x.png', frame });
    expect(hero({ logoFrame: { ...frame, src: '/logos/old.png' } }).logo).toEqual({ src: '/logos/x.png', frame: null });
  });
  it('leaves the end of the sign-ups to the moment', () => {
    const presentation = { hero: { title: ' ' }, links: { twitch: 'https://twitch.tv/x', discord: 'https://discord.gg/x' } } as unknown as Presentation;
    expect(startWords(presentation, { name: 'Liga', description: 'Turniej do 25k MMR. Zapisy do 20.06' })).toEqual({ title: 'Liga', description: 'Turniej do 25k MMR.', discord: 'https://discord.gg/x', trailer: null, socials: [{ key: 'twitch', href: 'https://twitch.tv/x' }] });
  });
});
