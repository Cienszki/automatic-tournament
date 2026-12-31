// FIXTURE for Start's teasers (WP-91). Who the people pick to win in Pick'em: invented shares, given to the five
// strongest teams by MMR (what a visitor could guess before the first match). Prizes for a tournament with one or
// two of them, to see them as a part of Start.

import type { PrizePool } from './prizes';

export const PICK_SHARES = [34, 21, 14, 9, 6] as const;

export const ONE_PRIZE: PrizePool = { places: [{ from: 1, to: 1, items: [{ name: '5000 zł', money: true }] }], specials: [] };
export const TWO_PRIZES: PrizePool = {
  places: [
    { from: 1, to: 1, items: [{ name: 'DM 5 Blink S', n: 5, pic: 'mysz' }] },
    { from: 2, to: 2, items: [{ name: 'Podkładka DM XL', n: 5, pic: 'podkladka' }] },
  ],
  specials: [],
};
