// Who the visitor is, with Firebase Auth loaded only when it has something to say (WP-11): a browser
// that keeps no sign-in belongs to a guest, and Firebase stays away until someone opens the sign-in.

import type { User } from 'firebase/auth';
import { hasStoredSignIn } from './stored-sign-in';

type FirebaseAuth = typeof import('./firebase-auth');

let loading: Promise<FirebaseAuth> | null = null;
const waiting = new Set<(auth: FirebaseAuth) => void>();

/** Firebase Auth, loaded once; whoever watches the visitor hears of them from then on. After a failure (no network) the next call tries again. */
export async function firebaseAuth(): Promise<FirebaseAuth> {
  loading ??= import('./firebase-auth').then((auth) => { auth.prepare(); return auth; }).catch((e: unknown) => { loading = null; throw e; });
  const auth = await loading;
  waiting.forEach((follow) => follow(auth));
  return auth;
}

/** The signed-in person's token for our own server. */
export async function idToken(): Promise<string> {
  const user = (await firebaseAuth()).currentUser();
  if (!user) throw new Error('Nobody is signed in');
  return user.getIdToken();
}

/**
 * The header that tells our server who asks, for an address anybody may ask of: none for a guest, for whom
 * Firebase is not loaded either. Signed in, a limit counts the person and not the address they share.
 */
export async function authorization(): Promise<Record<string, string>> {
  if (!(await hasStoredSignIn())) return {};
  return idToken().then((token) => ({ Authorization: `Bearer ${token}` }), () => ({}));
}

/** Once the browser has nothing more urgent: the page has shown and answers clicks. */
const whenIdle = (): Promise<void> => new Promise((resolve) => {
  if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 1000 });
  else setTimeout(resolve, 200);
});

/**
 * Calls back with the visitor, null for a guest, and each time they sign in or out. A guest's other tab
 * may sign in meanwhile: this one looks again when it comes back to the front.
 */
export function watchVisitor(seen: (user: User | null) => void): () => void {
  let over = false;
  let stop: (() => void) | null = null;
  const follow = (auth: FirebaseAuth) => { if (!over) stop ??= auth.watch(seen); };
  const look = async () => {
    if (stop) return;
    if (await hasStoredSignIn()) {
      await whenIdle();
      // Without the code nobody can be signed in on this page.
      await firebaseAuth().catch(() => { if (!over) seen(null); });
    } else if (!stop && !over) seen(null);
  };
  waiting.add(follow);
  void look();
  const again = () => { if (document.visibilityState === 'visible') void look(); };
  document.addEventListener('visibilitychange', again);
  return () => {
    over = true;
    waiting.delete(follow);
    document.removeEventListener('visibilitychange', again);
    stop?.();
  };
}
