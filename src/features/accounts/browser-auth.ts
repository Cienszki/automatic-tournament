// The browser's Firebase Auth client, made on first use. It loads only `firebase/app` and
// `firebase/auth`: the shell of every page signs people in but never reads the database, so the
// Firestore, Storage and Functions SDKs stay out of its bundle (ADR-07, WP-11). Old pages that still
// read Firestore get the same app and the same Auth instance through src/lib/firebase.ts.

import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';

let auth: Auth | null = null;

/** The Firebase Auth client. Browser only: call it from effects and event handlers. */
export function browserAuth(): Auth {
  if (auth) return auth;
  if (typeof window === 'undefined') throw new Error('browserAuth() runs in the browser only');
  const app = getApps().length ? getApp() : initializeApp({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  });
  auth = getAuth(app);
  return auth;
}
