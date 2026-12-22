import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import pl from '../../../../messages/pl.json';
import type { MatchDetail } from '../domain/match-detail';
import type { Card, CalendarColumn, LeagueRound } from '../domain/schedule';
import { CalendarCarousel } from './CalendarCarousel';
import { MatchdayCarousel } from './MatchdayCarousel';
import MatchDialog from './MatchDialog';
import { RoundCarousel } from './RoundCarousel';
import { ScheduleProvider } from './schedule-context';

const NOW = new Date('2026-11-12T12:00:00.000Z');
const card = (id: string, day: number, o: Partial<Card> = {}): Card => ({
  id, a: 'a', b: 'b', status: 'completed', scoreA: 2, scoreB: 1, bestOf: 3, at: Date.parse(`2026-11-${String(day).padStart(2, '0')}T18:00:00Z`),
  date: `dzień ${day}`, time: '19:00', ...o,
});
const open = (id: string, day: number, o: Partial<Card> = {}) => card(id, day, { status: 'scheduled', ...o });

const page = (children: React.ReactNode) => (
  <NextIntlClientProvider locale="pl" messages={{ schedulePage: pl.schedulePage, matchDialog: pl.matchDialog }}>
    <ScheduleProvider
      tournament={{ id: 't', name: 'Liga', locale: 'pl', timeZone: 'Europe/Warsaw' }}
      teams={{ a: { name: 'Aniołki', logoUrl: null }, b: { name: '龙战队', logoUrl: null } }}
    >
      {children}
    </ScheduleProvider>
  </NextIntlClientProvider>
);
const visible = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-match]')].filter((x) => !x.closest('[hidden]')).map((x) => x.getAttribute('data-match'));

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
  // jsdom has no modal dialogs: these open and close one as the browser does, focus included.
  let before: Element | null = null;
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    before = document.activeElement;
    this.open = true;
    this.querySelector<HTMLElement>('button')?.focus();
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    if (before instanceof HTMLElement) before.focus();
    this.dispatchEvent(new Event('close'));
  };
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('RoundCarousel', () => {
  const rounds = [
    { number: 1, cards: [card('m1', 1), card('m2', 2, { scoreA: 1, scoreB: 1 })], byeTeams: ['Kotwica'] },
    { number: 2, cards: [card('m3', 8), open('m4', 15, { b: null, date: null, time: null, at: null })], byeTeams: [] },
    { number: null, cards: [open('m5', 22, { playoff: 'GF' })], byeTeams: [] },
  ];

  it('opens on the round in progress, with every other round in the page', () => {
    const { container } = render(page(<RoundCarousel rounds={rounds} />));
    expect(container.querySelectorAll('[data-match]')).toHaveLength(5);
    expect(visible(container)).toEqual(['m3', 'm4']);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Runda 2');
    expect(screen.getByText('Rozegrane 1 / 2')).toBeInTheDocument();
  });

  it('shows a score, a series length, an unknown date and team, and moves to the byes and the playoffs', () => {
    const { container } = render(page(<RoundCarousel rounds={rounds} />));
    const [m3, m4] = ['m3', 'm4'].map((id) => within(container.querySelector<HTMLElement>(`[data-match="${id}"]`)!));
    expect(m3.getByText('2')).toBeInTheDocument();
    for (const text of ['BO3', 'TBD', '--:--', 'TBA']) expect(m4.getByText(text)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Poprzednia: Runda 1' }));
    expect(visible(container)).toEqual(['m1', 'm2']);
    expect(screen.getByText('Wolny los: Kotwica')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Playoffs' }));
    expect(visible(container)).toEqual(['m5']);
    expect(screen.getByText('Playoffs · GF')).toBeVisible();
  });
});

describe('MatchdayCarousel', () => {
  const day = (number: number, ...cards: Card[]) => ({ number, columns: [
    { id: 'g1', name: 'Elite', tier: 1, color: '#FFD700', cards }, { id: 'g2', name: 'Adept', tier: 3, color: null, cards: [] },
  ] });
  // Matchday 2 is past but one of its matches was never played: the page opens on it, the clock moves on.
  const rounds: LeagueRound[] = [{ number: 1, matchdays: [day(1, card('m1', 1)), day(2, open('m2', 8)), day(3, open('m3', 15))] }, { number: 2, matchdays: [day(1, open('m4', 22))] }];

  it('has no clock in its HTML and opens on today’s matchday in the browser', () => {
    const html = renderToString(page(<MatchdayCarousel rounds={rounds} />));
    expect(html).toContain('Kolejka 2</h2>');
    const { container } = render(page(<MatchdayCarousel rounds={rounds} />));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Kolejka 3');
    expect(visible(container)).toEqual(['m3']);
    expect(container.querySelectorAll('[data-match]')).toHaveLength(4);
  });

  it('shows every division, empty ones too, and changes the round from its list', () => {
    const { container } = render(page(<MatchdayCarousel rounds={rounds} />));
    expect(screen.getAllByText('Elite').length).toBe(4);
    expect(screen.getAllByText('Brak meczów w tej kolejce').length).toBe(4);
    fireEvent.click(screen.getByRole('button', { name: 'Wybierz rundę: Runda 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Runda 2' }));
    expect(visible(container)).toEqual(['m4']);
    expect(screen.queryByRole('button', { name: 'Runda 1' })).toBeNull();
  });
});

describe('CalendarCarousel', () => {
  const columns: CalendarColumn[] = [1, 5, 8, 11, 20].map((d) => ({ label: `${d} lis`, cards: [d < 12 ? card(`m${d}`, d) : open(`m${d}`, d)] }));

  it('centres the next match, whatever the width, and names the columns around', () => {
    const { container } = render(page(<CalendarCarousel columns={columns} />));
    expect(container.querySelector<HTMLElement>('[style*="--center"]')!.style.getPropertyValue('--center')).toBe('4');
    // Three columns fit in the test browser: the last three show.
    expect([...container.querySelectorAll('section')].map((s) => s.hasAttribute('inert'))).toEqual([true, true, false, false, false]);
    fireEvent.click(screen.getByRole('button', { name: 'Wcześniej: 5 lis' }));
    expect([...container.querySelectorAll('section')].map((s) => s.hasAttribute('inert'))).toEqual([true, false, false, false, true]);
    expect(screen.getByRole('button', { name: 'Później: 20 lis' })).toBeEnabled();
  });
});

const detail: MatchDetail = {
  id: 'm1', rosters: null, casters: [],
  penalties: [{ teamId: 'a', level: 2, games: [1, 2], reason: 'spóźnienie' }],
  standins: [{ teamId: 'a', nickname: 'Zastępca', replaces: 'Ann', games: [1] }, { teamId: 'b', nickname: 'Drugi', replaces: null, games: [] }],
  games: [
    { number: 1, dotaMatchId: 8000, forfeit: false, durationSeconds: 2047, winnerTeamId: 'a', b: [], a: [
      { steamId64: '1', nickname: 'Ann', role: 'registered', replaces: null, mmr: 5000, hero: 'Axe', kills: 10, deaths: 2, assists: 7, gpm: 500, xpm: 600 },
      { steamId64: '2', nickname: null, role: 'guest', replaces: null, mmr: null, hero: null, kills: 0, deaths: 0, assists: 0, gpm: 0, xpm: 0 },
    ] },
    { number: 2, dotaMatchId: null, forfeit: true, durationSeconds: null, winnerTeamId: 'b', a: [], b: [] },
  ],
};
const answer = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }));
const dialogOf = (c: Card, onClose = () => {}) => render(page(<MatchDialog match={{ card: c, accent: '#FFD700' }} onClose={onClose} />));

