'use client';

// Side navigation 28, "Dekoder" (WP-75): as 23, but the word decodes from random signs, left to right, in
// about 150 ms, in a monospaced capital type with an accent cursor.

import React from 'react';
import { defineSide, Rail5, Scramble, type NavigationModel } from '../kit';

const decode = (label: string) => <Scramble text={label} />;

function DecodeSide({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-single v10r5-typed v10r5-decode" word={decode} />;
}

export default defineSide({ name: 'Dekoder', width: 72, folded: 72, selectors: true, Component: DecodeSide });
