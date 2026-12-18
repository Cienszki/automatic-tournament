'use client';

// Side navigation 25, "Litery" (WP-75): as 23, but the word's letters rise into place one after another,
// 7 ms apart, in a wide black capital type (Logik Wide Black).

import React from 'react';
import { defineSide, lettersOf, Rail5, type NavigationModel } from '../kit';

function LettersSide({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-single v10r5-typed v10r5-letters" word={lettersOf} />;
}

export default defineSide({ name: 'Litery', width: 72, folded: 72, selectors: true, Component: LettersSide });
