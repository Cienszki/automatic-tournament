'use client';

// Each design is its own chunk. Replace a line when its folder exists, for example
//   3: dynamic(() => import('./v3-broadcast')),

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

const bare = dynamic(() => import('./v0-bare'));

export const DESIGN_COMPONENTS: Record<number, ComponentType> = {
  0: bare, 1: bare, 2: bare, 3: bare, 4: bare, 5: bare, 6: bare, 7: bare, 8: bare,
};
