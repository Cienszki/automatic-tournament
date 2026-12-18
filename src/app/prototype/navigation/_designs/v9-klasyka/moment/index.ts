// The redesigns of Start's moment card (WP-77), chosen by `&moment=N`; 0 or an unknown number keeps
// the card as it is. Each is one file here plus a line below. CLASSIC.md "Round 5c" says what each is.

import Projekt from './1-projekt';
import Typografia from './2-typografia';
import Pasek from './3-pasek';
import Bilet from './4-bilet';
import Rozkladowka from './5-rozkladowka';
import Linia from './6-linia';
import type { MomentVariant } from './kit';
import './moment.css';

export const MOMENTS: Record<number, MomentVariant> = {
  1: Projekt,
  2: Typografia,
  3: Pasek,
  4: Bilet,
  5: Rozkladowka,
  6: Linia,
};
