// The side navigations of v10, by their number in ?side=N. Adding one: a file here and a line below.
// 1 and 2 came with v10 (WP-72); 3 to 12 are quick inspiration sketches (WP-73), each one idea, not
// polished: Dok, Drzewo, Dwie kolumny, Oś sezonu, Herby, Magazyn, Teraz, Rozwijana, Szuflada, Zakładki.
// 13 to 22 (WP-74) all follow the owner's rules for Rozwijana (rail.tsx): Rozwijana 2, Przesuwana,
// Pojedyncza, Wysuwka, Zawsze słowa, Inicjały, Pionowe słowa, Bieżąca, Środek, Kaskada.
// 23 to 33 (WP-75) follow the owner's round 5 (rail.tsx, Rail5): 23 Pojedyncza 2 is 15 corrected;
// 24 to 28 animate its single word in five premium ways (Maska, Litery, Ostrość, Zamiana, Dekoder);
// 29 to 33 show the neighbours' words too (Soczewka, Dok słów, Łuk, Reflektor, Bęben). 23 is v10's
// side navigation when ?side is not given.

import type { SideVariant } from '../kit';
import always from './Always';
import arc from './Arc';
import cascade from './Cascade';
import crests from './Crests';
import current from './Current';
import decode from './Decode';
import dock from './Dock';
import dockWords from './DockWords';
import drawer from './Drawer';
import drum from './Drum';
import expand from './Expand';
import expand2 from './Expand2';
import focus from './Focus';
import initials from './Initials';
import lens from './Lens';
import letters from './Letters';
import list from './List';
import magazine from './Magazine';
import mask from './Mask';
import middle from './Middle';
import now from './Now';
import push from './Push';
import rail from './Rail';
import single from './Single';
import single2 from './Single2';
import slide from './Slide';
import spotlight from './Spotlight';
import swap from './Swap';
import tabs from './Tabs';
import timeline from './Timeline';
import tree from './Tree';
import twoColumns from './TwoColumns';
import vertical from './Vertical';

/** v10's side navigation when ?side is not given. */
export const DEFAULT_SIDE = 23;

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
  13: expand2,
  14: push,
  15: single,
  16: slide,
  17: always,
  18: initials,
  19: vertical,
  20: current,
  21: middle,
  22: cascade,
  23: single2,
  24: mask,
  25: letters,
  26: focus,
  27: swap,
  28: decode,
  29: lens,
  30: dockWords,
  31: arc,
  32: spotlight,
  33: drum,
};
