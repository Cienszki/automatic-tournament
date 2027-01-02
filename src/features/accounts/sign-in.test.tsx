// What the site does about signing in (src/context/AuthContext.tsx), from the visitor's side: who they
// are, the two ways in, coming back from Discord or Steam, and signing out. Firebase is a stand-in.

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '@/context/AuthContext';

type Person = { uid: string; getIdToken: () => Promise<string> };
const firebase = vi.hoisted(() => ({
  currentUser: null as null | { uid: string; getIdToken: () => Promise<string> },
  watchers: new Set<(u: unknown) => void>(),
  popup: vi.fn(), token: vi.fn(), out: vi.fn(),
}));
vi.mock('firebase/app', () => ({ getApps: () => [{}], getApp: () => ({}), initializeApp: () => ({}) }));
vi.mock('firebase/auth', () => ({
  getAuth: () => firebase,
  onAuthStateChanged: (_: unknown, seen: (u: unknown) => void) => { firebase.watchers.add(seen); queueMicrotask(() => seen(firebase.currentUser)); return () => firebase.watchers.delete(seen); },
  signInWithPopup: (...a: unknown[]) => firebase.popup(...a), signInWithCustomToken: (...a: unknown[]) => firebase.token(...a), signOut: (...a: unknown[]) => firebase.out(...a),
  GoogleAuthProvider: class { id = 'google'; },
}));
const toast = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast }) }));
vi.mock('@/platform/errors/context', () => ({ setErrorContext: vi.fn() }));

const ola: Person = { uid: 'ola', getIdToken: async () => 'token-of-ola' };
let discord = true;
let sent: { url: string; headers: Record<string, string>; body: Record<string, unknown> }[] = [];

function Page() {
  const { user, loading, signIn, signOut, linkDiscord, signInWithDiscord } = useAuth();
  return (
    <>
      <p>{loading ? 'not known yet' : user ? `signed in as ${user.uid}` : 'a guest'}</p>
      <button onClick={signIn}>sign in</button>
      <button onClick={() => void signInWithDiscord()}>discord</button>
      <button onClick={() => void linkDiscord()}>link</button>
      <button onClick={() => void signOut()}>out</button>
    </>
  );
}
const open = (address = '/pdl/teams') => {
  window.history.replaceState(null, '', address);
  return render(<AuthProvider><Page /></AuthProvider>);
};

