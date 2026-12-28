'use client';

// The prizes and the privacy policy; the rules are in RulesScreen.tsx.

import dynamic from 'next/dynamic';
import React from 'react';
import { useTournament } from '@/context/TournamentContext';
import { useSeason } from '../context';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { Screen, type ScreenProps } from './Screen';

export { answer, numbered } from '../season/rules';
export { RulesScreen } from './RulesScreen';

export function PrizesScreen(props: ScreenProps) {
  const season = useSeason();
  const { tournament } = useTournament();
  if (!season.has.prizes) return <NotFoundScreen {...props} />;
  const { prizes } = season.world.bundle;
  const image = tournament?.prizesDisplayMode === 'image' ? tournament.prizesImageUrl : undefined;
  return (
    <Screen {...props} heading={t('places.prizes')}>
      {/* A wide graphic stays readable on a narrow pane: it keeps its size there and is swiped sideways. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image ? <div className="overflow-x-auto nav-scroll -mx-[var(--site-gutter)] px-[var(--site-gutter)] sm:mx-0 sm:px-0"><img src={image} alt={[...prizes.map((p) => `${p.category} ${p.details ?? p.description}`)].join(', ') || t('places.prizes')} className="mx-auto w-[760px] max-w-none sm:w-full sm:max-w-[1100px] object-contain" /></div>
        : <ul className="mx-auto max-w-3xl">{prizes.map((p) => <li key={p.id} className="flex flex-wrap justify-between gap-4 py-4" style={{ borderBottom: '1px solid var(--line)' }}><span className="font-logik-extended-bold text-xl" style={{ color: 'var(--ink-heading)' }}>{p.category}</span><span>{[p.description, p.details].filter(Boolean).join(', ')}</span></li>)}</ul>}
    </Screen>
  );
}

// The live page, whose text is written into its file; its boxes are taken off (shared.css, .nav-privacy).
const Privacy = dynamic(() => import('@/app/[tournamentSlug]/(legacy)/privacy/page'));
export function PrivacyScreen(props: ScreenProps) {
  return <Screen {...props} heading={t('places.privacy')}><div className="nav-privacy mx-auto max-w-3xl"><Privacy /></div></Screen>;
}
