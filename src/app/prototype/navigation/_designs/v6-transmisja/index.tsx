'use client';

// v6 Transmisja: the tournament is always on air. Start is a programme a director plays by itself;
// every place is a scene named by its lower third; the ticker carries the headlines; going deeper is
// a close-up. The running order holds every scene.

import React from 'react';
import { DesignMessages } from '../../_shared/DesignMessages';
import { useNav } from '../../_shared/nav';
import { CardGameScreen } from '../../_shared/screens/CardScreens';
import { CasterScreen } from '../../_shared/screens/OtherScreens';
import { Frame } from './Frame';
import { pl } from './pl';
import './transmisja.css';

export default function Transmisja() {
  const { place } = useNav();
  return (
    <DesignMessages ns="v6" messages={pl}>
      {place.kind === 'card-game' ? <CardGameScreen /> : place.kind === 'caster' ? <CasterScreen /> : <Frame />}
    </DesignMessages>
  );
}
