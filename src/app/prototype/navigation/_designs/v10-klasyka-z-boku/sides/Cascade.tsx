'use client';

// Side navigation 22, "Kaskada" (WP-74): as 13, but the words come in one after another from the top
// (16 ms apart, the first at once) and leave in reverse.

import React from 'react';
import { defineSide, Rail, useRailOpen, type NavigationModel } from '../kit';

function CascadeSide({ model }: { model: NavigationModel }) {
  const { open, handlers } = useRailOpen();
  return <Rail model={model} open={open} className="v10r-fade v10r-cascade" {...handlers} />;
}

export default defineSide({ name: 'Kaskada', width: 64, folded: 64, selectors: true, Component: CascadeSide });
