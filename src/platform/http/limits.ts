// The limits of the old routes, in one place until each route becomes a command of its feature. A limit
// has its message in the words its callers read today.
//
// `limit` is one person's (by account, or by an address that is theirs alone). `shared` is for an address
// that may be everybody's: until the community site passes its visitors' addresses on (DEV_SETUP.md,
// "Limits by address"), all guests of dota2inhouse.pl have one. It is as high as the service asked can
// bear when the whole of it is used all day.

import type { RateLimit } from './rate-limit';

export const LIMITS = {
  /** Only admins import, but a loop that runs away must not use up OpenDota's limit. */
  matchImport: {
    name: 'import-match', limit: 20, windowMs: 60_000,
    message: 'Too many import requests. Please wait before trying again.',
  },
  /** Asks Steam for every player of the tournament. */
  steamAvatars: {
    name: 'sync-steam-avatars', limit: 5, windowMs: 60 * 60_000,
    message: 'Sync limit reached. You can trigger a sync at most 5 times per hour.',
  },
  /** Asks OpenDota for every player of the tournament. */
  playerHeroes: {
    name: 'player-heroes-refresh', limit: 5, windowMs: 60 * 60_000,
    message: 'Sync limit reached. You can trigger a sync at most 5 times per hour.',
  },
  registration: {
    name: 'register-pdl-team', limit: 10, windowMs: 60 * 60_000,
    message: 'Registration limit reached. You can submit up to 10 times per hour.',
  },
  /** Each check asks Steam up to three times; Steam answers a key 100,000 times a day. */
  steamId: {
    name: 'validate-steam', limit: 10, shared: 100, windowMs: 10 * 60_000,
    message: 'Too many Steam validation requests. Please wait a few minutes.',
  },
  /** The public games of a player (OpenDota, 3,000 a minute with a key), kept six hours; a preparation asks for ten or more. */
  prepHistory: { name: 'draft-prep-history', limit: 120, shared: 600, windowMs: 60_000 },
  /** The account behind a named Steam address, one question to Steam. Both shared limits, used all day, are 86,400 of its 100,000. */
  prepResolve: { name: 'draft-prep-resolve', limit: 20, shared: 30, windowMs: 60_000 },
  /** A player by nick (OpenDota), while somebody types. */
  prepSearch: { name: 'draft-prep-search', limit: 20, shared: 200, windowMs: 60_000 },
} as const satisfies Record<string, RateLimit>;