describe('MatchDialog', () => {
  it('shows the card at once and the games, penalties and stand-ins when they are read', async () => {
    const fetched = vi.fn(() => answer(200, detail));
    vi.stubGlobal('fetch', fetched);
    const { container } = dialogOf(card('m1', 1));
    expect(screen.getByText('Ukończony')).toBeInTheDocument();
    expect(screen.getByText('Best of 3')).toBeInTheDocument();
    expect(await screen.findByText('34:07')).toBeInTheDocument();
    expect(fetched.mock.calls[0]).toEqual(['/api/v1/matches/detail?tournamentId=t&matchId=m1', expect.anything()]);
    for (const text of ['Axe', '(5000)', '500g · 600x', 'Nieznany (ID: 2)', 'Walkover', 'Powód: spóźnienie', 'Zastępca', 'za Ann', '(Gra 1)', '(cała seria)', 'Brak danych']) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.getByText('Aniołki — kara draftu −70s (Poziom 2) na gry 1, 2.')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-game]')).toHaveLength(2);
    expect([...container.querySelectorAll('a')].map((a) => a.href)).toEqual(['https://www.opendota.com/matches/8000']);
  });

  it('shows the date as a calendar link, the casters and the rosters of a match to be played', async () => {
    vi.stubGlobal('fetch', () => answer(200, {
      ...detail, games: [], standins: [], penalties: [],
      casters: [{ name: 'Vanrood', avatarUrl: null, streamUrl: 'https://twitch.tv/vanrood', main: true }, { name: 'Steven', avatarUrl: null, streamUrl: null, main: false }],
      rosters: { a: [{ nickname: 'Ann', position: 'mid', mmr: 5000, standins: [{ nickname: 'Zastępca', mmr: 4000, games: [2] }] }], b: [] },
    } satisfies MatchDetail));
    dialogOf(open('m1', 15));
    expect(await screen.findByText('Vanrood')).toBeInTheDocument();
    for (const text of ['Castuje', 'co-caster', 'Steven', 'twitch.tv/vanrood', 'Ann', '(5000)', 'Gra 2', 'Zastępca', '(4000)']) expect(screen.getByText(text)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: '15 listopada 2026 19:00' });
    expect(new URL(link.getAttribute('href')!).searchParams.get('text')).toBe('Liga - Aniołki vs 龙战队');
    expect(screen.queryByText('Brak zaimportowanych gier')).toBeNull();
  });

  it('says when nothing was imported, and lets the visitor try again after a failure', async () => {
    const fetched = vi.fn().mockImplementationOnce(() => answer(503, {})).mockImplementation(() => answer(200, { ...detail, games: [], penalties: [], standins: [] }));
    vi.stubGlobal('fetch', fetched);
    dialogOf(card('m1', 1));
    fireEvent.click(await screen.findByRole('button', { name: 'Spróbuj ponownie' }));
    expect(await screen.findByText('Brak zaimportowanych gier')).toBeInTheDocument();
  });

  it('closes from its button and from the backdrop, not from its content', async () => {
    vi.stubGlobal('fetch', () => answer(200, detail));
    const onClose = vi.fn();
    const { container } = dialogOf(card('m1', 1), onClose);
    fireEvent.click(await screen.findByText('34:07'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(container.querySelector('dialog')!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stays open when its card is opened again before the close event of the last closing comes', async () => {
    vi.stubGlobal('fetch', () => answer(200, detail));
    // A browser fires `close` a moment after the dialog closed, not at once.
    const late: (() => void)[] = [];
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      if (!this.open) return;
      this.open = false;
      late.push(() => this.dispatchEvent(new Event('close')));
    };
    const { container } = render(page(<RoundCarousel rounds={[{ number: 1, cards: [card('m1', 1)], byeTeams: [] }]} />));
    const opener = container.querySelector<HTMLElement>('[data-match="m1"]')!;
    fireEvent.click(opener);
    const dialog = await screen.findByRole('dialog') as HTMLDialogElement;
    act(() => dialog.close());
    fireEvent.click(opener);
    act(() => late.splice(0).forEach((fire) => fire()));
    expect(container.ownerDocument.querySelector('dialog')).toBe(dialog);
    expect(dialog.open).toBe(true);
    act(() => dialog.close());
    act(() => late.splice(0).forEach((fire) => fire()));
    expect(container.ownerDocument.querySelector('dialog')).toBeNull();
  });

  it('gives the focus back to the match’s card, whichever way it is closed', async () => {
    vi.stubGlobal('fetch', () => answer(200, detail));
    const { container } = render(page(<RoundCarousel rounds={[{ number: 1, cards: [card('m1', 1), card('m2', 2)], byeTeams: [] }]} />));
    const opener = container.querySelector<HTMLElement>('[data-match="m2"]')!;
    const ways: ((dialog: HTMLElement) => void)[] = [
      () => fireEvent.click(screen.getByRole('button', { name: 'Zamknij' })), (dialog) => fireEvent.click(dialog), (dialog) => (dialog as HTMLDialogElement).close(),
    ];
    for (const close of ways) {
      opener.blur();
      fireEvent.click(opener);
      const dialog = await screen.findByRole('dialog');
      expect(opener).not.toHaveFocus();
      act(() => close(dialog));
      expect(opener).toHaveFocus();
      expect(screen.queryByRole('dialog')).toBeNull();
    }
  });
});
