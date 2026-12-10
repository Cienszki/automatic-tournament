'use client';

// The screen under the title, and the faint preview of a hovered word behind the list. Both are one
// keyed list, so a previewed screen that is then chosen stays mounted: the page is already there.

import React, { useDeferredValue, useRef } from 'react';
import { useNav } from '../../_shared/nav';
import { pathOf, samePlace, type Place } from '../../_shared/places';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { PlayerScreen } from '../../_shared/screens/TeamScreens';
import { ScheduleScreen } from '../../_shared/screens/ScheduleScreen';
import { useSeason } from '../../_shared/context';

export type Arrow = 'next' | 'prev' | null;

export function Stage({ place, preview, dim, arrow, previewStrength, compact }: { place: Place; preview: Place | null; dim: boolean; arrow: React.MutableRefObject<Arrow>; previewStrength: number; compact: boolean }) {
  const nav = useNav();
  // The frame shows the live match itself (beside the title); the schedule need not repeat it.
  const liveNow = !!useSeason().liveMatch;
  const shown = useDeferredValue(place);
  const seen = useRef(new Map<string, string>());
  const layers: { place: Place; role: 'page' | 'preview' }[] = [];
  if (shown.kind !== 'start') layers.push({ place: shown, role: 'page' });
  if (preview && preview.kind !== 'start' && !samePlace(preview, shown)) layers.push({ place: preview, role: 'preview' });

  const classOf = (key: string, role: string): string => {
    const kept = seen.current.get(key);
    if (kept !== undefined) return kept;
    const d = nav.direction;
    const cls = role === 'preview' ? '' : arrow.current === 'next' ? 'tt-in-next' : arrow.current === 'prev' ? 'tt-in-prev' : d === 'deeper' || d === 'forward' ? 'tt-in-deeper' : d === 'up' || d === 'back' ? 'tt-in-up' : d === 'first' ? '' : 'tt-in-across';
    seen.current.set(key, cls);
    return cls;
  };
  // Forget screens that are gone, so coming back animates again.
  const keys = new Set(layers.map((l) => pathOf(l.place)));
  for (const k of [...seen.current.keys()]) if (!keys.has(k)) seen.current.delete(k);

  return (
    <>
      {layers.map(({ place: p, role }) => {
        const key = pathOf(p);
        return (
          <div key={key} data-role={role} data-dim={role === 'page' && dim} aria-hidden={role === 'preview' || dim || undefined} {...((role === 'preview' || dim ? { inert: true } : {}) as React.HTMLAttributes<HTMLDivElement>)}
            className={`tt-layer absolute inset-0 ${classOf(key, role)}`} style={{ ['--preview' as string]: previewStrength }}>
            {p.kind === 'player' ? <PlayerScreen team={p.team} id={p.id} roster={false} density={compact ? 'compact' : 'normal'} />
              : p.kind === 'schedule' ? <ScheduleScreen unit={p.unit} live={!liveNow} title={false} density={compact ? 'compact' : 'normal'} />
                : <PlaceScreen place={p} title={false} density={compact ? 'compact' : 'normal'} />}
          </div>
        );
      })}
    </>
  );
}
