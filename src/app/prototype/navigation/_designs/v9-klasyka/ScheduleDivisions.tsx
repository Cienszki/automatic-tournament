'use client';

// A league's matchday on the poster (WP-90): every division side by side in the order of their tiers,
// each under its name in its own colour, its matches as two lines of type each. A division without a
// match that day keeps its place. What belongs to no division (a showmatch) stands under them.

import { useTranslations } from 'next-intl';
import React, { useRef } from 'react';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { groupColor } from '../../_shared/pieces/GroupTable';
import type { Unit } from '../../_shared/season/season';
import { posterTitle } from './SchedulePoster';
import { Fixture, useRoom } from './scheduleParts';

export function ScheduleDivisions({ unit }: { unit: Unit }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const ref = useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  const groups = [...season.world.groups].sort((a, b) => (a.tier ?? 99) - (b.tier ?? 99));
  const columns = groups.map((group) => ({ group, matches: unit.matches.filter((m) => m.groupId === group.id) }));
  const rest = unit.matches.filter((m) => !groups.some((g) => g.id === m.groupId));
  // A fixture is two lines and its facts (up to two rows of them) with a gap; the title and the heads take 150 px.
  const most = Math.max(1, ...columns.map((c) => c.matches.length)) + (rest.length ? 1.3 : 0);
  const size = Math.round(Math.max(26, Math.min(46, ((room.h - 150) / most - 56) / 2)));
  return (
    <div ref={ref} className="v9-poster flex-1 min-w-0 flex flex-col">
      <div className="v9-zoom w-full">
        <h1 data-screen-title tabIndex={-1} className="v9-poster-title font-logik-extended-bold uppercase leading-none text-center outline-none" style={{ color: 'var(--ink-title)' }}>
          <span className="sr-only">{unit.label}, </span>{posterTitle(season, unit)}
        </h1>
        <div className="v9-divs" style={{ '--n': columns.length } as React.CSSProperties}>
          {columns.map(({ group, matches }) => (
            <section key={group.id} className="v9-div" style={{ '--tier': groupColor(group, true) } as React.CSSProperties}>
              <PlaceLink to={group.place} className="v9-div-head">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {group.medalUrl && <img src={group.medalUrl} alt="" className="h-8 w-8 object-contain" />}
                <h2 className="font-logik-extended-bold uppercase">{group.name}</h2>
              </PlaceLink>
              {matches.map((m) => <Fixture key={m.id} m={m} size={size} day stage={false} tone={m.status === 'live' ? 'live' : undefined} />)}
              {!matches.length && <p className="pt-3 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('plakat.noMatches')}</p>}
            </section>
          ))}
        </div>
        {rest.length > 0 && <div className="v9-div-rest">{rest.map((m) => <Fixture key={m.id} m={m} size={size} day />)}</div>}
      </div>
    </div>
  );
}
