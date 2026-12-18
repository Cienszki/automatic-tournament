'use client';

// Side navigation 33, "Bęben" (WP-75): the words as a picker drum: the hovered word flat and full, its neighbours
// turned away above and below it in perspective, fainter the further they are, as on a scroll wheel.

import React from 'react';
import { defineSide, Rail5, type NavigationModel } from '../kit';

function DrumSide({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-fish v10r5-typed v10r5-drum" reach={3} />;
}

export default defineSide({ name: 'Bęben', width: 72, folded: 72, selectors: true, Component: DrumSide });
