'use client';

// Side navigation 27, "Zamiana" (WP-75): as 23, but inside one clipped box from the slot's left edge the icon
// slides out to the left while the word slides in from the right, and a thin accent line draws itself
// under the word; in the site's own sans (Geist), set tight.

import React from 'react';
import { defineSide, Rail5, type NavigationModel } from '../kit';

function SwapSide({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-single v10r5-typed v10r5-swap" />;
}

export default defineSide({ name: 'Zamiana', width: 72, folded: 72, selectors: true, Component: SwapSide });
