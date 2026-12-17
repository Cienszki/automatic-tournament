// The side navigations of v10, by their number in ?side=N. Adding one: a file here and a line below.
// 1 and 2 came with v10 (WP-72); 3 to 12 are quick inspiration sketches (WP-73), each one idea, not
// polished: Dok, Drzewo, Dwie kolumny, Oś sezonu, Herby, Magazyn, Teraz, Rozwijana, Szuflada, Zakładki.

import type { SideVariant } from '../kit';
import crests from './Crests';
import dock from './Dock';
import drawer from './Drawer';
import expand from './Expand';
import list from './List';
import magazine from './Magazine';
import now from './Now';
import rail from './Rail';
import tabs from './Tabs';
import timeline from './Timeline';
import tree from './Tree';
import twoColumns from './TwoColumns';

export const SIDES: Record<number, SideVariant> = {
  1: list,
  2: rail,
  3: dock,
  4: tree,
  5: twoColumns,
  6: timeline,
  7: crests,
  8: magazine,
  9: now,
  10: expand,
  11: drawer,
  12: tabs,
};
