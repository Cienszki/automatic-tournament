// The window of one match as the server draws it: before it, live, after it, and while its teams
// are not known; its ways to the neighbouring matches and out of it.
import { fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import type { GroupStandings, Model } from '@/features/stats';
import messages from '../../../../messages/pl.json';
import { buildMatchDetail, type DetailRows } from '../domain/match-detail';
import { buildMatchWindow } from '../domain/match-window';
import { day, matchRow, played, stageRow, testView } from '../domain/testing';
import type { ScheduleView } from '../domain/view';
import { MatchContent } from './match/MatchContent';

const visitor = vi.hoisted(() => ({ places: { team: null, caster: false } }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch: vi.fn() }) }));
vi.mock('@/features/site/frame', async (real) => ({ ...(await real<typeof import('@/features/site/frame')>()), useFrame: () => ({ visitor, href: () => '/liga/caster' }) }));
vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });

const member = (id: string, teamId: string, nickname: string, over: Partial<DetailRows['members'][number]> = {}): DetailRows['members'][number] =>
  ({ id, teamId, steamId64: `7656${id}`, nickname, kind: 'player', position: 'carry', mmr: 5000, joinedAt: '2026-01-01T00:00:00.000Z', left: false, avatarUrl: null, ...over });
const MEMBERS = [member('1', 'a', 'Ann'), member('2', 'a', 'Adam', { position: 'mid' }), member('3', 'b', 'Bea'), member('4', 'b', 'Bob', { position: 'mid', kind: 'substitute' })];
const game = (over: Partial<DetailRows['games'][number]> = {}): DetailRows['games'][number] => ({
  id: 'g1', number: 1, dotaMatchId: 8430102930, radiantTeamId: 'a', direTeamId: 'b', radiantWin: true, isForfeit: false, forfeitTeamId: null, durationSeconds: 2016, picksBans: [], ...over,
});
const line = (steamId64: string, teamId: string, over: Partial<DetailRows['performances'][number]> = {}): DetailRows['performances'][number] =>
  ({ gameId: 'g1', steamId64, teamId, heroId: 2, kills: 6, deaths: 0, assists: 11, lastHits: 300, heroDamage: 20_300, towerDamage: 9_900, netWorth: 25_400, profileName: null, ...over });

interface Extra extends Partial<Omit<DetailRows, 'match'>> { penalties?: DetailRows['match']['draftPenalties']; model?: Model; tables?: GroupStandings[] }
function show(view: ScheduleView, id: string, { penalties = [], model, tables, ...rows }: Extra = {}) {
  const m = view.season.byId.get(id)!;
  const detail = buildMatchDetail({ match: { id, teamAId: m.a, teamBId: m.b, status: m.status, draftPenalties: penalties }, games: [], performances: [], members: MEMBERS, standins: [], casters: [], ...rows });
  return render(
    <NextIntlClientProvider locale="pl" messages={{ schedule: messages.schedule, rounds: messages.rounds, match: messages.match }}>
      <MatchContent w={buildMatchWindow(view, m, detail, model ?? null, tables ?? [])} />
    </NextIntlClientProvider>,
  );
}
const href = (name: string | RegExp) => screen.getByRole('link', { name }).getAttribute('href');
const text = () => document.body.textContent!;

