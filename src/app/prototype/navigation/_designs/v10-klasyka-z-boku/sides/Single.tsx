'use client';

// Side navigation 15, "Pojedyncza" (WP-74): the rail never opens. The hovered icon turns into its
// word in the same place, from the icon's left edge (the icon shrinks away as the word fades in);
// only that one changes. The logo's mark turns into the inline logo the same way.

import React from 'react';
import { defineSide, Rail, type NavigationModel } from '../kit';

function SingleSide({ model }: { model: NavigationModel }) {
  return <Rail model={model} open={false} items className="v10r-morph" />;
}

export default defineSide({ name: 'Pojedyncza', width: 64, folded: 64, selectors: true, Component: SingleSide });
