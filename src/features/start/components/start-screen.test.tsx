// Start as a visitor sees it (NAVIGATION.md section 15): the words and the links row, the moment before and
// after the browser's clock, what a member gets besides, one or two prizes, and the champion.
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FrameProvider, LiveProvider, type FrameData } from '@/features/site/frame';
import { day, played } from '@/features/schedule/testing';
import { presentationSchema } from '@/platform/db/schema/json';
import messages from '../../../../messages/pl.json';
import { memberTeam } from '../domain/member';
import type { StartPage } from '../domain/page';
import { aShell, aStart, inGroup, playoffs, world, type World } from '../domain/testing';
import { StartScreen } from './StartScreen';

vi.mock('next/navigation', () => ({ usePathname: () => '/liga', useRouter: () => ({ push: vi.fn(), prefetch: vi.fn(), replace: vi.fn() }) }));
const auth = vi.hoisted(() => ({ user: null as null | { uid: string; getIdToken: () => Promise<string> } }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ ...auth, loading: false }) }));
vi.mock('@/lib/auth', () => ({ checkIfAdmin: async () => false }));

const DATA: FrameData = {
  tournamentId: 't', base: '/liga', name: 'Liga', features: { pickem: false, fantasy: false, cards: false }, tables: 'tables', prizes: false,
  logos: { organizer: null, inline: null }, sponsor: null, light: false, rail: { font: null, ink: null },
};
const GROUPS = [
  inGroup('m1', 'a', 'b', { ...played(2, 0), scheduledAt: day(-7) }), inGroup('m2', 'c', 'd', { ...played(1, 1), scheduledAt: day(-7, 2) }),
  inGroup('m3', 'a', 'c', { round: 2, scheduledAt: day(0) }), inGroup('m4', 'b', 'd', { round: 2, scheduledAt: day(1) }),
];
const FINISHED: World = { status: 'completed', places: { a: [1, 1], b: [2, 2], c: [3, 4], d: [3, 4] }, matches: [
  ...GROUPS.map((m) => ({ ...m, ...played(2, 0) })),
  ...playoffs({ s1: { teamAId: 'a', teamBId: 'c', ...played(2, 0) }, s2: { teamAId: 'b', teamBId: 'd', ...played(2, 1) }, f: { teamAId: 'a', teamBId: 'b', ...played(3, 1) }, t: { teamAId: 'c', teamBId: 'd', ...played(1, 0) } }),
] };

let answers: Record<string, unknown> = {};
beforeEach(() => {
  answers = {};
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.parse(day(-5)));
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const key = Object.keys(answers).find((k) => url.includes(k));
    return new Response(JSON.stringify(key ? answers[key] : {}), { status: key ? 200 : 404 });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); auth.user = null; });

const screenOf = (page: StartPage) => (
  <NextIntlClientProvider locale="pl" timeZone="Europe/Warsaw" messages={{ start: messages.start, site: messages.site }}>
    <FrameProvider data={DATA}><LiveProvider tournamentId="t" state={{ matches: [], next: null }}><StartScreen page={page} name="Liga" /></LiveProvider></FrameProvider>
  </NextIntlClientProvider>
);
const show = (page: StartPage) => render(screenOf(page));
const text = () => document.body.textContent ?? '';

describe('the words of the first screen', () => {
  const presentation = presentationSchema.parse({
    hero: { title: 'Turniej z limitem', trailerUrl: 'https://youtu.be/x' }, sponsor: { enabled: false, slides: [] }, prizesPage: {},
    links: { discord: 'https://discord.gg/x', twitch: 'https://twitch.tv/x' },
  });
  const page = aStart({ matches: GROUPS, shell: { presentation, description: 'Zapraszamy.' } });
  const row = () => [...document.querySelectorAll('.start-links a')].map((a) => [a.textContent || a.getAttribute('aria-label'), a.getAttribute('href')]);
  it('are the title, the description and the links that have an address', () => {
    show(page);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Liga');
    expect(screen.getByRole('heading', { name: 'Turniej z limitem' })).toBeInTheDocument();
    expect(text()).toContain('Zapraszamy.');
    expect(row()).toEqual([['Dołącz do Discorda', 'https://discord.gg/x'], ['Twitch', 'https://twitch.tv/x'], ['Zwiastun', 'https://youtu.be/x'], ['Regulamin', '/liga/rules']]);
  });
  it('offer Nagrody only when they have a page of their own', () => {
    show({ ...page, prizesPage: true });
    expect(row().at(-1)).toEqual(['Nagrody', '/liga/prizes']);
  });
});