describe('a match to be played', () => {
  const view = testView('mmr-limited', [
    matchRow({ id: 'm0', slug: 'team-a-vs-team-c', teamBId: 'c', scheduledAt: day(-1), ...played(2, 0) }), matchRow({ id: 'm1' }),
    matchRow({ id: 'm2', slug: 'team-c-vs-team-d', teamAId: 'c', teamBId: 'd', scheduledAt: day(1) }),
  ]);

  it('shows its hour and day, both teams, and what a visitor can do', () => {
    show(view, 'm1');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Team A – Team B');
    expect(text()).toContain('18:00');
    expect(text()).toContain('poniedziałek, 22 czerwca');
    expect(screen.getByRole('link', { name: 'Team A' })).toHaveAttribute('href', '/liga/teams/team-a');
    const calendar = new URL(href('Dodaj do kalendarza Google')!);
    expect([calendar.searchParams.get('text'), calendar.searchParams.get('location')]).toEqual(['Liga: Team A – Team B', 'https://twitch.tv/liga']);
    expect(href('Przygotuj draft')).toBe('/liga/prep/team-a/team-b');
  });

  it('faces the line-ups by role, with MMR, a stand-in with both MMRs, and only registered substitutes', () => {
    show(view, 'm1', { standins: [
      { teamId: 'a', steamId64: '9', nickname: 'Zed', mmr: 4100, replacedMemberId: '1', games: [], avatarUrl: null },
      { teamId: 'a', steamId64: '8', nickname: 'Yan', mmr: 3900, replacedMemberId: '2', games: [2], avatarUrl: null },
    ] });
    expect(text()).toContain('Zed4100 MMRza Ann, 5000 MMR');
    expect(text()).toContain('Adam5000 MMRgra 2: Yan, 3900 MMR');
    expect(screen.getAllByText('Carry')).toHaveLength(1);
    expect(screen.getByText('Rezerwowi').parentElement).toHaveTextContent('–RezerwowiBBob');
    // Only a player of the team has a page; a stand-in has none.
    expect(screen.queryByRole('link', { name: /Zed/ })).toBeNull();
    expect(screen.getByRole('link', { name: /Adam/ })).toHaveAttribute('href', '/liga/teams/team-a/players/adam');
  });

  it('leads to the matches before and after it, and says when they are', () => {
    show(view, 'm1');
    // In the head, and once more under the match for a phone.
    const [[prev], [next]] = ['Poprzedni mecz: Team A – Team C', 'Następny mecz: Team C – Team D'].map((name) => screen.getAllByRole('link', { name }));
    expect([prev, next].map((a) => a.getAttribute('data-way'))).toEqual(['prev', 'next']);
    expect(next.parentElement).toHaveAttribute('data-tip', 'wt 23 cze, 18:00');
  });

  it('names its casters with their streams, and tells about a new time and a penalty', () => {
    const moved = testView('mmr-limited', [matchRow({ id: 'm1', scheduleState: 'proposed' })], { proposals: [{ matchId: 'm1', teamId: 'a', originalAt: day(0), proposedAt: day(1) }] });
    show(moved, 'm1', {
      penalties: [{ teamId: 'b', level: 1, games: [1], reason: 'za spóźnienie' }, { teamId: 'a', level: 3, games: [] }],
      casters: [{ name: 'Ryuzaki', avatarUrl: null, streamUrl: null, isMain: false }, { name: 'Odin', avatarUrl: null, streamUrl: 'https://twitch.tv/odin', isMain: true }],
    });
    expect(within(screen.getByRole('list', { name: 'Komentują' })).getAllByRole('listitem').map((x) => x.textContent)).toEqual(['OOdin', 'RRyuzaki']);
    expect(href(/Odin/)).toBe('https://twitch.tv/odin');
    expect(text()).toContain('Propozycja nowego terminu: wt 23 cze, 18:00');
    expect(text()).toContain('Kara draftu dla Team B: −30 s, gra 1, za spóźnienie');
    expect(text()).toContain('Kara draftu dla Team A: −130 s, cała seria');
  });

  it('names Twitch only for a stream on Twitch, and a caster without a nickname “Caster”', () => {
    const cast = (streamUrl: string) => ({ casters: [{ name: null, avatarUrl: 'https://example.test/me.jpg', streamUrl, isMain: true }] });
    const live = testView('mmr-limited', [matchRow({ id: 'm1', status: 'live' })]);
    const { unmount } = show(live, 'm1', cast('https://youtube.com/@nick'));
    expect(href('Oglądaj transmisję')).toBe('https://youtube.com/@nick');
    expect(screen.queryByText(/Twitch/)).toBeNull();
    expect(screen.getByRole('list', { name: 'Komentują' })).toHaveTextContent('Caster');
    expect(document.querySelector('img[src*="me.jpg"]')).toBeNull();
    unmount();
    show(live, 'm1', cast('https://twitch.tv/nick'));
    expect(href('Oglądaj na Twitchu')).toBe('https://twitch.tv/nick');
  });

  it('shows the organizer’s deadline while the captains have not agreed on a time', () => {
    show(testView('mmr-limited', [matchRow({ id: 'm1', scheduleState: 'unscheduled', deadlineAt: day(23) })]), 'm1');
    expect(text()).toContain('do 15 lip');
    expect(screen.queryByRole('link', { name: 'Dodaj do kalendarza Google' })).toBeNull();
  });
});

