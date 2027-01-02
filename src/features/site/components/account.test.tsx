// The rail's account item for a guest (NAVIGATION.md section 2): both ways to sign in, and how what it
// opened closes again. What opens is loaded with the first click (WP-11).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import messages from '../../../../messages/pl.json';
import type { FrameData } from '../frame-data';
import { AccountItem, AccountProvider } from './Account';
import { FrameProvider } from './frame-context';

vi.mock('next/navigation', () => ({ usePathname: () => '/pdl-s2/teams', useRouter: () => ({ push: vi.fn(), prefetch: vi.fn(), replace: vi.fn() }) }));
const auth = vi.hoisted(() => ({ user: null, loading: false, discordLogin: true as boolean | null, prepareSignIn: vi.fn(), signInWithDiscord: vi.fn(), signInGoogleDirect: vi.fn() }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/lib/auth', () => ({ checkIfAdmin: async () => false }));

const DATA: FrameData = {
  tournamentId: 't1', base: '/pdl-s2', name: 'PDL S2', features: { pickem: false, fantasy: false, cards: false }, tables: 'swiss', prizes: false,
  logos: { organizer: null, inline: null }, sponsor: null, light: false, rail: { font: null, ink: null },
};
/** A part loaded on demand: the test runner compiles it first. */
const LOADED = { timeout: 15_000 };
const frame = () => render(
  <NextIntlClientProvider locale="pl" messages={{ site: messages.site }}>
    <FrameProvider data={DATA}><AccountProvider><AccountItem /></AccountProvider></FrameProvider>
  </NextIntlClientProvider>,
);

afterEach(() => { auth.discordLogin = true; auth.prepareSignIn.mockClear(); });

describe('the account item', { timeout: 30_000 }, () => {
  it('offers a guest Discord and Google', async () => {
    frame();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' })); });
    expect(await screen.findByRole('button', { name: /Discord/ }, LOADED)).toBeTruthy();
    // From here on it asks whether Discord is on, and has Google's window ready.
    expect(auth.prepareSignIn).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Google/ })).toBeTruthy();
  });

  // Safari opens Google's window only from the tap itself, so nothing may be left to load by then.
  it('gets Google’s window ready as the account is reached for, and not before', async () => {
    frame();
    expect(auth.prepareSignIn).not.toHaveBeenCalled();
    await act(async () => { fireEvent.pointerEnter(screen.getByRole('button', { name: 'Zaloguj się' })); });
    expect(auth.prepareSignIn).toHaveBeenCalled();
  });

  it('hides Discord sign-in when the site turned it off', async () => {
    auth.discordLogin = false;
    frame();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' })); });
    expect(await screen.findByRole('button', { name: /Google/ }, LOADED)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Discord/ })).toBeNull();
  });

  it('closes what the account opened with a second click on it, or with Escape, which gives it the focus back', async () => {
    frame();
    const account = screen.getByRole('button', { name: 'Zaloguj się' });
    fireEvent.click(account);
    await screen.findByRole('dialog', {}, LOADED);
    expect(account.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(account);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(account);
    fireEvent.keyDown(await screen.findByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(account));
  });
});
