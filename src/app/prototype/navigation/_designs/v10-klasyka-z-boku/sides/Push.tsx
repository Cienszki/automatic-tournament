'use client';

// Side navigation 14, "Przesuwana" (WP-74): the rail opens the moment the pointer is on it, and the
// page moves right to make room (100 ms), so the words never cover it. The icons stay put.

import React from 'react';
import { defineSide, Rail, useRailOpen, type NavigationModel } from '../kit';

function PushSide({ model }: { model: NavigationModel }) {
  const { open, handlers } = useRailOpen();
  return <Rail model={model} open={open} className="v10r-push" {...handlers} />;
}

export default defineSide({ name: 'Przesuwana', width: 64, folded: 64, selectors: true, Component: PushSide });
