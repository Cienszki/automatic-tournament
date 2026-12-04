// The eight designs (and the bare v0): what the index page shows. The code of each is loaded apart
// (load.tsx), and its picture is a static import from its own folder.

import type { StaticImageData } from 'next/image';
import kolumny from './v3-kolumny/picture.webp';

export interface DesignInfo {
  v: number;
  name: string;
  kind: 'classic' | 'creative';
  /** One sentence, in Polish. */
  sentence: string;
  picture?: StaticImageData;
}

export const DESIGNS: DesignInfo[] = [
  { v: 1, name: 'Wydanie', kind: 'classic', sentence: 'W budowie.' },
  { v: 2, name: 'Tytuł', kind: 'classic', sentence: 'Tytuł jest menu: wybrane słowo wędruje z listy na górę strony, a kliknięte znów rozwija resztę.' },
  { v: 3, name: 'Kolumny', kind: 'classic', sentence: 'Nic się nie zamyka: każde miejsce otwiera się obok poprzedniego, starsze zwijają się w grzbiety.', picture: kolumny },
  { v: 4, name: 'HUD', kind: 'creative', sentence: 'W budowie.' },
  { v: 5, name: 'Projekt 5', kind: 'creative', sentence: 'W budowie.' },
  { v: 6, name: 'Projekt 6', kind: 'creative', sentence: 'W budowie.' },
  { v: 7, name: 'Powtórka', kind: 'creative', sentence: 'W budowie.' },
  { v: 8, name: 'Projekt 8', kind: 'creative', sentence: 'W budowie.' },
];
