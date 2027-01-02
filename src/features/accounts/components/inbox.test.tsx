// What the old navbar's bell does with the account's inbox (FEATURES "Start and the frame", rows 13 to 16), recorded before
// WP-09b moved its polling and its panel here so that the frame's account item reuses them: a guest gets
// the way in; a signed-in visitor's inbox is polled from /api/inbox, its unread count shown (9+),
// opening marks everything read, a kind can be muted and the mute undone ("Cofnij"), and a newer item
// is announced to the page (`inbox:new`, which the card game's duels listen to).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TournamentProvider } from '@/context/TournamentContext';
import type { InboxItem } from '@/lib/notify-types';
import type { TournamentConfig } from '@/types/tournament';

const auth = vi.hoisted(() => ({ user: null as null | { uid: string; getIdToken: () => Promise<string> }, loading: false }));
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ ...auth, prepareSignIn: vi.fn(), signInWithDiscord: vi.fn(), signInGoogleDirect: vi.fn(), discordLogin: true }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const tournament = { id: 't1', slug: 'pdl-s2', name: 'PDL S2', type: 'swiss', status: 'active', theme: {} } as unknown as TournamentConfig;
const item = (id: string, read = false): InboxItem => ({ id, type: 'schedule', title: `Tytuł ${id}`, body: 'Treść', href: null, tournament: 'PDL S2', at: new Date().toISOString(), read });
const box = (items: InboxItem[]) => ({
  items, unread: items.filter((i) => !i.read).length, muted: {}, discord: { linked: false, problem: null, on: {} },
});

let responses: unknown[] = [];
const calls: { method: string; body: unknown; auth: string | null }[] = [];
beforeEach(() => {
  calls.length = 0;
  responses = [];
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
    calls.push({ method: init.method ?? 'GET', body: init.body ? JSON.parse(String(init.body)) : null, auth: new Headers(init.headers).get('Authorization') });
    const next = responses.length > 1 ? responses.shift() : responses[0];
    return new Response(JSON.stringify(next), { status: 200 });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); auth.user = null; });

async function renderBell() {
  const { NotificationBell } = await import('@/components/notify/NotificationBell');
  return render(<TournamentProvider tournament={tournament}><NotificationBell /></TournamentProvider>);
}

describe('the notification bell', { timeout: 30_000 }, () => {
  it('offers a guest the way in instead', async () => {
    await renderBell();
    expect(screen.getByRole('button', { name: /Zaloguj/ })).toBeTruthy();
    expect(calls).toEqual([]);
  });

  it("polls the signed-in visitor's inbox with their token and shows the unread count, capped at 9+", async () => {
    auth.user = { uid: 'u1', getIdToken: async () => 'tok' };
    responses = [box(Array.from({ length: 12 }, (_, i) => item(`n${i}`)))];
    await renderBell();
    await screen.findByText('9+');
    expect(calls[0]).toEqual({ method: 'GET', body: null, auth: 'Bearer tok' });
    expect(screen.getByRole('button', { name: 'Powiadomienia: 12 nowych' })).toBeTruthy();
  });

  it('marks everything read when it opens, and mutes a kind with "Cofnij" to undo it', async () => {
    auth.user = { uid: 'u1', getIdToken: async () => 'tok' };
    responses = [box([item('a'), item('b', true)])];
    await renderBell();
    const bell = await screen.findByRole('button', { name: 'Powiadomienia: 1 nowych' });
    responses = [box([item('a', true), item('b', true)])];
    await act(async () => { fireEvent.click(bell); });
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && JSON.stringify(c.body) === '{"read":"all"}')).toBe(true));
    // The panel is loaded with the first opening.
    expect(await screen.findByText('Tytuł a', {}, { timeout: 15_000 })).toBeTruthy();
    responses = [{ ...box([item('a', true)]), muted: { schedule: true } }];
    await act(async () => { fireEvent.click(screen.getAllByRole('button', { name: 'Wyłącz powiadomienia: Terminy meczów' })[0]); });
    await waitFor(() => expect(calls.some((c) => JSON.stringify(c.body) === '{"mute":"schedule"}')).toBe(true));
    const undo = await screen.findByRole('button', { name: 'Cofnij' });
    responses = [box([item('a', true)])];
    await act(async () => { fireEvent.click(undo); });
    await waitFor(() => expect(calls.some((c) => JSON.stringify(c.body) === '{"mute":"schedule","on":true}')).toBe(true));
  });

  it('announces a newer item than the last poll\'s to the page', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      auth.user = { uid: 'u1', getIdToken: async () => 'tok' };
      responses = [box([item('old')])];
      const heard: unknown[] = [];
      const on = (e: Event) => heard.push((e as CustomEvent).detail);
      window.addEventListener('inbox:new', on);
      await renderBell();
      await screen.findByRole('button', { name: 'Powiadomienia: 1 nowych' });
      responses = [box([{ ...item('new'), type: 'duel', href: '/pdl-s2/cards/duel/d1' }, item('old')])];
      await act(async () => { await vi.advanceTimersByTimeAsync(90_000); });
      await waitFor(() => expect(heard).toEqual([{ type: 'duel', href: '/pdl-s2/cards/duel/d1' }]));
      window.removeEventListener('inbox:new', on);
    } finally {
      vi.useRealTimers();
    }
  });
});
