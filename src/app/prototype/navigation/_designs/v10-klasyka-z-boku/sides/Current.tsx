'use client';

// Side navigation 20, "Bieżąca" (WP-74): the current place always shows its word beside its icon;
// every other icon turns into its word on hover, as in 15. Start shows no word.

import React from 'react';
import { defineSide, Rail, type NavigationModel } from '../kit';

function CurrentSide({ model }: { model: NavigationModel }) {
  return <Rail model={model} open={false} items keep={(p) => p.current} className="v10r-morph" />;
}

export default defineSide({ name: 'Bieżąca', width: 64, folded: 64, selectors: true, Component: CurrentSide });
