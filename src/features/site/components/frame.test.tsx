// The frame's rail, account and keys on a page of the frame (NAVIGATION.md sections 2, 3 and 5):
// which words a visitor sees and where each opens today, the current place and its accent bar, the
// places only some visitors get (asked for after the page shows), sign-in, and the keys.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import messages from '../../../../messages/pl.json';
import type { FrameData } from '../frame-data';
import { AccountProvider } from './Account';
import { frameLinkOf } from './Frame';
import { FrameProvider, staysInTeams, useFrame, type Beside } from './frame-context';
import { currentTab } from './FolderTabs';
import { FrameKeys } from './Keys';
import { moveScope, startMove } from './motion';
import SearchDialog from './SearchDialog';
import { Rail } from './Rail';

const nav = vi.hoisted(() => ({ path: '/pdl-s2/teams', push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path, useRouter: () => ({ push: nav.push, prefetch: vi.fn(), replace: nav.replace }) }));
const auth = vi.hoisted(() => ({ user: null as null | { uid: string; getIdToken: () => Promise<string>; displayName: string }, loading: false, discordLogin: true as boolean | null }));
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ ...auth, signInWithDiscord: vi.fn(), signInGoogleDirect: vi.fn(), signOut: vi.fn(), connectSteam: vi.fn() }),
}));
vi.mock('@/lib/auth', () => ({ checkIfAdmin: async () => false }));

const DATA: FrameData = {
  tournamentId: 't1', base: '/pdl-s2', name: 'PDL S2', features: { pickem: false, fantasy: false, cards: false }, tables: 'swiss', prizes: false,
  logos: { organizer: null, inline: { src: 'https://x/inline.png' } }, sponsor: null, light: false, rail: { font: null, ink: null },
};

let answers: Record<string, unknown> = {};
beforeEach(() => {
  nav.path = '/pdl-s2/teams';
  nav.push.mockReset();
  nav.replace.mockReset();
  answers = {};
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  // jsdom has none.
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const key = Object.keys(answers).find((k) => url.includes(k));
    return new Response(JSON.stringify(key ? answers[key] : {}), { status: key ? 200 : 404 });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); auth.user = null; auth.discordLogin = true; });

function frame(data: FrameData = DATA, extra?: React.ReactNode) {
  return render(
    <NextIntlClientProvider locale="pl" messages={{ site: messages.site }}>
      <FrameProvider data={data}><AccountProvider><Rail />{extra}</AccountProvider></FrameProvider>
    </NextIntlClientProvider>,
  );
}
const rail = () => screen.getByRole('navigation', { name: 'Sekcje' });
const words = () => within(rail()).getAllByRole('link').map((a) => [a.getAttribute('aria-label'), a.getAttribute('href')]);

