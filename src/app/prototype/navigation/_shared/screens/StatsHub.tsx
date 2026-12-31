'use client';

// Statystyki's Przegląd (WP-91): Scena, the version the owner chose. Before the first game, StatsBefore
// shows what the earlier editions left behind.

import React from 'react';
import { useSeason } from '../context';
import { useBox } from '../pieces/basics';
import { hubOf } from './overview/data';
import { Scena } from './overview/Scena';

export function StatsHub() {
  const hub = hubOf(useSeason());
  const [ref, box] = useBox<HTMLDivElement>();
  return <div ref={ref} className="ov">{box.w > 0 && <Scena hub={hub} wide={box.w >= 1024} w={box.w} h={box.h} />}</div>;
}
export { StatsBefore } from './overview/Before';
