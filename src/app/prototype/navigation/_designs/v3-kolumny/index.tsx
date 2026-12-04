'use client';

// v3 Kolumny: nothing is replaced; everything opens beside what you came from. Older columns narrow
// to spines; the whole row is the address. On a phone, one column at a time over a trail of names.

import React, { useEffect, useState } from 'react';
import { DesignMessages } from '../../_shared/DesignMessages';
import { usePickerCorner } from '../../_shared/picker';
import { CardGameScreen } from '../../_shared/screens/CardScreens';
import { CasterScreen } from '../../_shared/screens/OtherScreens';
import { useNav } from '../../_shared/nav';
import { Desktop } from './Desktop';
import { Phone } from './Phone';
import { pl } from './pl';
import { ColumnsProvider } from './state';
import './kolumny.css';

/** The window's width once it is known; null on the server and at the first paint. */
function useWidth(): number | null {
  const [w, setW] = useState<number | null>(null);
  useEffect(() => {
    const set = () => setW(window.innerWidth);
    set();
    window.addEventListener('resize', set);
    return () => window.removeEventListener('resize', set);
  }, []);
  return w;
}

function Frame() {
  const w = useWidth();
  const phone = w !== null && w < 700;
  usePickerCorner('top-right', 8, phone ? 8 : 7);
  if (w === null) return null;
  return <ColumnsProvider>{phone ? <Phone /> : <Desktop />}</ColumnsProvider>;
}

export default function Kolumny() {
  const { place } = useNav();
  return (
    <DesignMessages ns="v3" messages={pl}>
      {place.kind === 'card-game' ? <CardGameScreen /> : place.kind === 'caster' ? <CasterScreen /> : <Frame />}
    </DesignMessages>
  );
}
