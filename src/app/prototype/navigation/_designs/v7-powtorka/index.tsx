'use client';

// Skeleton: every place through the shared screen; the design is built on top of it.

import { DesignMessages } from '../../_shared/DesignMessages';
import { useEscapeUp, useFocusOnMove, useNav } from '../../_shared/nav';
import { usePickerCorner } from '../../_shared/picker';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { pl } from './pl';

export default function Powtorka() {
  const { place } = useNav();
  const ref = useFocusOnMove<HTMLElement>();
  useEscapeUp();
  usePickerCorner('bottom-right');
  return (
    <DesignMessages ns="v7" messages={pl}>
      <main ref={ref} className="h-dvh min-h-0"><PlaceScreen place={place} /></main>
    </DesignMessages>
  );
}
