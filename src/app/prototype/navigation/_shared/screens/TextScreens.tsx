'use client';

// The privacy policy; the rules are in RulesScreen.tsx and the prizes in PrizesScreen.tsx.

import React from 'react';
import { PrivacyPolicy } from '@/features/content/view-privacy';
import { t } from '../text';
import { Screen, type ScreenProps } from './Screen';

export { answer, numbered } from '../season/rules';
export { PrizesScreen } from './PrizesScreen';
export { RulesScreen } from './RulesScreen';

export function PrivacyScreen(props: ScreenProps) {
  return <Screen {...props} heading={t('places.privacy')}><div className="nav-privacy pv mx-auto"><PrivacyPolicy /></div></Screen>;
}
