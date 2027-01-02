// The phone's navigation "Arkusz" for every kind of visitor (the signed-in ones cannot be reached in
// a local browser): what the bar says, which places the sheet offers, the account in it, and the live
// match. How it looks and moves is flow 1's (scripts/smoke/shell.spec.ts).
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { useEffect } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import messages from '../../../../messages/pl.json';
import type { Ahead, ComingMatch, LiveMatch } from '../domain/live';
import type { FrameData } from '../frame-data';
import { AccountProvider } from './Account';
import { FrameProvider, useFrame, type TabRow } from './frame-context';
import { useBackCloses } from './layers';
import { LiveProvider } from './live';
import { PhoneBar } from './Phone';
import { PhoneSheet } from './PhoneSheet';

const nav = vi.hoisted(() => ({ path: '/pdl-s2/schedule', push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path, useRouter: () => ({ push: nav.push, replace: nav.replace, prefetch: nav.prefetch, refresh: vi.fn() }) }));
const auth = vi.hoisted(() => ({
  user: null as null | { uid: string; getIdToken: () => Promise<string>; displayName: string }, loading: false, discordLogin: true as boolean | null, admin: false,
  prepareSignIn: vi.fn(), signInWithDiscord: vi.fn(), signInGoogleDirect: vi.fn(), signOut: vi.fn(), connectSteam: vi.fn(),
}));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/lib/auth', () => ({ checkIfAdmin: async () => auth.admin }));

const DATA: FrameData = {
  tournamentId: 't1', base: '/pdl-s2', name: 'PDL S2', features: { pickem: false, fantasy: false, cards: false }, tables: 'swiss', prizes: false,
  logos: { organizer: null, inline: { src: 'https://x/inline.png' } }, sponsor: null, light: false, rail: { font: null, ink: null },
};
const EVERYTHING: FrameData = { ...DATA, features: { pickem: true, fantasy: true, cards: true } };
const USER = { uid: 'u1', getIdToken: async () => 'tok', displayName: 'Doge' };
const TEAM = { id: 'team-b', slug: 'bociarnia' };
const live = (id: string, a: string, b: string): LiveMatch => ({
  id, teams: [{ name: a, tag: null, logoUrl: null, score: 1 }, { name: b, tag: null, logoUrl: null, score: 0 }], game: 2, bestOf: 3, stream: null,
});

let answers: Record<string, unknown> = {};
const signedIn = (places: Record<string, unknown> = {}, unread = 0) => {
  auth.user = USER;
  answers = { '/api/v1/me/places': { team: null, caster: false, staff: false, steamId: null, ...places }, '/api/inbox': { items: [], unread, muted: {}, discord: { linked: false, problem: null, on: {} } } };
};
beforeEach(() => {
  nav.path = '/pdl-s2/schedule';
  [nav.push, nav.replace, nav.prefetch, auth.signInWithDiscord, auth.signInGoogleDirect, auth.prepareSignIn].forEach((f) => f.mockReset());
  Object.assign(auth, { user: null, loading: false, discordLogin: true, admin: false });
  answers = {};
  // Motion off: a sheet is gone the moment it is closed.
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduced') || query.includes('1023'), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const key = Object.keys(answers).find((k) => url.includes(k));
    return new Response(JSON.stringify(key ? answers[key] : {}), { status: key ? 200 : 404 });
  }));
  // jsdom has the element and no modal of it: the focus goes back to where it was, as in a browser.
  const before = new WeakMap<HTMLDialogElement, HTMLElement>();
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) { before.set(this, document.activeElement as HTMLElement); this.setAttribute('open', ''); },
    close(this: HTMLDialogElement) { this.removeAttribute('open'); before.get(this)?.focus(); },
  });
});
afterEach(() => { vi.unstubAllGlobals(); });

