'use client';

// Drużyna kolejki's five slanted stripes, the family of Drużyny's band. Pointing at one opens it: the
// stripes lie one over another like cards, so opening only slides them (no width ever changes).

import React, { useMemo, useState } from 'react';
import { metric } from '@/features/stats/domain/metrics';
import { ROLE_LABEL } from '@/features/stats/domain/season';
import { useSeason } from '../../context';
import { teamColor } from '../../fixtures/crests';
import { useBox } from '../../pieces/basics';
import { t } from '../../text';
import type { SeriesEntry } from '@/features/stats/domain/season';
import { Big, Crest, Face, Figure, To, usePlaces, useWarmFigures } from './kit';

const DEG = 12;
const TAN = Math.tan((DEG * Math.PI) / 180);
const GAP = 5;
export interface Pick { role: string; entry: SeriesEntry }

/** The numbers an open stripe shows: the player's averages over the series. */
function numbersOf({ entry: e }: Pick): { label: string; value: string }[] {
  const avg = (key: 'kda' | 'gpm' | 'kills') => { const v = e.perfs.reduce((a, p) => a + metric(key).get(p), 0) / e.perfs.length; return !Number.isFinite(v) ? '–' : key === 'gpm' ? metric(key).fmt(v) : v.toFixed(1); };
  return [{ label: t('overview.kda'), value: avg('kda') }, { label: metric('kills').label.toLowerCase(), value: avg('kills') }, { label: metric('gpm').label.toLowerCase(), value: avg('gpm') }];
}

function Stripe({ pick, k, open, x, narrow, wide, H, enter }: { pick: Pick; k: number; open: boolean; x: number; narrow: number; wide: number; H: number; enter: () => void }) {
  const at = usePlaces();
  const season = useSeason();
  const r = { role: pick.role, player: pick.entry.player, value: pick.entry.avg };
  const hero = pick.entry.best.heroId;
  const lean = TAN * H;
  const team = season.team(r.player.team?.id);
  // Where a point of the stripe is on the upright layer, at a height from the bottom (0 to 1).
  const left = (up: number, inset: number) => lean * up + inset;
  const fig = H * 0.98;
  const photo = Math.min(narrow * 0.52, 108);
  const slide = (from: number, to: number) => ({ transform: `translateX(${open ? to : from}px)` });
  return (
    <To to={at.player(r.player)} onMouseEnter={enter} onFocus={enter} aria-label={r.player.name} className="ov-stripe" style={{ width: wide, zIndex: k, transform: `translateX(${x}px)`, ['--c' as string]: team ? teamColor(team) : 'var(--accent)' }}>
      <span className="absolute inset-y-0 block" style={{ left: -lean / 2, width: wide + lean, transform: `skewX(${DEG}deg)` }}>
        {/* The hero, close up in a closed stripe; an open one gives it the right half. */}
        {hero && <span className="ov-slide absolute top-0 block" style={{ left: 0, width: narrow, height: fig, ...slide(lean * 0.74, wide - narrow * 1.12 + lean * 0.62) }}><Figure heroId={hero} w={1080} face={[0.5, 0.27]} zoom={1.02} lead={open} /></span>}
        <span className="ov-stripe-veil" />
        <span className="ov-slide absolute block font-bold" style={{ top: 18, left: left(0.95, narrow < 130 ? 10 : 20), width: narrow - (narrow < 130 ? 18 : 30), textShadow: '0 1px 8px rgba(0,0,0,.8)' }}><Big text={ROLE_LABEL[r.role]} max={15} min={8} style={{ color: '#fff', fontFamily: 'inherit' }} /></span>
        <span className="ov-fold absolute block" data-off={open ? '' : undefined} style={{ bottom: 22, left: left(0.05, narrow < 130 ? 10 : 18), width: narrow - (narrow < 130 ? 20 : 30) }}>
          <Face p={r.player} size={photo} ring="rgba(255,255,255,.6)" className="ml-[14%]" />
          <span className="block mt-3"><Big text={r.value.toFixed(1)} max={Math.min(58, narrow * 0.27)} style={{ color: '#fff' }} className="!leading-none" /></span>
          <Big text={r.player.name} max={25} min={8} className="ov-name mt-1" style={{ color: '#fff' }} />
        </span>
        {/* Every line starts at the stripe's own slanted edge. */}
        <span className="ov-fold absolute flex flex-col items-start" data-off={open ? undefined : ''} style={{ bottom: 22, left: left(0.05, 24), width: wide * 0.66 }}>
          <span className="block" style={{ marginLeft: lean * 0.5 }}><Face p={r.player} size={Math.min(150, H * (H < 420 ? 0.16 : 0.24))} ring="#fff" /></span>
          <span className="block mt-3" style={{ marginLeft: lean * 0.39, width: wide * 0.66 - lean * 0.39 }}><Big text={r.player.name} max={Math.min(56, H * 0.1)} className="ov-name" style={{ color: '#fff' }} /></span>
          {team && <span className="flex items-center gap-2.5 mt-1" style={{ marginLeft: lean * 0.33 }}><Crest x={r.player.team} size={H < 380 ? 24 : 32} /><span className="text-[17px] font-bold leading-tight">{team.name}{pick.entry.opp && H >= 380 && <span className="block text-[14px] font-normal text-white/80">{pick.entry.result} {t('common.vs')} {pick.entry.opp.name}</span>}</span></span>}
          <span className="flex items-baseline gap-3 mt-2" style={{ marginLeft: lean * 0.16 }}><span className="font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: Math.min(112, H * 0.17) }}>{r.value.toFixed(1)}</span><span className="text-[15px] text-white/80 whitespace-nowrap">{t('overview.points')}</span></span>
          <span className="mt-3 flex gap-x-6">{numbersOf(pick).map((n) => <span key={n.label}><span className="block font-logik-extended-bold tabular-nums text-[21px] leading-tight">{n.value}</span><span className="block text-[13px] text-white/75 whitespace-nowrap">{n.label}</span></span>)}</span>
        </span>
      </span>
    </To>
  );
}

