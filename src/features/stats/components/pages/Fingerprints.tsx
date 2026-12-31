'use client';

// Odciski drużyn ("Koło"): a team's twelve traits as a wheel in its colour, and in words what it does
// best and worst.

import { useState } from 'react';
import { fmtClock } from '../../domain/metrics';
import type { Fingerprint, FingerprintsView, TraitKey, TraitOf } from '../../domain/views/fingerprints';
import { useNumbers, useStats, useWords, vars } from '../stats-context';
import { useClub } from '../use-choice';
import { TeamPick } from '../kit/Fan';
import { Slim, StatsPage, Wide } from '../kit/form';
import { Crest, Fit, H, Num, percent, Stand, To, usePlaces } from '../kit/parts';
import './fingerprints.css';

/** The wheel in units of its own radius: the hole in the middle. */
const HOLE = 0.3;

function useShow() {
  const { one, whole } = useNumbers();
  return ({ key, value }: TraitOf): string => {
    if (value === null) return '–';
    const as: Partial<Record<TraitKey, string>> = { damage: `${(value / 1000).toFixed(1)}k`, sieges: `${(value / 1000).toFixed(1)}k`, healing: `${(value / 1000).toFixed(1)}k`, firstBlood: percent(value), winTime: fmtClock(value), gold: whole(value), wards: whole(value) };
    return as[key] ?? one(value);
  };
}

export function Fingerprints({ view }: { view: FingerprintsView }) {
  const t = useWords();
  const at = usePlaces();
  const [club, pick] = useClub(view.first);
  const [hot, setHot] = useState<TraitKey | null>(null);
  const data = view.teams[club.id];
  if (!data) return <StatsPage>{null}</StatsPage>;
  const sides = [[`${data.wins}:${data.losses}`, t('gamesWord')], [data.radiant.join(':'), t('asRadiant')], [data.dire.join(':'), t('asDire')]] as const;
  const list = [...data.traits].sort((a, b) => b.share - a.share);
  return (
    <StatsPage>
      <div className="fing-pick"><TeamPick on={club.id} pick={pick} h="var(--pick)" /></div>
      <div key={club.id} className="fing">
        <Wide><Wheel {...{ id: club.id, traits: data.traits, hot, setHot }} /></Wide>
        <Slim><Wheel {...{ id: club.id, traits: data.traits, hot, setHot }} slim /></Slim>
        <div className="fing-side">
          <To to={at.team(club.id)} className="fing-name"><span className="fing-big"><Fit text={club.name} max="1em" min={18} className="stat-name" /></span><Wide><Stand hero={club.hero} w="34cqh" h="30cqh" /></Wide></To>
          <div className="fing-nums">{sides.map(([v, label]) => <Num key={label} v={v} label={label} max={36} />)}</div>
          <div className="fing-facts">
            <Facts title={t('fingerprints.best')} rows={list.slice(0, 4)} setHot={setHot} />
            <Facts title={t('fingerprints.worst')} rows={list.slice(-4).reverse()} setHot={setHot} />
          </div>
        </div>
      </div>
    </StatsPage>
  );
}

function Facts({ title, rows, setHot }: { title: string; rows: TraitOf[]; setHot: (key: TraitKey | null) => void }) {
  const t = useWords();
  const show = useShow();
  return (
    <div className="min-w-0">
      <H>{title}</H>
      <ul>{rows.map((x) => (
        <li key={x.key} className="stat-li fing-fact" onMouseEnter={() => setHot(x.key)} onMouseLeave={() => setHot(null)}>
          <b className="fing-place font-logik-extended-bold">{t('placeShort', { place: x.place })}</b><span className="flex-1">{t(`fingerprints.trait.${x.key}`)}</span><span className="tabular-nums">{show(x)}</span>
        </li>
      ))}</ul>
    </div>
  );
}

const point = (angle: number, r: number) => `${(Math.cos(angle) * r).toFixed(4)} ${(Math.sin(angle) * r).toFixed(4)}`;

function Wheel({ id, traits, hot, setHot, slim }: { id: string; traits: Fingerprint['traits']; hot: TraitKey | null; setHot: (key: TraitKey | null) => void; slim?: boolean }) {
  const t = useWords();
  const { club } = useStats();
  const show = useShow();
  const step = (Math.PI * 2) / traits.length;
  const slice = (i: number, r: number) => { const [a, b] = [i * step - Math.PI / 2 + 0.02, (i + 1) * step - Math.PI / 2 - 0.02]; return `M${point(a, HOLE)}L${point(a, r)}A${r} ${r} 0 0 1 ${point(b, r)}L${point(b, HOLE)}A${HOLE} ${HOLE} 0 0 0 ${point(a, HOLE)}Z`; };
  const told = traits.find((x) => x.key === hot);
  return (
    <div className="wheel stat-pop" data-slim={slim ? '' : undefined} style={vars({ '--c': club(id)?.color })}>
      <div className="wheel-in">
        <svg aria-hidden viewBox="-1 -1 2 2" onMouseLeave={() => setHot(null)}>
          {[0.33, 0.66, 1].map((k) => <circle key={k} r={HOLE + (1 - HOLE) * k} vectorEffect="non-scaling-stroke" />)}
          {traits.map((x, i) => (
            <g key={x.key} onMouseEnter={() => setHot(x.key)}>
              <path d={slice(i, 1)} fill="transparent" />
              <path d={slice(i, HOLE + (1 - HOLE) * Math.max(0.05, x.share))} className="wheel-slice" style={{ opacity: hot === null || hot === x.key ? 0.45 + x.share * 0.55 : 0.2 }} />
            </g>
          ))}
        </svg>
        {traits.map((x, i) => {
          const angle = (i + 0.5) * step - Math.PI / 2;
          const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
          const side = Math.abs(cos) < 0.3 ? -50 : cos > 0 ? 0 : -100;
          return <span key={x.key} className="wheel-word" data-on={hot === x.key ? '' : undefined} style={{ left: `calc(50% + ${cos.toFixed(4)} * (50% + 14px))`, top: `calc(50% + ${sin.toFixed(4)} * (50% + 14px))`, transform: `translate(${side}%, -50%)`, textAlign: side ? (side < -50 ? 'right' : 'center') : 'left' }}>{t(`fingerprints.trait.${x.key}`)}</span>;
        })}
        <span className="wheel-mid">{told ? <b className="font-logik-extended-bold">{show(told)}</b> : <Crest club={club(id)} size="20cqw" />}</span>
      </div>
    </div>
  );
}