/** What the frame does around the bar: listens to Back, and holds the page's tabs. */
const Page = ({ rows }: { rows: TabRow[] | null }) => { const { setTabs } = useFrame(); useBackCloses(); useEffect(() => setTabs(rows), [rows, setTabs]); return null; };
const phone = ({ data = DATA, matches = [], rows = null, ahead }: { data?: FrameData; matches?: LiveMatch[]; rows?: TabRow[] | null; ahead?: Ahead } = {}) => (
  <NextIntlClientProvider locale="pl" messages={{ site: messages.site }}>
    <LiveProvider tournamentId="t1" state={{ matches, next: null }} ahead={ahead}>
      <FrameProvider data={data}><AccountProvider><Page rows={rows} /><PhoneBar /></AccountProvider></FrameProvider>
    </LiveProvider>
  </NextIntlClientProvider>
);
const bar = () => screen.getByRole('button', { name: /Otwórz nawigację/ });
const sheet = () => screen.getByRole('dialog', { name: 'Miejsca' });
const open = async () => { await act(async () => { fireEvent.click(bar()); }); return sheet(); };
const places = () => within(within(sheet()).getByRole('navigation')).getAllByRole('link').map((a) => a.textContent);

/** Where Tabela opens a bracket it is Drabinka. */
const EVERYONE = ['Start', 'Terminarz', 'Drabinka', 'Drużyny', 'Statystyki'];
const GAMES = ['Pick’em', 'Fantasy', 'Gra karciana'];

