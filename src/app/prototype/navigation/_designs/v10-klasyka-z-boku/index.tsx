'use client';

// v10 Klasyka z boku: the pages of v9 Klasyka, its own content components, with the navigation in a
// column on the left instead of the top bar. The column is one of the variants in sides/, chosen by
// ?side=N (23 when not chosen); each draws the same navigation model. The phone is v9's.

import { useMemo } from 'react';
import { useNav } from '../../_shared/nav';
import { usePickerOptions, type PickerOption } from '../../_shared/picker';
import { Klasyka } from '../v9-klasyka';
import { DEFAULT_SIDE, SIDES } from './sides';
import './side.css';
import './rail.css';

export default function KlasykaZBoku() {
  const { choice, choose } = useNav();
  const n = SIDES[choice.side] ? choice.side : DEFAULT_SIDE;
  const options = useMemo<PickerOption[]>(() => [{
    label: 'Boczna nawigacja', value: String(n),
    values: Object.entries(SIDES).map(([k, v]) => ({ value: k, text: `${k} ${v.name}` })),
    pick: (v) => choose({ side: Number(v) }),
  }], [n, choose]);
  usePickerOptions(options);
  return <Klasyka layout="side" side={SIDES[n]} />;
}
