'use client';

// The privacy policy; the rules are in RulesScreen.tsx and the prizes in PrizesScreen.tsx.

import dynamic from 'next/dynamic';
import React from 'react';
import { t } from '../text';
import { Screen, type ScreenProps } from './Screen';

export { answer, numbered } from '../season/rules';
export { PrizesScreen } from './PrizesScreen';
export { RulesScreen } from './RulesScreen';

// The live page, whose text is written into its file; its boxes are taken off (shared.css, .nav-privacy).
const Privacy = dynamic(() => import('@/app/[tournamentSlug]/(legacy)/privacy/page'));
export function PrivacyScreen(props: ScreenProps) {
  return <Screen {...props} heading={t('places.privacy')}><div className="nav-privacy pv mx-auto"><Privacy /></div></Screen>;
}
