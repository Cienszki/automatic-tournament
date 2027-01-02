// accounts: the person behind a request, on the client side for now.
// Owns: signing in through Firebase Auth, which the site loads only for someone who is signed in or about
// to be (session.ts); `idToken`, for a request to our own server; the choice of how to sign in; the
// account's inbox of notifications (/api/inbox): its polling and its panel, used by the old navbar's
// bell and by the frame's account item. Does not own: verifying a token on the server (platform/auth),
// account data and account pages (WP-38 moves them here).
// Every page imports this file, so what only opens on a click is a loader here, never the thing itself.
// Entry points: firebaseAuth, watchVisitor, idToken, authorization, loadSignInDialog, useInbox, loadInboxPanel.

export { authorization, firebaseAuth, idToken, watchVisitor } from './session';
export const loadSignInDialog = () => import('./components/SignInDialog').then((m) => m.SignInDialog);
export { useInbox, type Inbox, type InboxState } from './components/use-inbox';
export const loadInboxPanel = () => import('./components/InboxPanel').then((m) => m.InboxPanel);
