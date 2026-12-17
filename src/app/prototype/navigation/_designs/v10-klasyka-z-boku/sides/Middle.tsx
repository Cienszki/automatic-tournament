'use client';

// Side navigation 21, "Środek" (WP-74): the places stand in the middle of the window, the logo at the
// top and the account at the bottom. The pointer on the rail opens every word at once (over a fade of
// the page's colour): the group is short, so it reads as one list.

import React from 'react';
import { defineSide, Rail, useRailOpen, type NavigationModel } from '../kit';

function MiddleSide({ model }: { model: NavigationModel }) {
  const { open, handlers } = useRailOpen();
  return <Rail model={model} open={open} center className="v10r-fade" {...handlers} />;
}

export default defineSide({ name: 'Środek', width: 64, folded: 64, selectors: true, Component: MiddleSide });
