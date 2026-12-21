// accounts: the person behind a request, on the client side for now.
// Owns: the browser's Firebase Auth client (`browserAuth`), the only Firebase SDK the shell of every
// page loads. Does not own: verifying a token on the server (platform/auth), account data and
// account pages (WP-38 moves them here). Also the account's inbox of notifications (/api/inbox):
// its polling and its panel, used by the old navbar's bell and by the frame's account item.
// Entry points: browserAuth, useInbox, InboxPanel.

export { browserAuth } from './browser-auth';
export { InboxPanel, useInbox, type Inbox, type InboxState } from './components/inbox';