beforeEach(() => {
  Object.assign(firebase, { currentUser: null });
  firebase.watchers.clear();
  for (const f of [firebase.popup, firebase.token, firebase.out, toast]) f.mockReset();
  firebase.popup.mockResolvedValue({ user: ola });
  firebase.token.mockResolvedValue({ user: ola });
  firebase.out.mockResolvedValue(undefined);
  discord = true;
  sent = [];
  sessionStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url === '/api/login/providers') return new Response(JSON.stringify({ discord }));
    sent.push({ url, headers: init?.headers as Record<string, string>, body: JSON.parse(String(init?.body ?? '{}')) });
    return new Response(JSON.stringify({ error: 'Nie dziś.' }), { status: 400 });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('who the visitor is', () => {
  it('is not known in the first frame, then a guest', async () => {
    open();
    expect(screen.getByText('not known yet')).toBeTruthy();
    expect(await screen.findByText('a guest')).toBeTruthy();
  });

  it('is the signed-in person, and follows a sign-out elsewhere', async () => {
    firebase.currentUser = ola;
    open();
    expect(await screen.findByText('signed in as ola')).toBeTruthy();
    act(() => firebase.watchers.forEach((seen) => seen(null)));
    expect(screen.getByText('a guest')).toBeTruthy();
  });
});

describe('signing in', () => {
  it('offers Discord and Google, and Google opens its window', async () => {
    open();
    await screen.findByText('a guest');
    fireEvent.click(screen.getByText('sign in'));
    expect(await screen.findByRole('dialog', { name: 'Zaloguj się' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Przez Discord' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Przez Google' }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith({ title: 'Zalogowano' }));
    expect(firebase.popup).toHaveBeenCalledWith(firebase, expect.objectContaining({ id: 'google' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('goes straight to Google where Discord is switched off', async () => {
    discord = false;
    open();
    await screen.findByText('a guest');
    fireEvent.click(screen.getByText('sign in'));
    await waitFor(() => expect(firebase.popup).toHaveBeenCalled());
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says nothing when the visitor closes Google’s window, and says so when it fails', async () => {
    discord = false;
    open();
    await screen.findByText('a guest');
    firebase.popup.mockRejectedValueOnce({ code: 'auth/popup-closed-by-user' });
    fireEvent.click(screen.getByText('sign in'));
    await waitFor(() => expect(firebase.popup).toHaveBeenCalledTimes(1));
    expect(toast).not.toHaveBeenCalled();
    firebase.popup.mockRejectedValueOnce({ code: 'auth/network' });
    fireEvent.click(screen.getByText('sign in'));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Nie udało się zalogować', variant: 'destructive' })));
  });

  it('remembers what it sent to Discord, and shows the answer when Discord refuses', async () => {
    open('/pdl/teams?x=1');
    await screen.findByText('a guest');
    fireEvent.click(screen.getByText('discord'));
    await waitFor(() => expect(toast).toHaveBeenCalledWith({ title: 'Nie udało się', description: 'Nie dziś.', variant: 'destructive' }));
    expect(sent[0]).toMatchObject({ url: '/api/login/discord', body: { mode: 'login', next: '/pdl/teams?x=1', nonce: sessionStorage.getItem('discord-login-nonce') } });
    expect(sent[0].headers.Authorization).toBeUndefined();
  });

  it('links Discord with the person’s token', async () => {
    firebase.currentUser = ola;
    open();
    await screen.findByText('signed in as ola');
    fireEvent.click(screen.getByText('link'));
    await waitFor(() => expect(sent[0]).toMatchObject({ url: '/api/login/discord', headers: { Authorization: 'Bearer token-of-ola' }, body: { mode: 'link' } }));
  });
});

describe('coming back', () => {
  it('finishes a sign-in this browser started, and cleans the address', async () => {
    sessionStorage.setItem('discord-login-nonce', 'n1');
    open('/pdl/teams?tab=1#discord-login=abc&n=n1');
    await waitFor(() => expect(firebase.token).toHaveBeenCalledWith(firebase, 'abc'));
    await waitFor(() => expect(toast).toHaveBeenCalledWith({ title: 'Zalogowano przez Discord' }));
    expect(window.location.pathname + window.location.search + window.location.hash).toBe('/pdl/teams?tab=1');
  });

  it('refuses a sign-in it did not start', async () => {
    sessionStorage.setItem('discord-login-nonce', 'n1');
    open('/pdl/teams#discord-login=abc&n=other');
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Logowanie przerwane' })));
    expect(firebase.token).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('discord-login-nonce')).toBeNull();
  });

  it('says what came of linking an account', async () => {
    open('/pdl?konto=blad&powod=Zaj%C4%99te&steam=zajety');
    await waitFor(() => expect(toast).toHaveBeenCalledTimes(2));
    expect(toast).toHaveBeenCalledWith({ title: 'Nie udało się', description: 'Zajęte', variant: 'destructive' });
    expect(window.location.search).toBe('');
  });
});

describe('signing out', () => {
  it('signs out of Firebase and says so', async () => {
    firebase.currentUser = ola;
    open();
    await screen.findByText('signed in as ola');
    fireEvent.click(screen.getByText('out'));
    await waitFor(() => expect(toast).toHaveBeenCalledWith({ title: 'Wylogowano' }));
    expect(firebase.out).toHaveBeenCalledWith(firebase);
  });
});
