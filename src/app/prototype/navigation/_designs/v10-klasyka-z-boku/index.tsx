'use client';

// v10 Klasyka z boku: the pages of v9 Klasyka, its own content components, with the navigation in a
// column on the left instead of the top bar. The column is one of the variants in sides/, chosen by
// ?side=N (23 when not chosen); each draws the same navigation model. The phone is v9's. The picker
// also chooses Drużyny's team selector (&teams=N) and Terminarz's layout (&sched=N), WP-76, and
// Start's next-match card (&moment=N), WP-77.

import { useMemo } from 'react';
import { useNav } from '../../_shared/nav';
import { usePickerOptions, type PickerOption } from '../../_shared/picker';
import { Klasyka } from '../v9-klasyka';
import { MOMENTS } from '../v9-klasyka/moment';
import { SCHEDULE_LAYOUTS } from '../v9-klasyka/ScheduleLayouts';
import { TEAM_SELECTORS } from '../v9-klasyka/TeamSelectors';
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
  }, {
    label: 'Wybór drużyny', value: String(TEAM_SELECTORS[choice.teams] ? choice.teams : 1),
    values: Object.entries(TEAM_SELECTORS).map(([k, v]) => ({ value: k, text: `${k} ${v}` })),
    pick: (v) => choose({ teams: Number(v) }),
  }, {
    label: 'Terminarz', value: String(SCHEDULE_LAYOUTS[choice.sched] ? choice.sched : 1),
    values: Object.entries(SCHEDULE_LAYOUTS).map(([k, v]) => ({ value: k, text: `${k} ${v}` })),
    pick: (v) => choose({ sched: Number(v) }),
  }, {
    // Start's next-match card: as it is (0) or one of the redesigns of WP-77.
    label: 'Karta meczu', value: String(MOMENTS[choice.moment] ? choice.moment : 0),
    values: [{ value: '0', text: '0 Obecna' }, ...Object.entries(MOMENTS).map(([k, v]) => ({ value: k, text: `${k} ${v.name}` }))],
    pick: (v) => choose({ moment: Number(v) }),
  }], [n, choice.teams, choice.sched, choice.moment, choose]);
  usePickerOptions(options);
  return <Klasyka layout="side" side={SIDES[n]} />;
}
