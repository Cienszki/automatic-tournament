'use client';

// Side navigation 26, "Ostrość" (WP-75): as 23, but the icon blurs away while the word comes into focus out
// of a blur, its letters closing up from a wide tracking, in a large, light serif display.

import React from 'react';
import { defineSide, Rail5, type NavigationModel } from '../kit';

function FocusSide({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-single v10r5-typed v10r5-blur" />;
}

export default defineSide({ name: 'Ostrość', width: 72, folded: 72, selectors: true, Component: FocusSide });