describe('the rail', () => {
  it("shows a guest the places everyone sees, each opening today's page for it", () => {
    frame();
    expect(words()).toEqual([
      ['Start: PDL S2', '/pdl-s2'], ['Terminarz', '/pdl-s2/schedule'], ['Drabinka', '/pdl-s2/swiss'], ['Drużyny', '/pdl-s2/teams'], ['Statystyki', '/pdl-s2?view=stats'],
    ]);
  });

  it("adds Pick'em, Fantasy and Gra karciana after Statystyki only when the organizer switched them on", () => {
    frame({ ...DATA, features: { pickem: true, fantasy: true, cards: true }, tables: 'bracket' });
    expect(words().slice(2)).toEqual([
      ['Drabinka', '/pdl-s2/bracket'], ['Drużyny', '/pdl-s2/teams'], ['Statystyki', '/pdl-s2?view=stats'],
      ['Pick’em', '/pdl-s2/pickem'], ['Fantasy', '/pdl-s2/fantasy'], ['Gra karciana', '/pdl-s2/cards'],
    ]);
  });

  it('marks the current place with the accent bar beside it, and Start when on Start', () => {
    frame();
    expect(within(rail()).getByRole('link', { name: 'Drużyny' }).getAttribute('aria-current')).toBe('page');
    // site.css puts it beside the row of that number, whatever the rows' height.
    const bar = () => { const el = rail().querySelector<HTMLElement>('.site-edge')!; return [el.dataset.at, el.style.getPropertyValue('--at')]; };
    expect(bar()).toEqual(['place', '2']);
    expect(rail().style.getPropertyValue('--places')).toBe('4');
    cleanup();
    nav.path = '/pdl-s2';
    frame();
    expect(bar()).toEqual(['start', '0']);
    cleanup();
    nav.path = '/pdl-s2/rules';
    frame();
    expect(bar()).toEqual(['none', '0']);
  });

  it('gives Moja drużyna to a member of a team and Kącik castera to a caster, after the page shows, and Drużyny opens the own team', async () => {
    auth.user = { uid: 'u1', getIdToken: async () => 'tok', displayName: 'Doge' };
    answers = { '/api/v1/me/places': { team: { id: 'team-b', name: 'B', slug: 'bociarnia' }, caster: true, staff: false, steamId: null }, '/api/inbox': { items: [], unread: 0, muted: {}, discord: { linked: false, problem: null, on: {} } } };
    frame();
    expect(words().map(([w]) => w)).not.toContain('Moja drużyna');
    await waitFor(() => expect(words().map(([w]) => w)).toContain('Kącik castera'));
    expect(words().slice(3)).toEqual([
      ['Drużyny', '/pdl-s2/teams/bociarnia'], ['Statystyki', '/pdl-s2?view=stats'], ['Moja drużyna', '/pdl-s2/my-team'], ['Kącik castera', '/pdl-s2/caster'],
    ]);
  });

  it('offers a guest Discord and Google, and only Google when Discord sign-in is off', async () => {
    frame();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' })); });
    expect(screen.getByRole('button', { name: /Discord/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Google/ })).toBeTruthy();
  });

  it('hides Discord sign-in when the site turned it off', async () => {
    auth.discordLogin = false;
    frame();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' })); });
    expect(screen.queryByRole('button', { name: /Discord/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Google/ })).toBeTruthy();
  });
});

