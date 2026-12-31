'use client';

// Scena's first stage, Rankingi: one position at a time (and the teams), its best player with the hero they
// play most and the next ones under them. It turns by itself and on hover, as Rekordy does.

import React from 'react';
import { ROLE_LABEL } from '@/features/stats/domain/season';
import { t } from '../../text';
import { TEAMS, type Ranks } from './data';
import { Big, Crest, Face, Figure, heroName, Kicker, MARK, MUTED, StageHead, statsPage, To, Turns, usePlaces, useTurn, useWarmFigures } from './kit';
import type { StageProps } from './StagesPeople';

type Row = Ranks['rows'][number];

const nameOf = (r: Row) => (r.player ?? r.team)?.name ?? '';
const titleOf = (key: string) => (key === TEAMS ? t('places.teams') : ROLE_LABEL[key]);
const Photo = ({ r, size, ring }: { r: Row; size: number; ring?: string }) => (r.team ? <Crest x={r.team} size={size} /> : <Face p={r.player} size={size} ring={ring} />);
const Head = ({ phone }: { phone?: boolean }) => <StageHead to={phone ? undefined : statsPage('rankingi')} link={t('overview.to.rankingi')}><Kicker>{t('overview.perGame')}</Kicker></StageHead>;
function useTo() {
  const at = usePlaces();
  return (r: Row) => (r.team ? at.team(r.team) : at.player(r.player));
}

/** One of the next in a position: place, face, name, points. */
function Next({ r, place, h, to }: { r: Row; place: number; h: number; to: ReturnType<typeof useTo> }) {
  return (
    <li style={{ borderTop: '1px solid var(--line)' }}>
      <To to={to(r)} className="flex items-center gap-2.5" style={{ height: h }}>
        <span className="w-5 text-[14px] tabular-nums shrink-0" style={MUTED}>{place}.</span>
        <span className="shrink-0 grid place-items-center" style={{ width: Math.min(34, h - 8) }}><Photo r={r} size={Math.min(34, h - 8)} /></span>
        <span className="flex-1 min-w-0"><Big text={nameOf(r)} max={16} min={9} className="ov-name" style={{ color: 'var(--ink)' }} /></span>
        <span className="font-logik-extended-bold text-[16px] tabular-nums shrink-0">{r.value.toFixed(1)}</span>
      </To>
    </li>
  );
}

export function Rankingi({ hub, size, held, phone }: StageProps) {
  const to = useTo();
  const list = hub.ranks;
  const [i, pick] = useTurn('ranking', list.length, 5000, held);
  const heroOf = (r: Row) => r.player?.heroes.find((h) => h.heroId)?.heroId ?? 0;
  useWarmFigures(list.map((g) => heroOf(g.rows[0])), 1080);
  const g = list[i];
  const [top, ...rest] = g.rows;
  const hero = heroOf(top);
  const low = size.h < 560;
  const row = low ? 32 : 40;
  const next = rest.slice(0, phone ? 3 : low ? 2 : 4);
  return (
    <>
      <div key={`f${g.key}`} className="ov-side absolute" style={phone ? { right: -40, top: 24, width: '62%', height: 260 } : { right: size.w > size.h * 2.4 ? '4%' : '-3%', top: '6%', bottom: 78, width: '52%' }}>
        {top.team
          ? <span className="absolute inset-0 grid place-items-center"><Crest x={top.team} size={phone ? 150 : Math.min(size.h * 0.52, size.w * 0.34)} /></span>
          : <><span className="ov-floor" style={{ left: '14%', right: '14%', bottom: -14, height: 40 }} /><Figure heroId={hero} className="ov-shade" /></>}
      </div>
      <Head phone={phone} />
      <div className="relative flex flex-col justify-center" style={{ width: phone ? '100%' : size.w * 0.5, flex: phone ? undefined : '1 1 0', minHeight: phone ? 440 : 0 }}>
        <div key={g.key} className="ov-up">
          <Big text={titleOf(g.key)} max={phone ? 24 : Math.min(size.h * 0.06, 42)} min={14} />
          <Big text={top.value.toFixed(1)} max={phone ? 92 : Math.min(size.h * 0.3, 220)} className="!leading-[0.98]" style={{ ...MARK, marginLeft: '-0.03em' }} />
          <To to={to(top)} className="mt-2 flex items-center gap-4" style={{ maxWidth: phone ? '74%' : 560 }}>
            {!top.team && <Face p={top.player} size={phone ? 68 : Math.min(104, size.h * 0.15)} />}
            <span className="min-w-0 flex-1">
              <Big text={nameOf(top)} max={phone ? 26 : 42} className="ov-name" />
              {top.player && <span className="block text-[15px] leading-snug">{top.player.team?.name}{hero > 0 && <span className="block" style={MUTED}>{t('overview.plays', { hero: heroName(hero) })}</span>}</span>}
            </span>
          </To>
          <ol className={low ? 'mt-3' : 'mt-6'} style={{ maxWidth: phone ? undefined : 460 }}>{next.map((r, k) => <Next key={r.id} r={r} place={k + 2} h={row} to={to} />)}</ol>
        </div>
      </div>
      <Turns items={list.map((x) => ({ key: x.key, label: titleOf(x.key), value: x.rows[0].value.toFixed(1) }))} on={i} pick={pick} className={phone ? 'mt-2' : 'relative'} />
    </>
  );
}
