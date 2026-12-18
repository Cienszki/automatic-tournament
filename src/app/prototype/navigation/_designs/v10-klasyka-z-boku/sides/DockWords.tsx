'use client';

// Side navigation 30, "Dok słów" (WP-75): the pointer on the rail shows every word, sized and weighted by
// how close it is to the pointer, as in a Mac dock but for text: the closest one large and heavy,
// the far ones small and thin (Geist's variable weight), following the pointer continuously.

import React from 'react';
import { defineSide, Rail5, type NavigationModel } from '../kit';

function DockWordsSide({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-fish v10r5-typed v10r5-dock" reach={4} />;
}

export default defineSide({ name: 'Dok słów', width: 72, folded: 72, selectors: true, Component: DockWordsSide });
