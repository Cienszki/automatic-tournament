'use client';

// An address that leads nowhere in this tournament at this moment: says so, and shows ways on.

import { useSeason } from '../context';
import { PlaceLink, useNav } from '../nav';
import { parentOf } from '../places';
import { nearest, titleOf } from '../season/resolve';
import { t } from '../text';
import { Screen, type ScreenProps } from './Screen';

export function NotFoundScreen(props: ScreenProps) {
  const season = useSeason();
  const { place } = useNav();
  const up = nearest(season, parentOf(place) ?? { kind: 'start' });
  return (
    <Screen {...props} heading={t('places.notFound')}>
      <div className="py-10 flex flex-col items-center gap-3 text-center">
        <PlaceLink to={up} className="py-2 text-lg font-bold underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{up.kind === 'start' ? t('places.start') : titleOf(season, up)}</PlaceLink>
        {up.kind !== 'start' && <PlaceLink to={{ kind: 'start' }} className="py-2 hover:underline underline-offset-4">{t('places.start')}</PlaceLink>}
      </div>
    </Screen>
  );
}
