'use client';

// Each design is its own chunk. Replace a line when its folder exists, for example
//   3: dynamic(() => import('./v3-broadcast')),

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

const bare = dynamic(() => import('./v0-bare'));
const kolumny = dynamic(() => import('./v3-kolumny'));
const tytul = dynamic(() => import('./v2-tytul'));
const wydanie = dynamic(() => import('./v1-wydanie'));
const hud = dynamic(() => import('./v4-hud'));
const powtorka = dynamic(() => import('./v7-powtorka'));

export const DESIGN_COMPONENTS: Record<number, ComponentType> = {
  0: bare, 1: wydanie, 2: tytul, 3: kolumny, 4: hud, 5: bare, 6: bare, 7: powtorka, 8: bare,
};
