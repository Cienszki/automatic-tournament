'use client';

// Side navigation 24, "Maska" (WP-75): as 23, but the word is uncovered from the icon's left edge by a
// moving mask with a thin accent edge (clip-path, 140 ms), in a condensed upright capital type, while
// the icon is wiped away by the same edge.

import React from 'react';
import { defineSide, Rail5, type NavigationModel } from '../kit';

function MaskSide({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-single v10r5-typed v10r5-mask" />;
}

export default defineSide({ name: 'Maska', width: 72, folded: 72, selectors: true, Component: MaskSide });
