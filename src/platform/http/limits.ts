// The limits of the old routes, in one place until each route becomes a command of its feature. A limit
// has its message in the words its callers read today.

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
  /** Each check asks Steam, whose own daily limit all visitors share. */
  steamId: {
    name: 'validate-steam', limit: 10, windowMs: 10 * 60_000,
    message: 'Too many Steam validation requests. Please wait a few minutes.',
  },
} as const satisfies Record<string, RateLimit>;
