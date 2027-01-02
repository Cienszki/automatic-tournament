// Firebase Auth in the browser, made on first use. Only session.ts imports this file, with `import()`:
// its 37 kB (compressed) come after the page works, and only for someone who is signed in or about to
// be (WP-11). It loads only `firebase/app` and `firebase/auth`; Firestore, Storage and Functions stay
// with the old pages (src/lib/firebase.ts), which share this app and so this same Auth.

import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithCustomToken, signInWithPopup, signOut, type Auth, type User } from 'firebase/auth';

let made: Auth | null = null;

function auth(): Auth {
  if (made) return made;
  const app = getApps().length ? getApp() : initializeApp({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  });
  made = getAuth(app);
  return made;
}

/** Calls back with the visitor now, and each time they sign in or out here or in another tab. */
export const watch = (seen: (user: User | null) => void): (() => void) => onAuthStateChanged(auth(), seen);
export const currentUser = (): User | null => auth().currentUser;
export const withGoogle = () => signInWithPopup(auth(), new GoogleAuthProvider());
export const withToken = (token: string) => signInWithCustomToken(auth(), token);
export const leave = () => signOut(auth());
/** Made ahead of a click, so that Google's window opens at once. */
export const prepare = (): void => { auth(); };
