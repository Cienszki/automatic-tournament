'use client';

// v10 Klasyka z boku: the pages of v9 Klasyka, its own content components, with the navigation in a
// column on the left (side navigation 23, sides/Single2.tsx). The phone is v9's. Drużyny chooses its
// team with the stripes of "Pasy", Terminarz shows a round as the "Plakat" poster, and Start's
// next-match card is "Typografia": the owner's choice (WP-79, docs/overhaul/prototypes/navigation/CLASSIC.md).

import { Klasyka } from '../v9-klasyka';
import single2 from './sides/Single2';
import './rail.css';

export default function KlasykaZBoku() {
  return <Klasyka side={single2} />;
}
