// The side navigations of v10, by their number in ?side=N. Adding one: a file here and a line below.
// 1 and 2 came with v10 (WP-72); 3 to 12 are quick inspiration sketches (WP-73), each one idea, not
// polished: Dok, Drzewo, Dwie kolumny, Oś sezonu, Herby, Magazyn, Teraz, Rozwijana, Szuflada, Zakładki.

import type { SideVariant } from '../kit';
import dock from './Dock';
import list from './List';
import rail from './Rail';
import tree from './Tree';
import twoColumns from './TwoColumns';

export const SIDES: Record<number, SideVariant> = {
  1: list,
  2: rail,
  3: dock,
  4: tree,
  5: twoColumns,
};
