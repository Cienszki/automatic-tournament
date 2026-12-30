'use client';

// Statystyki's Przegląd (WP-91), in three versions the owner chooses from in the picker ("Przegląd",
// `&x-stats=N`): Scena, Piątka and Kolejka, each in its own file under overview/. Before the first
// game, StatsBefore shows what the earlier editions left behind.

import React from 'react';
import { useSeason } from '../context';
import { useVariant } from '../picker';
import { useBox } from '../pieces/basics';
import { hubOf } from './overview/data';
import { Kolejka } from './overview/Kolejka';
import { Piatka } from './overview/Piatka';
import { Scena } from './overview/Scena';

const VERSIONS = [Scena, Piatka, Kolejka];

export function StatsHub() {
  const hub = hubOf(useSeason());
  const n = useVariant('stats', 'Przegląd', ['Scena', 'Piątka', 'Kolejka']);
  const [ref, box] = useBox<HTMLDivElement>();
  const Version = VERSIONS[n - 1];
  return <div ref={ref} className="ov">{box.w > 0 && <Version hub={hub} wide={box.w >= 1024} h={box.h} />}</div>;
}
export { StatsBefore } from './overview/Before';