describe('the keys', () => {
  const press = (key: string, target: EventTarget = window, init: KeyboardEventInit = {}) => act(() => { target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init })); });

  it('go to Start with 0 (the logo), to the places with 1 to n, and up with Escape', async () => {
    frame(DATA, <FrameKeys />);
    await press('0');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2');
    await press('1');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2/schedule');
    await press('4');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2?view=stats');
    await press('Escape');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2');
  });

  it('are ignored while typing in a field or with a modifier', async () => {
    frame(DATA, <><FrameKeys /><input aria-label="pole" /></>);
    await press('1', screen.getByRole('textbox', { name: 'pole' }));
    await press('1', window, { altKey: true });
    expect(nav.push).not.toHaveBeenCalled();
  });

  it('belong to what is open: Escape closes a list without leaving, digits stay while a dialog is open', async () => {
    frame(DATA, <><FrameKeys /><button aria-haspopup="true" aria-expanded="true">Runda 1</button></>);
    await press('Escape');
    await press('1');
    expect(nav.push).not.toHaveBeenCalled();
  });

  it('stay on beside an expanded accordion, which is not a popup', async () => {
    frame(DATA, <><FrameKeys /><button aria-expanded="true">Regulamin</button></>);
    await press('1');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2/schedule');
  });

  it('work again after search was opened and closed', async () => {
    answers = { '/api/v1/search': { items: [] } };
    frame(DATA, <><FrameKeys /><SearchDialog /></>);
    await press('/');
    // jsdom shows no modal dialog, so the field is found in the closed one.
    const field = document.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    expect(field.getAttribute('aria-expanded')).toBe('true');
    await act(() => { fireEvent.keyDown(field, { key: 'Escape' }); });
    expect(field.getAttribute('aria-expanded')).toBe('false');
    await press('1');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2/schedule');
    await press('/');
    expect(field.getAttribute('aria-expanded')).toBe('true');
  });

  it('that are one character can be switched off in their list, which is remembered; the others stay', async () => {
    window.localStorage.clear();
    const { unmount } = frame(DATA, <FrameKeys />);
    await press('?');
    await act(() => { fireEvent.click(document.querySelector('.site-keys-switch input')!); });
    await press('3');
    await press('/');
    expect(nav.push).not.toHaveBeenCalled();
    await press('Escape');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2');
    unmount();
    nav.push.mockReset();
    frame(DATA, <FrameKeys />);
    await press('1');
    expect(nav.push).not.toHaveBeenCalled();
    window.localStorage.clear();
  });

  it('keep the digits while a dialog is open', async () => {
    frame(DATA, <><FrameKeys /><dialog open>mecz</dialog></>);
    await press('2');
    expect(nav.push).not.toHaveBeenCalled();
  });

  it('let the arrows scroll when no tab is beside, and leave a key the page used', async () => {
    frame(DATA, <FrameKeys />);
    const right = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    await act(() => { window.dispatchEvent(right); });
    expect(right.defaultPrevented).toBe(false);
    const used = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    used.preventDefault();
    await act(() => { window.dispatchEvent(used); });
    expect(nav.push).not.toHaveBeenCalled();
  });

  it('take ← and → to the neighbours a page names, before any tabs', async () => {
    nav.path = '/pdl-s2/teams/b';
    const Neighbours = ({ value }: { value: Beside }) => { const { setBeside } = useFrame(); useEffect(() => setBeside(value), [value, setBeside]); return null; };
    const teams: Beside = { prev: null, next: { kind: 'team', id: 'c' }, labels: { prev: 'Poprzednia drużyna', next: 'Następna drużyna' } };
    const { unmount } = frame(DATA, <><FrameKeys /><Neighbours value={teams} /></>);
    await press('ArrowLeft');
    expect(nav.push).not.toHaveBeenCalled();
    await press('ArrowRight');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2/teams/c', { scroll: false });
    unmount();
    const players: Beside = { prev: { kind: 'player', team: 'b', id: 'x' }, next: null, labels: { prev: '', next: '' }, replace: true };
    nav.path = '/pdl-s2/teams/b/players/y';
    frame(DATA, <><FrameKeys /><Neighbours value={players} /></>);
    await press('ArrowLeft');
    expect(nav.replace).toHaveBeenLastCalledWith('/pdl-s2/teams/b/players/x', { scroll: false });
    await press('Escape');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2/teams/b', { scroll: false });
  });

  it('make 1 Start when the organizer has no inline logo', async () => {
    frame({ ...DATA, logos: { organizer: null, inline: null } }, <FrameKeys />);
    await press('1');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2');
    await press('2');
    expect(nav.push).toHaveBeenLastCalledWith('/pdl-s2/schedule');
  });
});

