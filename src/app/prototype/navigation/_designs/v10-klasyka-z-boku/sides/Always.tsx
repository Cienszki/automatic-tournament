'use client';

// Side navigation 17, "Zawsze słowa" (WP-74): from 1600 px the icons and their words stand in a
// reserved gutter, so nothing covers the page and nothing needs a hover. Narrower, the words hide and
// a hovered icon turns into its word, as in 15. The icons are at the same place in both.

import React from 'react';
import { cn, defineSide, Rail, useWide, type NavigationModel } from '../kit';

function AlwaysSide({ model }: { model: NavigationModel }) {
  const wide = useWide('(min-width: 1600px)');
  return <Rail model={model} open={wide} items={!wide} className={cn('v10r-always', !wide && 'v10r-morph')} />;
}

export default defineSide({ name: 'Zawsze słowa', width: 64, folded: 64, selectors: true, Component: AlwaysSide });
