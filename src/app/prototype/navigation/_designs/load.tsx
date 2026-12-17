'use client';

// Each design is its own chunk. Replace a line when its folder exists, for example
//   3: dynamic(() => import('./v3-broadcast')),

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

const bare = dynamic(() => import('./v0-bare'));
const kolumny = dynamic(() => import('./v3-kolumny'));
const transmisja = dynamic(() => import('./v6-transmisja'));
const tytul = dynamic(() => import('./v2-tytul'));
const minimapa = dynamic(() => import('./v5-minimapa'));
const draft = dynamic(() => import('./v8-draft'));
const wydanie = dynamic(() => import('./v1-wydanie'));
const hud = dynamic(() => import('./v4-hud'));
const powtorka = dynamic(() => import('./v7-powtorka'));
const klasyka = dynamic(() => import('./v9-klasyka'));
const klasykaZBoku = dynamic(() => import('./v10-klasyka-z-boku'));

export const DESIGN_COMPONENTS: Record<number, ComponentType> = {
  0: bare, 1: wydanie, 2: tytul, 3: kolumny, 4: hud, 5: minimapa, 6: transmisja, 7: powtorka, 8: draft, 9: klasyka, 10: klasykaZBoku,
};