describe('search', () => {
  const ITEMS = [
    { group: 'sections', title: 'Regulamin', sub: '', place: { kind: 'rules' } }, { group: 'sections', title: 'Drużyny', sub: '', place: { kind: 'teams' } },
    { group: 'teams', title: 'Bociarnia', sub: '', place: { kind: 'team', id: 'bociarnia' } },
  ];
  const Opener = () => { const { setSearchOpen, keysOpen } = useFrame(); return <><button onClick={() => setSearchOpen(true)}>szukaj</button>{keysOpen && <i>skróty otwarte</i>}</>; };
  const show = () => act(async () => { fireEvent.click(screen.getByText('szukaj')); });
  const field = () => document.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  const type = (value: string) => act(async () => { fireEvent.change(field(), { target: { value } }); });
  const titles = () => [...document.querySelectorAll('[role="option"] .site-search-title')].map((x) => x.textContent);
  const status = () => document.querySelector('.site-search [role="status"]')!.textContent;
  const open = async (id: string) => { frame({ ...DATA, tournamentId: id }, <><Opener /><SearchDialog /></>); await show(); };

  it('has the places at once, without the current one, and the other pages once the index is here', async () => {
    let answer: (r: Response) => void = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => { answer = r; })));
    await open('s1');
    expect(titles()).toEqual(['Terminarz', 'Drabinka', 'Statystyki']);
    expect(document.querySelector('.site-search-wait')).toBeTruthy();
    expect(status()).toBe('Wczytywanie wyszukiwania');
    await act(async () => { answer(new Response(JSON.stringify({ items: ITEMS }))); });
    await waitFor(() => expect(titles()).toEqual(['Terminarz', 'Drabinka', 'Statystyki', 'Regulamin']));
    expect(document.querySelector('.site-search-wait')).toBeNull();
  });

  it('tries again after a failure: with its button, and when it is opened again', async () => {
    await open('s2');
    await waitFor(() => expect(status()).toBe('Nie udało się wczytać wyszukiwania.'));
    await act(async () => { fireEvent.click(screen.getByText('Spróbuj ponownie')); });
    await waitFor(() => expect(status()).toBe('Nie udało się wczytać wyszukiwania.'));
    answers = { '/api/v1/search': { items: ITEMS } };
    await act(async () => { fireEvent.keyDown(field(), { key: 'Escape' }); });
    await show();
    await waitFor(() => expect(titles()).toContain('Regulamin'));
    expect(screen.queryByText('Spróbuj ponownie')).toBeNull();
  });

  it('says how much it found, in named groups, and offers the closest names for a typo', async () => {
    answers = { '/api/v1/search': { items: ITEMS } };
    await open('s3');
    await type('boc');
    await waitFor(() => expect(status()).toBe('1 wynik'));
    expect(document.querySelector('[role="group"]')).toHaveAccessibleName('Drużyny');
    await type('bocairnia');
    expect(titles()).toEqual(['Bociarnia']);
    expect(document.querySelector('[role="group"]')).toHaveAccessibleName('Może chodziło o');
    expect(status()).toBe('Nic takiego tu nie ma. Może chodziło o: Bociarnia');
    await type('qwertyuiop');
    expect([titles(), status()]).toEqual([[], 'Nic takiego tu nie ma']);
  });

  it('opens the list of keys from its foot, and with ? in the empty field only', async () => {
    answers = { '/api/v1/search': { items: ITEMS } };
    await open('s4');
    await type('a');
    await act(async () => { fireEvent.keyDown(field(), { key: '?' }); });
    expect(screen.queryByText('skróty otwarte')).toBeNull();
    await type('');
    await act(async () => { fireEvent.keyDown(field(), { key: '?' }); });
    expect(screen.getByText('skróty otwarte')).toBeTruthy();
    expect(field().getAttribute('aria-expanded')).toBe('false');
  });
});