describe('the moment', () => {
  const open = aStart({ status: 'registration', registration: { opensAt: day(-20), closesAt: day(-2), maxTeams: 8 } });
  it("has no time in the server's HTML, and the time left once the browser's clock is known", () => {
    const html = renderToString(screenOf(open));
    expect(html).toMatch(/role="timer"[^>]*>(\u00a0|&nbsp;)</);
    vi.setSystemTime(Date.parse(day(-4)));
    expect(renderToString(screenOf(open))).toBe(html);
    show(open);
    expect(screen.getByRole('timer')).toHaveTextContent('2 dni');
    expect(screen.getByRole('link', { name: 'Zapisz drużynę' })).toHaveAttribute('href', '/liga/register');
  });
  it('leads to the match it speaks of', () => {
    vi.setSystemTime(Date.parse(day(-1)));
    show(aStart({ matches: GROUPS }));
    const moment = document.querySelector<HTMLElement>('.moment')!;
    expect(moment).toHaveTextContent('Następny mecz');
    expect(within(moment).getByRole('link', { name: 'Szczegóły meczu' })).toHaveAttribute('href', '/liga/matches/m3');
  });
  it('leaves its room, empty, when the clock takes away the match the server drew', () => {
    const page = aStart({ matches: GROUPS });
    expect(renderToString(screenOf(page))).not.toMatch(/data-gone/);
    vi.setSystemTime(Date.parse(day(30)));
    show(page);
    const moment = document.querySelector<HTMLElement>('.moment')!;
    expect(moment).toHaveAttribute('data-gone');
    expect(moment).toHaveTextContent('Następny mecz');
  });
  it('tells a screen reader what is on, and never the clock', () => {
    show(open);
    const said = () => document.querySelector('.moment [aria-live]')!;
    expect(said()).toHaveTextContent(/^Zapisy trwają$/);
    expect(said()).not.toContainElement(screen.getByRole('timer'));
    cleanup();
    vi.setSystemTime(Date.parse(day(-1)));
    show(aStart({ matches: GROUPS }));
    expect(said()).toHaveTextContent(/Następny mecz.*Team A/);
    expect(said().textContent).not.toMatch(/\bza \d|minut|godzin/);
    expect(document.querySelector('.moment')).toHaveTextContent(/za \d+ (godz|dni)/);
  });
  it('is the champion after the final, with the final and the places behind it', () => {
    show(aStart(FINISHED));
    expect(document.querySelector('.moment')).toBeNull();
    expect(text()).toContain('Mistrz turnieju');
    expect(document.querySelector('.first-champ-name')).toHaveTextContent('Team A');
    expect(document.querySelector('.first-final')).toHaveTextContent('Finał 3:1');
    expect(document.querySelector('.start-placings')).toHaveTextContent('Team B');
  });
});

describe('a member', () => {
  const at: World = { matches: GROUPS };
  it('sees their own team, asked for after the page is shown, their match and their rows of the table', async () => {
    vi.setSystemTime(Date.parse(day(-1)));
    const { shell, season, view } = world(at);
    answers = {
      '/api/v1/me/places': { team: { id: 'd', slug: 'team-d', rival: 'team-b', captain: false }, caster: false, staff: false, steamId: null },
      '/api/v1/start/team': memberTeam(season, view, shell.theme, { id: 'd', stage: true }),
    };
    auth.user = { uid: 'u', getIdToken: async () => 't' };
    show(aStart(at));
    expect(document.querySelector('.mine')).toBeNull();
    await waitFor(() => expect(document.querySelectorAll('.mine-one')).toHaveLength(5));
    expect(document.querySelector('.mine-side')).toHaveTextContent('Team D');
    expect([...document.querySelectorAll('.mine-form i')].map((i) => [i.getAttribute('data-r'), i.textContent])).toEqual([['drawn', 'R']]);
    expect(document.querySelector('.moment')).toHaveTextContent(/Team B/i);
    expect(document.querySelector('.start-short [data-mine]')).toHaveTextContent('Team D');
  });
  it('who is the captain is reminded of the times their rivals proposed', async () => {
    const { shell, season, view } = world(at);
    answers = {
      '/api/v1/me/places': { team: { id: 'd', slug: 'team-d', rival: null, captain: true, asked: ['b', 'c'] }, caster: false, staff: false, steamId: null },
      '/api/v1/start/team': memberTeam(season, view, shell.theme, { id: 'd', stage: true }),
    };
    auth.user = { uid: 'u', getIdToken: async () => 't' };
    show(aStart(at));
    await waitFor(() => expect([...document.querySelectorAll('.mine-todos li')].map((x) => x.textContent)).toEqual(['Potwierdź termin meczu z Team B', 'Potwierdź termin meczu z Team C']));
  });
  it('of nothing: a guest is asked for nothing', () => {
    show(aStart(at));
    expect(vi.mocked(fetch).mock.calls.filter(([url]) => String(url).includes('/start/team') || String(url).includes('/me/'))).toEqual([]);
  });
});

it('one or two prizes are a band of the page', () => {
  show({ ...aStart({ matches: GROUPS }), prizes: [{ id: 'p', title: '1', cash: true, items: [{ name: '1000 zł', quantity: 1, image: null }], team: null }] });
  expect(text()).toContain('1000 zł');
  expect(document.querySelector('a[href="/liga/prizes"]')).toBeNull();
});

it('Pick’em, Fantasy and the cards are there only where the organizer switched them on', () => {
  expect(aShell().features.pickem.enabled).toBe(false);
  show(aStart({ matches: GROUPS }));
  for (const place of ['pickem', 'fantasy', 'cards']) expect(document.querySelector(`main a[href="/liga/${place}"], a[href="/liga/${place}"]`)).toBeNull();
});