function PhoneStripe({ pick, top }: { pick: Pick; top: boolean }) {
  const at = usePlaces();
  const season = useSeason();
  const { role, entry: e } = pick;
  const team = season.team(e.player.team?.id);
  return (
    <To to={at.player(e.player)} className="ov-pstripe" style={{ height: top ? 210 : 148, ['--c' as string]: team ? teamColor(team) : 'var(--accent)' }}>
      <span className="absolute inset-y-0 right-0 w-[56%]"><Figure heroId={e.best.heroId} w={1080} face={[0.55, 0.36]} zoom={top ? 1.7 : 1.9} /></span>
      <span className="ov-pveil" />
      <span className="absolute inset-0 pl-4 flex items-center gap-4">
        <Face p={e.player} size={top ? 104 : 80} ring="rgba(255,255,255,.7)" />
        <span className="w-[46%]"><span className="block text-[13px] text-white/80">{ROLE_LABEL[role]}</span><Big text={e.player.name} max={top ? 28 : 21} style={{ color: '#fff' }} /><Big text={e.avg.toFixed(1)} max={top ? 54 : 36} style={{ color: '#fff' }} className="!leading-none" /></span>
      </span>
    </To>
  );
}

export function Stripes({ picks, phone }: { picks: Pick[]; phone?: boolean }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const best = useMemo(() => picks.reduce((a, p, i) => (p.entry.avg > picks[a].entry.avg ? i : a), 0), [picks]);
  const [on, setOn] = useState(best);
  useWarmFigures(picks.map((p) => p.entry.best.heroId), 1080);
  if (phone) return <div className="mt-4 flex flex-col gap-1.5">{picks.map((p, i) => <PhoneStripe key={p.role} pick={p} top={i === best} />)}</div>;
  const H = box.h;
  const lean = TAN * H;
  const room = box.w - lean - GAP * (picks.length - 1);
  // The open stripe is about two and a half closed ones, never too narrow for its numbers.
  const wide = Math.max(room * 0.385, Math.min(500, room * 0.45));
  const narrow = (room - wide) / Math.max(1, picks.length - 1);
  return (
    <div ref={ref} className="relative flex-1 min-h-0 mt-4">
      {H > 0 && (
        <div className="ov-stripes ov-fade" style={{ left: lean / 2, width: box.w - lean, transform: `skewX(-${DEG}deg)` }}>
          {picks.map((p, k) => <Stripe key={p.role} pick={p} k={k} open={k === on} x={k * (narrow + GAP) + (k > on ? wide - narrow : 0)} narrow={narrow} wide={Math.max(wide, narrow)} H={H} enter={() => setOn(k)} />)}
        </div>
      )}
    </div>
  );
}