describe('moves', () => {
  const click = (href: string, init: MouseEventInit = {}) => {
    const a = document.createElement('a');
    a.href = href;
    document.body.append(a);
    const event = new MouseEvent('click', { button: 0, bubbles: true, cancelable: true, ...init });
    Object.defineProperty(event, 'target', { value: a });
    a.remove();
    return event;
  };

  it('takes a plain click on a link to a page of the frame, and leaves every other link to Next', () => {
    expect(frameLinkOf(click('/pdl-s2/schedule'), '/pdl-s2')).toBe('/pdl-s2/schedule');
    expect(frameLinkOf(click('/pdl-s2/teams?team=x'), '/pdl-s2')).toBe('/pdl-s2/teams?team=x');
    expect(frameLinkOf(click('/pdl-s2?view=stats'), '/pdl-s2')).toBeNull();
    expect(frameLinkOf(click('/pdl-s2/teams/x'), '/pdl-s2')).toBe('/pdl-s2/teams/x');
    expect(frameLinkOf(click('/pdl-s2/stats'), '/pdl-s2')).toBeNull();
    expect(frameLinkOf(click('/wiosenna/teams'), '/pdl-s2')).toBeNull();
    expect(frameLinkOf(click('https://example.com/pdl-s2/teams'), '/pdl-s2')).toBeNull();
    expect(frameLinkOf(click('/pdl-s2/schedule', { ctrlKey: true }), '/pdl-s2')).toBeNull();
    expect(frameLinkOf(click('/pdl-s2/schedule', { button: 1 }), '/pdl-s2')).toBeNull();
  });

  it('leaves the page its own links: a place in the page that is shown, and a rule’s number', () => {
    const click = (href: string, own = false) => {
      const a = document.createElement('a');
      a.href = href;
      if (own) a.dataset.siteOwn = '';
      const event = new MouseEvent('click', { button: 0, bubbles: true, cancelable: true });
      Object.defineProperty(event, 'target', { value: a });
      return frameLinkOf(event, '/pdl-s2');
    };
    expect(click('#rule-2.4')).toBeNull();
    expect(click('/pdl-s2/rules?rule=2.4', true)).toBeNull();
    expect(click('/pdl-s2/rules/kary')).toBe('/pdl-s2/rules/kary');
    expect(click('/pdl-s2/privacy#prawa')).toBe('/pdl-s2/privacy#prawa');
  });

  it('takes a click in the rail, the bars or the tabs on a link to an old page too, for its line', () => {
    const rail = document.createElement('div');
    rail.className = 'site-rail';
    document.body.append(rail);
    const a = document.createElement('a');
    a.href = '/pdl-s2?view=stats';
    rail.append(a);
    const event = new MouseEvent('click', { button: 0, bubbles: true, cancelable: true });
    Object.defineProperty(event, 'target', { value: a });
    expect(frameLinkOf(event, '/pdl-s2')).toBe('/pdl-s2?view=stats');
    rail.remove();
  });

  it('shows no 2 px line after a move that keeps the path', async () => {
    let frameApi: ReturnType<typeof useFrame> | null = null;
    const Probe = () => { frameApi = useFrame(); return frameApi.slow ? <span>linia</span> : null; };
    frame(DATA, <Probe />);
    await act(async () => { frameApi!.go('/pdl-s2/teams?x=1'); });
    expect(nav.push).toHaveBeenCalledWith('/pdl-s2/teams?x=1', { scroll: false });
    await act(() => new Promise((r) => setTimeout(r, 300)));
    expect(screen.queryByText('linia')).toBeNull();
  });

  it('holds the hovered rail row as it is until the move is over', async () => {
    const row = document.createElement('a');
    const real = document.querySelector.bind(document);
    const spy = vi.spyOn(document, 'querySelector').mockImplementation((q: string) => (q.includes(':hover') ? row : real(q)));
    let finish: () => void = () => {};
    const finished = new Promise<void>((r) => { finish = r; });
    const doc = document as unknown as { startViewTransition?: unknown };
    doc.startViewTransition = (update: () => Promise<void>) => { void update(); return { finished, ready: finished, updateCallbackDone: finished, skipTransition: vi.fn() }; };
    try {
      startMove('page', async () => {});
      expect(row.hasAttribute('data-held')).toBe(true);
      expect(document.documentElement.dataset.siteMove).toBe('page');
      finish();
      await act(() => finished);
      await act(() => new Promise((r) => setTimeout(r, 0)));
      expect(row.hasAttribute('data-held')).toBe(false);
      expect(document.documentElement.dataset.siteMove).toBeUndefined();
    } finally {
      delete doc.startViewTransition;
      spy.mockRestore();
    }
  });

  it('keeps Drużyny’s band still while the visitor goes from team to team', () => {
    expect(staysInTeams({ kind: 'teams' }, { kind: 'team', id: 'a' })).toBe(true);
    expect(staysInTeams({ kind: 'player', team: 'a', id: 'x' }, { kind: 'team', id: 'a' })).toBe(true);
    expect(staysInTeams({ kind: 'team', id: 'a' }, { kind: 'schedule' })).toBe(false);
  });

  it('is a page move between places and a tab move inside one', () => {
    expect(moveScope({ kind: 'teams' }, { kind: 'schedule' })).toBe('page');
    expect(moveScope({ kind: 'schedule' }, { kind: 'schedule', step: 'round-2' })).toBe('tab');
    expect(moveScope({ kind: 'rules' }, { kind: 'privacy' })).toBe('page');
  });

  it("marks the folder tab at the address, or the one the address lies under", () => {
    const row = { label: 'Terminarz', tabs: [
      { key: 'r1', place: { kind: 'schedule', step: 'round-1' } as const, label: 'Runda 1' },
      { key: 'all', place: { kind: 'stats' } as const, label: 'Przegląd' },
    ] };
    expect(currentTab(row, { kind: 'schedule', step: 'round-1' })).toBe('r1');
    expect(currentTab(row, { kind: 'stats-page', id: 'rekordy' })).toBe('all');
    expect(currentTab(row, { kind: 'teams' })).toBeNull();
  });
});
