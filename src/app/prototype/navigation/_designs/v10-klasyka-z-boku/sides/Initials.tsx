'use client';

// Side navigation 18, "Inicjały" (WP-74): no icons. Folded, each place is its first letters in a
// display font ("Te", "Ta", "D"); on the rail the rest of each word appears after them, so the
// letters never move. The logo's mark becomes the inline logo.

import React, { useMemo } from 'react';
import { defineSide, initialsOf, Rail, railPlaces, useRailOpen, type NavigationModel } from '../kit';

function InitialsSide({ model }: { model: NavigationModel }) {
  const { open, handlers } = useRailOpen();
  const heads = useMemo(() => initialsOf(railPlaces(model).map((p) => p.label)), [model]);
  return (
    <Rail model={model} open={open} className="v10r-fade v10r-initials" {...handlers}
      slot={(p, i) => <span className="v10r-ini">{heads[i]}</span>}
      word={(p, i) => <span className="v10r-ini">{p.label.slice(heads[i].length)}</span>} />
  );
}

export default defineSide({ name: 'Inicjały', width: 64, folded: 64, selectors: true, Component: InitialsSide });