describe('a match with games', () => {
  const done = testView('swiss', [matchRow({ id: 'm1', ...played(2, 1) })]);
  const games = [game(), game({ id: 'g2', number: 2, radiantWin: false, dotaMatchId: null }), game({ id: 'g3', number: 3, isForfeit: true, forfeitTeamId: 'b', radiantWin: null, dotaMatchId: null })];
  const performances = [line('76561', 'a'), line('9', 'b', { kills: 3, heroId: null })];

  it('shows each game with its kills, length, OpenDota link and best player, and a game given up in words', () => {
    const best = { id: '76561', name: 'Ann', avatar: undefined };
    show(done, 'm1', { games, performances, members: [member('1', 'a', 'Ann', { steamId64: '76561' })], model: { games: [{ id: 'g1', mvp: { player: best } }], playerById: new Map() } as unknown as Model });
    const first = screen.getByRole('region', { name: 'Gra 1' });
    expect(first).toHaveTextContent('33:36');
    expect(first).toHaveTextContent('Zabójstwa: 6:3');
    expect(first).toHaveTextContent('AnnMVP');
    expect(within(first).getByRole('link', { name: 'OpenDota' })).toHaveAttribute('href', 'https://www.opendota.com/matches/8430102930');
    expect(first).toHaveTextContent('6/0/1130020.3k9.9k25.4k');
    expect(within(screen.getByRole('region', { name: 'Gra 2' })).queryByRole('link', { name: 'OpenDota' })).toBeNull();
    expect(text()).toContain('Gra 3: walkower, wygrywa Team A');
    expect(text()).not.toContain('MMR');
  });

  it('says whom a stand-in plays for, and names an account nobody knows', () => {
    show(done, 'm1', { games: [game()], performances: [...performances, line('404', 'b')], standins: [{ teamId: 'b', steamId64: '9', nickname: 'Zed', mmr: 4000, replacedMemberId: '3', games: [], avatarUrl: null }] });
    expect(text()).toContain('Zedza Bea');
    expect(text()).toContain('Nieznany gracz');
  });

  it('opens one game at a time where the columns have no room', () => {
    show(done, 'm1', { games, performances });
    expect(screen.getByRole('region', { name: 'Gra 1' })).toHaveAttribute('data-on');
    fireEvent.click(screen.getByRole('button', { name: /Gra 2/ }));
    expect(screen.getByRole('region', { name: 'Gra 2' })).toHaveAttribute('data-on');
    expect(screen.getByRole('region', { name: 'Gra 1' })).not.toHaveAttribute('data-on');
  });

  it('is live: which game is on, where to watch it, and the games that are over', () => {
    show(testView('swiss', [matchRow({ id: 'm1', status: 'live', scoreA: 1, scoreB: 0 })]), 'm1', { games: [game()], performances });
    expect(text()).toContain('Na żywo · gra 2');
    expect(href('Oglądaj na Twitchu')).toBe('https://twitch.tv/liga');
    expect(screen.getByRole('region', { name: 'Gra 1' })).toBeInTheDocument();
    // The game on now has no numbers yet: it says who plays.
    expect(screen.getByRole('region', { name: 'Gra 2' })).toHaveTextContent('Gra 2trwaTATeam AAAnnCarryAAdamMidTBTeam BBBeaCarry');
  });

  it('has no game on beside the others once all of them are over', () => {
    show(done, 'm1', { games, performances });
    expect(text()).not.toContain('trwa');
  });

  it('opens the numbers a phone has no room for with a tap on the row, but not on the name', () => {
    show(done, 'm1', { games: [game()], performances });
    const more = screen.getByRole('button', { name: 'Więcej liczb: Ann' });
    const row = more.closest('li')!;
    fireEvent.click(within(row).getByRole('link', { name: 'Ann' }));
    expect(more).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(within(row).getByText('6/0/11'));
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(row).toHaveTextContent('Last hits 300Hero damage 20.3k');
    fireEvent.click(more);
    expect(row).not.toHaveTextContent('Hero damage');
  });

  it('given up as a whole says so, with no games', () => {
    show(testView('swiss', [matchRow({ id: 'm1', ...played(2, 0), forfeitTeamId: 'b' })]), 'm1', { games: [game({ isForfeit: true, forfeitTeamId: 'b' })] });
    expect(screen.getByText('walkower')).toBeInTheDocument();
    expect(text()).not.toContain('Gra 1');
  });

  it('that was played again leads to the match that counts', () => {
    const view = testView('swiss', [matchRow({ id: 'm1', ...played() }), matchRow({ id: 'm2', slug: 'again', replacesMatchId: 'm1', scheduledAt: day(2) })]);
    show(view, 'm1');
    expect(href('Powtórzony 24 cze, ten wynik się nie liczy')).toBe('/liga/matches/again');
  });
});

