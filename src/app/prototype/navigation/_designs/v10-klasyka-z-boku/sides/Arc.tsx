'use client';

// Side navigation 31, "Łuk" (WP-75): the hovered word big, its neighbours smaller, the words fanned out on a gentle
// arc to the right, as spokes from a point left of the rail.

import React from 'react';
import { defineSide, Rail5, type NavigationModel } from '../kit';

function ArcSide({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-fish v10r5-typed v10r5-arc" reach={3} />;
}

export default defineSide({ name: 'Łuk', width: 72, folded: 72, selectors: true, Component: ArcSide });
