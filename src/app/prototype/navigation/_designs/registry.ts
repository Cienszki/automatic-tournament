// The eight designs (and the bare v0): what the index page shows. The code of each is loaded apart
// (load.tsx), and its picture is a static import from its own folder.

import type { StaticImageData } from 'next/image';

export interface DesignInfo {
  v: number;
  name: string;
  kind: 'classic' | 'creative';
  /** One sentence, in Polish. */
  sentence: string;
  picture?: StaticImageData;
}

export const DESIGNS: DesignInfo[] = [
  { v: 1, name: 'Projekt 1', kind: 'classic', sentence: 'W budowie.' },
  { v: 2, name: 'Projekt 2', kind: 'classic', sentence: 'W budowie.' },
  { v: 3, name: 'Projekt 3', kind: 'classic', sentence: 'W budowie.' },
  { v: 4, name: 'Projekt 4', kind: 'creative', sentence: 'W budowie.' },
  { v: 5, name: 'Projekt 5', kind: 'creative', sentence: 'W budowie.' },
  { v: 6, name: 'Projekt 6', kind: 'creative', sentence: 'W budowie.' },
  { v: 7, name: 'Projekt 7', kind: 'creative', sentence: 'W budowie.' },
  { v: 8, name: 'Projekt 8', kind: 'creative', sentence: 'W budowie.' },
];
