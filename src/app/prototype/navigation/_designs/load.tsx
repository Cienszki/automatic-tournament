'use client';

// The one design the prototype draws: v10 Klasyka z boku (the owner's choice, WP-79), in its own chunk.

import dynamic from 'next/dynamic';

export const Design = dynamic(() => import('./v10-klasyka-z-boku'));
