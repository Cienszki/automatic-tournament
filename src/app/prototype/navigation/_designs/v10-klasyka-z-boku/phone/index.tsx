'use client';

// The phone's navigations of WP-89, in the picker's row "Telefon" (`&phone=N`, N from 1). Each is one
// file and its own idea; the owner plays them on a phone and chooses one, which WP-09h builds. Without
// `&phone` the frame keeps its own bars. The ideas are in docs/overhaul/prototypes/navigation/CLASSIC.md,
// "Phone, round 8 (WP-89)".

import React from 'react';
import { DesignMessages } from '../../../_shared/DesignMessages';
import { PHONE_KEYS, type PhoneKey } from '../../../_shared/types';
import type { PhoneBarProps, PhoneVariant } from '../../v9-klasyka';
import arkusz from './arkusz';
import kafelki from './kafelki';
import pasek from './pasek';
import pokretlo from './pokretlo';
import { pl } from './pl';
import zakladki from './zakladki';

/** A version's bars with the phone's own text (`useTranslations('phone')`). */
function withText(v: PhoneVariant): PhoneVariant {
  const wrap = (C: React.ComponentType<PhoneBarProps>) => {
    function Texted(props: PhoneBarProps) { return <DesignMessages ns="phone" messages={pl}><C {...props} /></DesignMessages>; }
    return Texted;
  };
  return { ...v, Top: v.Top && wrap(v.Top), Bottom: wrap(v.Bottom) };
}

/** One version per key of `PHONE_KEYS`, which sets their order in the picker and their numbers. */
const VERSIONS: Record<PhoneKey, PhoneVariant> = { pasek, arkusz, pokretlo, zakladki, kafelki };

export const PHONE_VERSIONS: readonly PhoneVariant[] = PHONE_KEYS.map((k) => withText(VERSIONS[k]));
