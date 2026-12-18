'use client';

// Side navigation 23, "Pojedyncza 2" (WP-75): 15 "Pojedyncza" corrected (CLASSIC.md,
// "Round 5"). The rail never opens: only the hovered icon turns into its word, in its own place, in
// the type of 18 "Inicjały". 24 px icons in 48 px slots; Start is the organizer's logo (a trophy
// without one) and, on hover, the tournament's inline logo (its name without one), clickable all
// over; search at the bottom above the account; no live element.

import React from 'react';
import { defineSide, Rail5, type NavigationModel } from '../kit';

function Single2Side({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} className="v10r5-single" />;
}

export default defineSide({ name: 'Pojedyncza 2', width: 72, folded: 72, selectors: true, Component: Single2Side });
