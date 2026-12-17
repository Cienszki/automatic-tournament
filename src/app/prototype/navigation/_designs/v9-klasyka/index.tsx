'use client';

// v9 Klasyka: one calm, classic navigation. The places never move, a second row is made of a place's
// own content, one small live element knows what matters now. The spec is
// docs/overhaul/prototypes/navigation/CLASSIC.md. v10 draws the same pages with a side column.

import { DesignMessages } from '../../_shared/DesignMessages';
import { useNav } from '../../_shared/nav';
import { CardGameScreen } from '../../_shared/screens/CardScreens';
import { CasterScreen } from '../../_shared/screens/OtherScreens';
import { Frame, type Layout, type SideVariant } from './Frame';
import { pl } from './pl';
import './klasyka.css';

export type { NavigationModel, NavEntry, NavItem } from './navigation';
export type { SideVariant } from './Frame';

/** The frame with its navigation on top (v9) or in a side column (v10). */
export function Klasyka({ layout = 'top', side }: { layout?: Layout; side?: SideVariant }) {
  const { place } = useNav();
  return (
    <DesignMessages ns="v9" messages={pl}>
      {place.kind === 'card-game' ? <CardGameScreen /> : place.kind === 'caster' ? <CasterScreen /> : <Frame layout={layout} side={side} />}
    </DesignMessages>
  );
}

export default function KlasykaTop() {
  return <Klasyka />;
}