describe('a match whose teams are not known', () => {
  it('shows both candidates of the match a team comes from, and where the winner plays next', () => {
    const view = testView('swiss', [
      matchRow({ id: 'semi', slug: 'team-a-vs-team-b', stageId: 'playoffs', round: 1, nextWinnerMatchId: 'final', nextWinnerSlot: 'a' }),
      matchRow({ id: 'semi2', stageId: 'playoffs', round: 1, teamAId: 'c', teamBId: 'd', nextWinnerMatchId: 'final', nextWinnerSlot: 'b' }),
      matchRow({ id: 'final', slug: 'final', stageId: 'playoffs', round: 2, teamAId: null, teamBId: null, scheduledAt: day(5) }),
    ]);
    const { unmount } = show(view, 'final');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Zwycięzca półfinału 1 – Zwycięzca półfinału 2');
    expect(screen.getByRole('link', { name: /Team A.*Ann.*Team B/ })).toHaveAttribute('href', '/liga/matches/team-a-vs-team-b');
    unmount();
    show(view, 'semi');
    expect(href('Zwycięzca gra dalej: Finał, sob 27 cze, 18:00')).toBe('/liga/matches/final');
  });

  it('shows the table both teams will come from', () => {
    const view = testView('swiss', [matchRow({ id: 'm1', stageId: 'playoffs', teamAId: null, teamBId: null })]);
    const row = (teamId: string, place: number, wins: number) => ({ teamId, teamName: `Team ${teamId.toUpperCase()}`, place, record: { wins, draws: 0, losses: 1 } });
    show(view, 'm1', { tables: [{ stageId: 'main', groupId: 'g', groupName: 'Swiss', standings: { rows: [row('c', 1, 3), row('d', 2, 2)] } }] as unknown as GroupStandings[] });
    expect(screen.getByRole('heading', { name: 'Tabela teraz' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((x) => x.textContent)).toEqual(['1TCTeam C3–1', '2TDTeam D2–1']);
  });

  it('says that the teams are not known when there is no table either', () => {
    show(testView('swiss', [matchRow({ id: 'm1', stageId: 'playoffs', teamAId: null, teamBId: null })], { stages: [stageRow({ kind: 'swiss' }), stageRow({ id: 'playoffs', kind: 'bracket' })] }), 'm1');
    expect(screen.getByText('Drużyny nie są jeszcze znane.')).toBeInTheDocument();
  });
});
