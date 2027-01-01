'use client';

// What a point of the laboratory is, whatever its kind: a player, a team or a hero, with a name, a small
// picture, a place on the site and a value on every axis; and the words of the axes.

import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import type { Place } from '@/features/site';
import { LAB_AXES, labFormat, type LabAxis, type LabKind } from '../../../domain/lab';
import type { LabRow } from '../../../domain/views/lab';
import { useStatistic, useStats, useWords } from '../../stats-context';
import { Crest, Face, HeroIcon, usePlaces } from '../../kit/parts';

export interface Axis extends LabAxis { i: number; label: string; unitText: string; note: string; show: (v: number) => string }
export interface Thing { id: string; name: string; values: readonly number[]; place: Place | null; /** The hero that stands for it. */ hero: number; team?: string }

export function useAxes(kind: LabKind): Axis[] {
  const t = useWords();
  const s = useStatistic();
  const locale = useLocale();
  return useMemo(() => (LAB_AXES[kind] as readonly LabAxis[]).map(({ key, metric, unit, format, low }, i) => {
    const plain = labFormat(format, locale);
    return {
      key, metric, unit, format, low, i, label: metric ? s(`name.${metric}`) : t(`lab.axis.${key}`), unitText: t(`lab.unit.${unit}`),
      note: metric && kind === 'players' ? s(`note.${metric}`) : t(`lab.note.${kind}.${key}`), show: format === 'thousands' ? (v) => t('thousands', { n: plain(v) }) : plain,
    };
  }), [kind, t, s, locale]);
}

export function useThings(kind: LabKind, rows: readonly LabRow[]): Thing[] {
  const { person, club, hero } = useStats();
  const at = usePlaces();
  return rows.map(([id, ...values]) => {
    const [p, c] = [kind === 'players' ? person(id) : undefined, kind === 'teams' ? club(id) : undefined];
    return { id, values, name: p?.name ?? c?.name ?? hero(Number(id)), place: p ? at.player(id) : c ? at.team(id) : null, hero: p?.hero ?? c?.hero ?? (Number(id) || 0), team: club(p?.team)?.name };
  });
}

/** Its face, crest or icon. */
export function Token({ thing, kind, size, ring }: { thing: Thing; kind: LabKind; size: number | string; ring?: string }) {
  const { person, club } = useStats();
  if (kind === 'players') return <Face person={person(thing.id)} size={size} ring={ring} />;
  if (kind === 'teams') return <Crest club={club(thing.id)} size={typeof size === 'number' ? size * 1.15 : `calc(${size} * 1.15)`} />;
  return <HeroIcon hero={thing.hero} size={size} />;
}
