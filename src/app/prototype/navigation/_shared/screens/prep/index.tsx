'use client';

import React from 'react';
import { useIsLight, useSeason } from '../../context';
import { teamColor } from '../../fixtures/crests';
import { Stage, usePrep, type S } from './base';
import { PrepFeed } from './feed';
import { Phone, Start } from './parts';
import { Ekran, Odprawa, Os, Pasy, Pulpit } from './versions';

const VERSIONS = [Odprawa, Pulpit, Pasy, Os, Ekran];

function Prep({ s, n }: { s: S; n: number }) {
  const dp = usePrep();
  const season = useSeason();
  const light = useIsLight();
  const color = (id: string | undefined) => { const x = id ? season.team(id) : null; const c = x ? teamColor(x) : 'var(--accent)'; return light ? `color-mix(in srgb, ${c} 78%, #000)` : c; };
  const middle = (text: React.ReactNode) => <p className="flex-1 grid place-items-center min-h-[40vh] text-[18px] text-center" style={{ color: 'var(--ink-muted)' }}>{text}</p>;
  if (dp.error && !dp.ctx) return middle(dp.error);
  if (dp.loading) return middle('Wczytuję drużyny…');
  if (!dp.teams.length) return middle('Ten turniej nie ma jeszcze drużyn.');
  if (!dp.us || !dp.them) return <Start h={s.h} w={s.w} phone={s.phone} color={color} />;
  if (s.phone) return <Phone />;
  const View = VERSIONS[n - 1] ?? Odprawa;
  return <View key={`${dp.us.id}${dp.them.id}`} w={s.w} h={s.h} color={color} />;
}
export function PrepPage({ pair, n }: { pair?: [string, string]; n: number }) {
  return <PrepFeed pair={pair}><Stage>{(s) => <Prep s={s} n={n} />}</Stage></PrepFeed>;
}
