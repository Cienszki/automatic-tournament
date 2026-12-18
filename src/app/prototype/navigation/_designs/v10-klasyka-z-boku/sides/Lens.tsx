'use client';

// Side navigation 29, "Soczewka" (WP-75): the hovered word at full size, its neighbours' words smaller and
// fainter (70 % one row away, 45 % two rows away), the rest icons only. The words stand beside the
// icons, which never move.

import React from 'react';
import { defineSide, Rail5, type NavigationModel } from '../kit';

function LensSide({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-fish v10r5-lens" reach={3} />;
}

export default defineSide({ name: 'Soczewka', width: 72, folded: 72, selectors: true, Component: LensSide });
