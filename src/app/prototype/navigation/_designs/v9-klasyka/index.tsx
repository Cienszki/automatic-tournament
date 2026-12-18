'use client';

// Klasyka: the frame and the pages that v10 Klasyka z boku draws (the only design left, WP-79). It
// began as v9, with its navigation in a top bar; v10 drew the same pages with a side column, and the
// owner chose v10, so the top bar is gone. The places never move, a page carries its own selectors,
// and one small element knows what matters now. The spec is docs/overhaul/prototypes/navigation/CLASSIC.md.

import { DesignMessages } from '../../_shared/DesignMessages';
import { useNav } from '../../_shared/nav';
import { CardGameScreen } from '../../_shared/screens/CardScreens';
import { CasterScreen } from '../../_shared/screens/OtherScreens';
import { Frame, type SideVariant } from './Frame';
import { pl } from './pl';
import './klasyka.css';

export type { NavigationModel, NavEntry } from './navigation';
export type { SideVariant } from './Frame';

/** The frame with its navigation in a side column on a computer, and the phone's bars. */
export function Klasyka({ side }: { side: SideVariant }) {
  const { place } = useNav();
  return (
    <DesignMessages ns="v9" messages={pl}>
      {place.kind === 'card-game' ? <CardGameScreen /> : place.kind === 'caster' ? <CasterScreen /> : <Frame side={side} />}
    </DesignMessages>
  );
}
