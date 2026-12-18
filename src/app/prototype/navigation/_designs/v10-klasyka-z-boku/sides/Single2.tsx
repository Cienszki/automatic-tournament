'use client';

// Side navigation 23, "Pojedyncza 2" (WP-75), the owner's choice (WP-79): the rail of rail.tsx in a
// 72 px column. The page carries its own selectors: Drużyny its teams, Tabela its stages,
// Statystyki its row of categories.

import React from 'react';
import type { NavigationModel, SideVariant } from '../../v9-klasyka';
import { Rail5 } from '../rail';

function Single2Side({ model }: { model: NavigationModel }) {
  return <Rail5 model={model} />;
}

const single2: SideVariant = { width: 72, Component: Single2Side };
export default single2;
