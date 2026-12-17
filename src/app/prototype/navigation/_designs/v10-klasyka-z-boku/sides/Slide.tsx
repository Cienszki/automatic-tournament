'use client';

// Side navigation 16, "Wysuwka" (WP-74): the rail never opens. The hovered icon stays, and its word
// slides out to its right, straight on the page with a halo of the page's colour (no pill).

import React from 'react';
import { defineSide, Rail, type NavigationModel } from '../kit';

function SlideSide({ model }: { model: NavigationModel }) {
  return <Rail model={model} open={false} items className="v10r-slide" />;
}

export default defineSide({ name: 'Wysuwka', width: 64, folded: 64, selectors: true, Component: SlideSide });
