'use client';

// Side navigation 32, "Reflektor" (WP-75): while the pointer is on the rail every word shows at a third of
// its strength; the one under the pointer is full, larger and in the accent colour, and a short
// accent light slides with the pointer from row to row.

import React from 'react';
import { defineSide, Rail5, type NavigationModel } from '../kit';

function SpotlightSide({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-fish v10r5-typed v10r5-spot" reach={1.4} />;
}

export default defineSide({ name: 'Reflektor', width: 72, folded: 72, selectors: true, Component: SpotlightSide });