describe('the sheet of places', () => {
  it.each<[string, () => void, string[]]>([
    ['a guest', () => {}, [...EVERYONE, ...GAMES]],
    ['a signed-in visitor without a team', () => signedIn(), [...EVERYONE, ...GAMES]],
    ['a player', () => signedIn({ team: TEAM }), [...EVERYONE, ...GAMES, 'Moja drużyna']],
    ['a captain', () => signedIn({ team: { ...TEAM, captain: true } }), [...EVERYONE, ...GAMES, 'Moja drużyna']],
    ['a caster', () => signedIn({ caster: true }), [...EVERYONE, ...GAMES, 'Kącik castera']],
    ['an organizer', () => signedIn({ staff: true }), [...EVERYONE, ...GAMES]],
    ['a caster who plays, with everything on', () => signedIn({ team: TEAM, caster: true, staff: true }), [...EVERYONE, ...GAMES, 'Moja drużyna', 'Kącik castera']],
  ])('has every place of %s, in the rail’s order', async (_, visit, expected) => {
    visit();
    render(phone({ data: EVERYTHING }));
    await open();
    await waitFor(() => expect(places()).toEqual(expected));
    // One is where the visitor is.
    expect(within(sheet()).getAllByRole('link').filter((a) => a.getAttribute('aria-current')).map((a) => a.textContent)).toEqual(['Terminarz']);
  });

  it('has Start once, as a place, under the logo or the name where there is no logo', async () => {
    const { unmount } = render(phone());
    await open();
    expect(places()).toEqual(EVERYONE);
    const starts = () => within(sheet()).getAllByRole('link').filter((a) => a.getAttribute('href') === '/pdl-s2').map((a) => a.textContent);
    expect(starts()).toEqual(['Start']);
    expect(within(sheet()).getByRole('img', { name: 'PDL S2' })).toBeInTheDocument();
    unmount();
    render(phone({ data: { ...DATA, logos: { organizer: null, inline: null } } }));
    await open();
    expect(places()).toEqual(EVERYONE);
    expect(starts()).toEqual(['Start']);
    expect(within(sheet()).getByText('PDL S2')).toBeInTheDocument();
  });

  it('calls Tabela by its own word where it opens the tables', async () => {
    render(phone({ data: { ...DATA, tables: 'tables' } }));
    await open();
    expect(places()).toEqual(EVERYONE.map((x) => (x === 'Drabinka' ? 'Tabela' : x)));
  });

  it('closes on a tap beside it and on Escape', async () => {
    render(phone());
    await open();
    await act(async () => { fireEvent.click(within(sheet()).getByRole('button', { name: 'Zamknij' })); });
    expect(screen.queryByRole('dialog')).toBeNull();
    const again = await open();
    await act(async () => { fireEvent(again, new Event('cancel', { cancelable: true })); });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(bar()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes with a move, which takes the place of its entry in the history', async () => {
    render(phone());
    await open();
    await act(async () => { fireEvent.click(within(sheet()).getByRole('link', { name: 'Drużyny' })); });
    expect(nav.replace).toHaveBeenCalledWith('/pdl-s2/teams');
    expect(nav.push).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('the bar', () => {
  const rows: TabRow[] = [{ label: 'Terminarz', tabs: [
    { key: 'a', place: { kind: 'schedule' }, label: '12–14.11', title: '12–14 listopada' }, { key: 'b', place: { kind: 'schedule', step: 'round-2' }, label: 'Runda 2' },
  ] }];

  it('names the place and its current tab, in full where the tab is short', () => {
    const view = render(phone({ rows }));
    expect(bar()).toHaveAccessibleName('Terminarz, 12–14 listopada. Otwórz nawigację');
    nav.path = '/pdl-s2/schedule/round-2';
    view.rerender(phone({ rows }));
    expect(bar()).toHaveTextContent('TerminarzRunda 2');
  });

  it('names Tabela as its place does: Drabinka for a bracket, with the tab of the page', () => {
    const rows: TabRow[] = [{ label: 'Tabela', tabs: [{ key: 'swiss', place: { kind: 'swiss' }, label: 'Swiss' }, { key: 'lan', place: { kind: 'lan' }, label: 'LAN' }] }];
    nav.path = '/pdl-s2/lan';
    const { unmount } = render(phone({ rows }));
    expect(bar()).toHaveAccessibleName('Drabinka, LAN. Otwórz nawigację');
    unmount();
    render(phone({ rows, data: { ...DATA, tables: 'tables' } }));
    expect(bar()).toHaveAccessibleName('Tabela, LAN. Otwórz nawigację');
  });

  it.each([['rules', 'Regulamin'], ['rules/kary', 'Regulamin'], ['prizes', 'Nagrody'], ['privacy', 'Prywatność']])('names a page that is no place: %s', (path, name) => {
    nav.path = `/pdl-s2/${path}`;
    render(phone());
    expect(bar()).toHaveAccessibleName(`${name}. Otwórz nawigację`);
  });

  it('says “Miejsca” at an address that names nothing', () => {
    nav.path = '/pdl-s2/nie-ma';
    render(phone());
    expect(bar()).toHaveTextContent('Miejsca');
  });

  it('opens on a swipe up, not on one to the side', async () => {
    render(phone());
    const swipe = (x: number, y: number) => act(async () => {
      fireEvent.pointerDown(bar(), { clientX: 100, clientY: 800 });
      fireEvent.pointerUp(bar(), { clientX: 100 + x, clientY: 800 + y });
    });
    await swipe(90, -30);
    expect(screen.queryByRole('dialog')).toBeNull();
    await swipe(5, -40);
    expect(sheet()).toBeInTheDocument();
  });

  it('has a dot while there are new notifications', async () => {
    signedIn({}, 3);
    render(phone());
    await waitFor(() => expect(bar().querySelector('.site-dot')).toBeTruthy());
    await open();
    expect(within(sheet()).getByRole('button', { name: 'Konto: 3 nowe' })).toHaveTextContent('3');
  });
});

/** Escape, as the browser tells the uppermost modal dialog of it. */
const escape = () => act(async () => { fireEvent(screen.getAllByRole('dialog').at(-1)!, new Event('cancel', { cancelable: true })); });

describe('two sheets', () => {
  // The history is back at the page before the next test.
  afterEach(() => new Promise<void>((r) => { setTimeout(r, 80); }));

  /** The account over the places; the dialogs in the order they opened. */
  const both = async () => {
    bar().focus();
    await open();
    const button = within(sheet()).getByRole('button', { name: 'Zaloguj się' });
    button.focus();
    await act(async () => { fireEvent.click(button); });
    return { button, account: screen.getByRole('dialog', { name: 'Zaloguj się' }) };
  };

  it('close one by one on Escape, and the focus goes back to what opened each', async () => {
    render(phone());
    const { button, account } = await both();
    await act(async () => { fireEvent(account, new Event('cancel', { cancelable: true })); });
    expect(screen.getAllByRole('dialog')).toEqual([sheet()]);
    expect(button).toHaveFocus();
    await escape();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(bar()).toHaveFocus();
  });

  it('are drawn beside each other, and closed together they give the focus back to the bar', async () => {
    render(phone());
    const { account } = await both();
    expect(sheet().contains(account)).toBe(false);
    await act(async () => { fireEvent.click(within(account).getByRole('button', { name: /Google/ })); });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(bar()).toHaveFocus();
  });

  it('close one by one also when one is drawn in the other', async () => {
    const [lower, upper] = [vi.fn(), vi.fn()];
    render(
      <NextIntlClientProvider locale="pl" messages={{ site: messages.site }}>
        <FrameProvider data={DATA}><PhoneSheet label="Dolny" onClose={lower} head={<PhoneSheet label="Górny" onClose={upper}>treść</PhoneSheet>}>treść</PhoneSheet></FrameProvider>
      </NextIntlClientProvider>,
    );
    const top = screen.getByRole('dialog', { name: 'Górny' });
    fireEvent(top, new Event('cancel', { cancelable: true }));
    expect([lower.mock.calls.length, upper.mock.calls.length]).toEqual([0, 1]);
    fireEvent(screen.getByRole('dialog', { name: 'Dolny' }), new Event('cancel', { cancelable: true }));
    expect([lower.mock.calls.length, upper.mock.calls.length]).toEqual([1, 1]);
  });
});

describe('the account in the sheet', () => {
  it('offers a guest both ways to sign in, and Google alone when Discord is off', async () => {
    const view = render(phone());
    await open();
    await act(async () => { fireEvent.click(within(sheet()).getByRole('button', { name: 'Zaloguj się' })); });
    const dialog = screen.getByRole('dialog', { name: 'Zaloguj się' });
    expect(within(dialog).getByRole('button', { name: /Discord/ })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /Google/ })).toBeInTheDocument();
    auth.discordLogin = false;
    view.rerender(phone({ matches: [] }));
    expect(within(dialog).queryByRole('button', { name: /Discord/ })).toBeNull();
  });

  it('gets Google’s window ready for a guest as the sheet of places opens, and not before', async () => {
    render(phone());
    expect(auth.prepareSignIn).not.toHaveBeenCalled();
    await open();
    expect(auth.prepareSignIn).toHaveBeenCalled();
  });

  it('gets nothing ready for a visitor who is signed in, or not known yet', async () => {
    signedIn();
    const known = render(phone());
    await open();
    known.unmount();
    Object.assign(auth, { user: null, loading: true });
    render(phone());
    await open();
    expect(auth.prepareSignIn).not.toHaveBeenCalled();
  });

  it.each<[string, Record<string, unknown>, string[], string[]]>([
    ['a captain', { team: { ...TEAM, captain: true } }, [], ['Panel organizatora', 'Kącik castera']],
    ['a player', { team: TEAM }, [], ['Panel organizatora', 'Kącik castera']],
    ['a caster', { caster: true }, ['Kącik castera'], ['Panel organizatora']],
    ['an organizer', { staff: true }, ['Panel organizatora', 'Kącik castera'], []],
  ])('gives %s the rows of the rail’s menu', async (_, who, has, hasNot) => {
    signedIn(who);
    render(phone());
    await open();
    await act(async () => { fireEvent.click(within(sheet()).getByRole('button', { name: 'Konto' })); });
    const dialog = screen.getByRole('dialog', { name: 'Konto' });
    for (const name of has) expect(await within(dialog).findByText(name)).toBeInTheDocument();
    for (const name of hasNot) expect(within(dialog).queryByText(name)).toBeNull();
    expect(within(dialog).getByText('Wyloguj')).toBeInTheDocument();
  });

  it('keeps its room empty until the visitor is known', async () => {
    auth.loading = true;
    render(phone());
    await open();
    expect(within(sheet()).queryByRole('button', { name: /Zaloguj|konto/ })).toBeNull();
    expect(sheet().querySelector('.site-sheet-account')).toBeTruthy();
  });
});

describe('the live match in the bar', () => {
  const one = live('a-vs-b', 'Alfa', 'Beta');

  it('is not there when nothing is played', () => {
    render(phone());
    expect(document.querySelector('.site-live')).toBeNull();
  });

  it('is one link with the score to the match window, whose page is asked for as a finger lands on it', () => {
    render(phone({ matches: [one] }));
    const link = screen.getByRole('link', { name: 'Na żywo: Alfa 1:0 Beta' });
    expect(link).toHaveAttribute('href', '/pdl-s2/matches/a-vs-b');
    expect(link).not.toHaveAttribute('data-late');
    fireEvent.touchStart(link);
    expect(nav.prefetch).toHaveBeenCalledWith('/pdl-s2/matches/a-vs-b');
  });

  it('that starts while the visitor looks on fades in', () => {
    const view = render(phone());
    view.rerender(phone({ matches: [one] }));
    expect(screen.getByRole('link', { name: /Alfa/ })).toHaveAttribute('data-late');
  });

  it('says how many there are when several are played, and lists them', async () => {
    render(phone({ matches: [one, live('c-vs-d', 'Gamma', 'Delta')] }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /2 na żywo/ })); });
    const list = screen.getByRole('dialog', { name: 'Mecze na żywo' });
    expect(within(list).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/pdl-s2/matches/a-vs-b', '/pdl-s2/matches/c-vs-d']);
    await act(async () => { fireEvent.click(within(list).getByRole('link', { name: /Gamma/ })); });
    expect(nav.replace).toHaveBeenCalledWith('/pdl-s2/matches/c-vs-d', { scroll: false });
  });
});

describe('what is next, in the bar while nothing is live', () => {
  const HOUR = 3_600_000;
  const coming = (id: string, inHours: number, teams: [string, string | null]): ComingMatch => ({
    id, at: Date.now() + inHours * HOUR, when: 'śr 20:00', whenLong: 'środa 23 grudnia, 20:00',
    teams: teams.map((name) => name && { id: `team-${name.toLowerCase()}`, name, logoUrl: null }) as ComingMatch['teams'],
  });
  const ahead: Ahead = { closes: null, matches: [coming('a-vs-c', 2, ['A', 'C']), coming('d-vs-b', 30, ['D', 'B'])] };
  const beside = () => document.querySelector('.site-bar > :last-child')!;

  it('is not in the server’s page, which keeps its room', () => {
    const html = renderToString(phone({ ahead }));
    expect(html).toContain('<span aria-hidden="true" class="site-live site-soon" data-for="next"></span>');
    expect(html).not.toContain('20:00');
    expect(renderToString(phone({ ahead: { closes: Date.now() + HOUR, matches: [] } }))).toContain('data-for="signups"></span>');
    expect(renderToString(phone())).not.toContain('site-live');
  });

  it('is the next match, a link to its window that says who plays and when', () => {
    render(phone({ ahead }));
    const link = screen.getByRole('link', { name: 'Następny mecz, A – C, środa 23 grudnia, 20:00' });
    expect(link).toHaveAttribute('href', '/pdl-s2/matches/a-vs-c');
    expect(link).toHaveTextContent('śr 20:00');
  });

  it.each(['a player', 'a captain'])('is the own team’s next match for %s', async (who) => {
    signedIn({ team: { ...TEAM, captain: who === 'a captain' } });
    render(phone({ ahead }));
    expect(await screen.findByRole('link', { name: /^Twój następny mecz, D – B/ })).toHaveAttribute('href', '/pdl-s2/matches/d-vs-b');
  });

  it('gives way to a live match', () => {
    const view = render(phone({ ahead }));
    view.rerender(phone({ ahead, matches: [live('a-vs-c', 'A', 'C')] }));
    expect(beside()).toHaveAccessibleName('Na żywo: A 1:0 C');
  });

  it('goes once nobody has started the match for three hours, while the page is open', () => {
    vi.useFakeTimers();
    try {
      render(phone({ ahead: { closes: null, matches: [coming('a-vs-c', 0, ['A', null])] } }));
      expect(beside()).toHaveAccessibleName(/Następny mecz, A, środa/);
      act(() => { vi.advanceTimersByTime(3 * HOUR + 60_000); });
      expect(document.querySelector('.site-live')).toBeNull();
    } finally { vi.useRealTimers(); }
  });

  it('is how long the sign-ups last, a link to them', () => {
    render(phone({ ahead: { closes: Date.now() + 50 * HOUR, matches: [] } }));
    expect(beside()).toHaveTextContent('Zapisy· 2 dni');
    expect(beside()).toHaveAttribute('href', '/pdl-s2/register');
  });

  it('is nothing on Start, which says it itself', () => {
    nav.path = '/pdl-s2';
    render(phone({ ahead, matches: [live('a-vs-c', 'A', 'C')] }));
    expect(document.querySelector('.site-live')).toBeNull();
  });
});
