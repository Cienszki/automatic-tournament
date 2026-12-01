// accounts: the person behind a request, on the client side for now.
// Owns: the browser's Firebase Auth client (`browserAuth`), the only Firebase SDK the shell of every
// page loads. Does not own: verifying a token on the server (platform/auth), account data and
// account pages (WP-38 moves them here).
// Entry points: browserAuth.

export { browserAuth } from './browser-auth';
