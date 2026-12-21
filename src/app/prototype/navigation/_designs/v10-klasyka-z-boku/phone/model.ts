// The places of the phone's navigations (WP-89), without React. The same words, order and addresses
// as the rail (NAVIGATION.md 2 and 3), with two differences the phone allows: Start is always a place
// (the logo is not always on screen), and Pick'em and Fantasy are places of their own after
// Statystyki when the organizer switched them on, as NAVIGATION.md 2 decides for the real build.

import type { Place } from '../../../_shared/places';
import type { Word } from '../../v9-klasyka/model';

export type PhoneWord = Word | 'pickem' | 'fantasy';

/** The four places every visitor uses most, under the thumb in the versions that keep a few at hand. */
export const MAIN: readonly PhoneWord[] = ['schedule', 'tables', 'teams', 'stats'];

/** The phone's words in order: Start first, Pick'em and Fantasy after Statystyki when they are on. */
export function phoneWords(railWords: readonly Word[], has: { pickem: boolean; fantasy: boolean }): PhoneWord[] {
  const out: PhoneWord[] = ['start'];
  for (const w of railWords) {
    if (w === 'start') continue;
    out.push(w);
    if (w === 'stats') {
      if (has.pickem) out.push('pickem');
      if (has.fantasy) out.push('fantasy');
    }
  }
  return out;
}

/** The phone's word of the page under everything: Pick'em and Fantasy are their own, not Statystyki's. */
export function phoneCurrent(here: Place, railCurrent: Word | null): PhoneWord | null {
  if (here.kind === 'pickem') return 'pickem';
  if (here.kind === 'fantasy') return 'fantasy';
  return railCurrent;
}

/** Where a word opens: the rail's door for the rail's words, the place itself for Pick'em and Fantasy. */
export function phonePlace(word: PhoneWord, railPlace: Place | undefined): Place {
  if (word === 'pickem' || word === 'fantasy') return { kind: word };
  if (word === 'start') return { kind: 'start' };
  return railPlace ?? { kind: 'start' };
}

/** The word next to `current` in `words` (the pager's swipe); null at either end or off the list. */
export function neighbourWord(words: readonly PhoneWord[], current: PhoneWord | null, dir: -1 | 1): PhoneWord | null {
  const i = current ? words.indexOf(current) : -1;
  if (i < 0) return null;
  return words[i + dir] ?? null;
}

/**
 * The bar of four and one more: the main places, then the fifth slot. With one place left it stands
 * there itself; with more, "Więcej" opens them (and takes the look of the current one among them).
 */
export function barSlots(words: readonly PhoneWord[]): { main: PhoneWord[]; rest: PhoneWord[]; fifth: PhoneWord | 'more' | null } {
  const main = words.filter((w) => MAIN.includes(w));
  const rest = words.filter((w) => !MAIN.includes(w));
  return { main, rest, fifth: rest.length === 0 ? null : rest.length === 1 ? rest[0] : 'more' };
}
