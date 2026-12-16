'use client';

// v9 Klasyka: one calm, classic navigation. Five places that never move, a second row made of each
// place's own content, one small live element that knows what matters now. The spec is
// docs/overhaul/prototypes/navigation/CLASSIC.md.

import { DesignMessages } from '../../_shared/DesignMessages';
import { useNav } from '../../_shared/nav';
import { CardGameScreen } from '../../_shared/screens/CardScreens';
import { CasterScreen } from '../../_shared/screens/OtherScreens';
import { Frame } from './Frame';
import { pl } from './pl';
import './klasyka.css';

export default function Klasyka() {
  const { place } = useNav();
  return (
    <DesignMessages ns="v9" messages={pl}>
      {place.kind === 'card-game' ? <CardGameScreen /> : place.kind === 'caster' ? <CasterScreen /> : <Frame />}
    </DesignMessages>
  );
}
