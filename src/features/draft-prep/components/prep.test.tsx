// Przygotowanie do meczu on the page: choosing the teams, the captain's own match, what the server's
// HTML holds before the games come, and with them a draft from the first ban to the text for Discord,
// which is the live tool's own text word for word.
import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hrefOf, type Place } from '@/features/site';
import { StatsProvider } from '@/features/stats/view';
import type { DraftInput } from '@/lib/draft-prep/engine';
import messages from '../../../../messages/pl.json';
import { DATASET, draftInput, fixtureContext, fixtureModel, META } from '../testing/match';
import { Prep } from './Prep';
import { PrepSeason } from './prep-state';
import { Start } from './Start';

const mocks = vi.hoisted(() => ({ go: vi.fn(), replace: vi.fn(), captain: null as string | null, live: null as unknown }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace, prefetch: vi.fn() }) }));
vi.mock('@/features/site/frame', async (real) => ({
  ...(await real<typeof import('@/features/site/frame')>()),
  useFrame: () => ({
    data: { tournamentId: 't' }, go: mocks.go, href: (place: Place) => hrefOf('/liga', place),
    visitor: { signedIn: mocks.captain !== null, places: { team: mocks.captain && { id: mocks.captain, captain: true }, caster: false } },
  }),
}));
vi.mock('@/components/draft-prep/state', () => ({ useDP: () => mocks.live }));
vi.stubGlobal('ResizeObserver', class { constructor(private seen: (e: unknown[]) => void) {} observe() { this.seen([{ contentRect: { width: 1600, height: 800 } }]); } disconnect() {} });

const context = fixtureContext();
const [us, them, third] = context.teams;
const asked: string[] = [];
vi.stubGlobal('fetch', async (url: string) => {
  asked.push(url.split('?')[0]);
  const body = url.startsWith('/api/v1/stats/dataset') ? DATASET : url.startsWith('/api/draft-prep/meta') ? META : [];
  return new Response(JSON.stringify(body), { status: 200 });
});

const RULER = { widths: '', factor: 1 };
const page = (node: React.ReactNode) => render(
  <NextIntlClientProvider locale="pl" messages={messages}>
    <StatsProvider rulers={{ heading: RULER, text: RULER }} directory={{ format: 'swiss', people: [], clubs: [], heroes: {} }}><PrepSeason context={context}>{node}</PrepSeason></StatsProvider>
  </NextIntlClientProvider>,
);
// A computer's window: jsdom has no sizes of its own.
Object.defineProperties(HTMLElement.prototype, { clientWidth: { configurable: true, value: 1600 }, clientHeight: { configurable: true, value: 800 } });
beforeEach(() => {
  localStorage.clear();
  mocks.go.mockClear();
  mocks.replace.mockClear();
  mocks.captain = null;
  window.history.replaceState(null, '', '/liga/prep');
});

describe('the first screen', () => {
  const pick = (band: string, name: string) => fireEvent.click(within(screen.getAllByRole('region', { name: band })[0]).getByRole('button', { name }));

  it('opens the pair once both teams are chosen, in the order they were given, and keeps the first in the address', () => {
    page(<Start />);
    pick('Rywal', them.name);
    expect(mocks.go).not.toHaveBeenCalled();
    expect(window.location.search).toBe(`?rival=${them.slug}`);
    expect(within(screen.getAllByRole('region', { name: 'Moja drużyna' })[0]).getByRole('button', { name: them.name })).toBeDisabled();
    pick('Moja drużyna', us.name);
    expect(mocks.go).toHaveBeenCalledWith(`/liga/prep/${us.slug}/${them.slug}`, { replace: false });
  });

  it('offers a captain their next match in one press, their team first', () => {
    page(<Start />);
    expect(screen.queryByText('Twój następny mecz')).toBeNull();
    mocks.captain = them.id;
    page(<Start />);
    fireEvent.click(screen.getByText('Twój następny mecz').closest('button')!);
    expect(mocks.go).toHaveBeenCalledWith(`/liga/prep/${them.slug}/${us.slug}`, { replace: false });
  });
});

describe('a match', () => {
  it('has both teams, the time and the five players before any game is here', () => {
    page(<Prep us={us} them={them} />);
    const text = document.body.textContent!;
    expect(text).toContain('pt., 2 sty, 20:00, Bo3');
    for (const p of them.players.slice(0, 5)) expect(text).toContain(p.name);
  });

  it('turns to the captain’s side when they come from elsewhere', () => {
    mocks.captain = them.id;
    page(<Prep us={us} them={them} />);
    expect(mocks.replace).toHaveBeenCalledWith(`/liga/prep/${them.slug}/${us.slug}`, { scroll: false });
  });

  it('asks only for the season and the public meta: nothing that needs Firestore', async () => {
    page(<Prep us={us} them={third} />);
    await waitFor(() => expect(asked).toContain('/api/draft-prep/meta'));
    expect([...new Set(asked)].filter((x) => !['/api/v1/stats/dataset', '/api/draft-prep/meta', '/api/draft-prep/matchups'].includes(x))).toEqual([]);
  });

  it('plays a draft: each advice taken goes to the board, stays after a reload, and comes off again', async () => {
    window.history.replaceState(null, '', '/liga/prep/a/b?step=draft');
    const { unmount } = page(<Prep us={us} them={them} />);
    const kept = () => (JSON.parse(localStorage.getItem('draft-prep:t:drafts') ?? '{}')[`${us.id}|${them.id}`]?.steps ?? []).filter((h: number | null) => h !== null) as number[];
    const undo = () => screen.getByRole('button', { name: 'Cofnij' });
    await waitFor(() => expect(document.querySelectorAll('.pp-tile').length).toBeGreaterThan(100), { timeout: 4000 });
    fireEvent.click(document.querySelector<HTMLElement>('.pp-tile:not(:disabled)')!);
    expect(kept()).toHaveLength(1);
    unmount();
    page(<Prep us={us} them={them} />);
    await waitFor(() => expect(undo()).toBeEnabled());
    act(() => undo().click());
    expect(kept()).toHaveLength(0);
  });

  it('gives the live tool’s text for Discord, word for word', async () => {
    window.history.replaceState(null, '', '/liga/prep/a/b?step=sheet');
    page(<Prep us={us} them={them} />);
    await waitFor(() => expect(document.querySelector('.pp-sheet p')).not.toBeNull());
    const wrote = vi.fn(() => Promise.resolve());
    Object.assign(navigator, { clipboard: { writeText: wrote } });
    fireEvent.click(document.querySelector<HTMLElement>('.pp-sheet button')!);
    const input: DraftInput = draftInput(fixtureModel(), us, them);
    mocks.live = { input, players: { us: input.us.players, them: input.them.players }, them, match: { scheduledFor: '2026-01-02T19:00:00Z', bestOf: 3 } };
    const { useCheatSheet } = await import('@/components/draft-prep/sheet');
    const live = renderHook(() => useCheatSheet()).result.current!.text;
    const [ours] = wrote.mock.calls[0] as unknown as [string];
    // The two write the match's time differently, the site's own way here.
    const words = (s: string) => s.split('\n').slice(1);
    expect(words(ours)).toEqual(words(live));
    expect(ours.split('\n')[0]).toBe(`**Draft vs ${them.name}** · pt., 2 sty, 20:00 · Bo3`);
  });
});
