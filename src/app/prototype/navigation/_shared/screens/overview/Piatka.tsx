'use client';

// Version 2, "Piątka": the best player of each position as five full-height slanted stripes, the
// family of Drużyny's band. Pointing at one opens it: the stripes lie one over another like cards, so
// opening only slides them (no width ever changes). The other topics stand in one row under them.

import React, { useMemo, useState } from 'react';
import { PAGE_BY_ID, pageTitle } from '@/components/stats-hub/catalog';
import { metric } from '@/features/stats/domain/metrics';
import { ROLE_LABEL } from '@/features/stats/domain/season';
import { cn } from '@/lib/utils';
import { useSeason } from '../../context';
import { teamColor } from '../../fixtures/crests';
import { PlaceLink } from '../../nav';
import { FitText, useBox } from '../../pieces/basics';
import { t } from '../../text';
import { Band } from './Band';
import type { Hub } from './data';
import { Big, Crest, Face, Figure, HEAD, MUTED, statsPage, To, usePlaces } from './kit';
import { bestOfTopic, TOPICS } from './Scena';

const DEG = 12;
const TAN = Math.tan((DEG * Math.PI) / 180);
const GAP = 5;
type Best = Hub['d']['rankings']['roles'][number];

/** A different hero for every stripe: the best player keeps their most played one, the others take their next free one. */
function heroesOf(roles: Best[]): Map<Best, number | undefined> {
  const taken = new Set<number>();
  return new Map([...roles].sort((a, b) => b.value - a.value).map((r) => {
    const own = r.player.heroes.map((h) => h.heroId).filter(Boolean);
    const id = own.find((h) => !taken.has(h)) ?? own[0];
    if (id) taken.add(id);
    return [r, id] as const;
  }));
}

/** The numbers an open stripe shows. */
function numbersOf({ player: p }: Best): { label: string; value: string }[] {
  const avg = (key: 'kda' | 'gpm' | 'kills') => { const v = p.agg[key].avg; return v === null ? '–' : key === 'gpm' ? metric(key).fmt(v) : v.toFixed(1); };
  return [
    { label: t('overview.won'), value: `${p.wins}:${p.losses}` }, { label: t('overview.kda'), value: avg('kda') },
    { label: metric('kills').label.toLowerCase(), value: avg('kills') }, { label: metric('gpm').label.toLowerCase(), value: avg('gpm') },
  ];
}

function Stripe({ r, hero, k, open, x, narrow, wide, H, enter }: { r: Best; hero?: number; k: number; open: boolean; x: number; narrow: number; wide: number; H: number; enter: () => void }) {
  const at = usePlaces();
  const season = useSeason();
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
        {hero && <span className="ov-slide absolute top-0 block" style={{ left: 0, width: narrow, height: fig, ...slide(lean * 0.74, wide - narrow * 1.12 + lean * 0.62) }}><Figure heroId={hero} w={1080} face={[0.5, 0.27]} zoom={1.02} /></span>}
        <span className="ov-stripe-veil" />
        <span className="ov-slide absolute block text-[15px] font-bold" style={{ top: 18, left: left(0.95, 20), textShadow: '0 1px 8px rgba(0,0,0,.8)' }}>{ROLE_LABEL[r.role]}</span>
        <span className="ov-fold absolute block" data-off={open ? '' : undefined} style={{ bottom: 22, left: left(0.05, 18), width: narrow - 30 }}>
          <Face p={r.player} size={photo} ring="rgba(255,255,255,.6)" className="ml-[14%]" />
          <span className="block mt-3"><Big text={r.value.toFixed(1)} max={Math.min(58, narrow * 0.27)} style={{ color: '#fff' }} className="!leading-none" /></span>
          <Big text={r.player.name} max={25} className="ov-name mt-1" style={{ color: '#fff' }} />
        </span>
        {/* Every line starts at the stripe's own slanted edge. */}
        <span className="ov-fold absolute flex flex-col items-start" data-off={open ? undefined : ''} style={{ bottom: 22, left: left(0.05, 24), width: wide * 0.66 }}>
          <span className="block" style={{ marginLeft: lean * 0.5 }}><Face p={r.player} size={Math.min(150, H * (H < 420 ? 0.17 : 0.24))} ring="#fff" /></span>
          <span className="block mt-3" style={{ marginLeft: lean * 0.39, width: wide * 0.66 - lean * 0.39 }}><Big text={r.player.name} max={Math.min(56, H * 0.1)} className="ov-name" style={{ color: '#fff' }} /></span>
          {team && <span className="flex items-center gap-2.5 mt-1" style={{ marginLeft: lean * 0.33 }}><Crest x={r.player.team} size={32} /><span className="text-[17px] font-bold leading-tight">{team.name}</span></span>}
          <span className="flex items-baseline gap-3 mt-2" style={{ marginLeft: lean * 0.16 }}><span className="font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: Math.min(112, H * 0.17) }}>{r.value.toFixed(1)}</span><span className="text-[15px] text-white/80 whitespace-nowrap">{t('overview.points')}</span></span>
          <span className="mt-3 flex gap-x-6">{numbersOf(r).map((n) => <span key={n.label}><span className="block font-logik-extended-bold tabular-nums text-[21px] leading-tight">{n.value}</span><span className="block text-[13px] text-white/75 whitespace-nowrap">{n.label}</span></span>)}</span>
        </span>
      </span>
    </To>
  );
}

function Stripes({ hub }: { hub: Hub }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const roles = hub.d.rankings.roles;
  const best = useMemo(() => roles.reduce((a, r, i) => (r.value > roles[a].value ? i : a), 0), [roles]);
  const heroes = useMemo(() => heroesOf(roles), [roles]);
  const [on, setOn] = useState(best);
  const H = box.h;
  const lean = TAN * H;
  const room = box.w - lean - GAP * (roles.length - 1);
  // The open stripe is about two and a half closed ones, never too narrow for its numbers.
  const wide = Math.max(room * 0.385, Math.min(520, room * 0.46));
  const narrow = (room - wide) / Math.max(1, roles.length - 1);
  return (
    <div ref={ref} className="relative flex-1 min-h-0">
      {H > 0 && (
        <div className="ov-stripes ov-fade" style={{ left: lean / 2, width: box.w - lean, transform: `skewX(-${DEG}deg)` }}>
          {roles.map((r, k) => <Stripe key={r.role} r={r} hero={heroes.get(r)} k={k} open={k === on} x={k * (narrow + GAP) + (k > on ? wide - narrow : 0)} narrow={narrow} wide={Math.max(wide, narrow)} H={H} enter={() => setOn(k)} />)}
        </div>
      )}
    </div>
  );
}

/** The other topics, each with its best number, in one row. */
export function TopicRow({ hub, phone }: { hub: Hub; phone?: boolean }) {
  const season = useSeason();
  return (
    <ul className={cn('ov-row', phone && 'ov-row-phone')}>
      {TOPICS.map((id) => {
        const b = bestOfTopic(id, hub, 40);
        return (
          <li key={id} className="min-w-0">
            <PlaceLink to={statsPage(id)} className="ov-to h-full flex items-center gap-3">
              <span className="w-10 h-10 grid place-items-center shrink-0">{b.face}</span>
              <span className="min-w-0 flex-1">
                <FitText text={pageTitle(PAGE_BY_ID.get(id)!, season.format)} max={15} min={9} className="ov-name font-logik-extended-bold" style={HEAD} />
                <Big text={b.value} max={24} className="!leading-[1.1]" />
                <span className="block text-[12.5px] leading-tight" style={MUTED}>{[b.of, b.line].filter(Boolean).join(', ')}</span>
              </span>
            </PlaceLink>
          </li>
        );
      })}
    </ul>
  );
}

function PhoneStripe({ r, hero, top }: { r: Best; hero?: number; top: boolean }) {
  const at = usePlaces();
  const season = useSeason();
  const team = season.team(r.player.team?.id);
  return (
    <To to={at.player(r.player)} className="ov-pstripe" style={{ height: top ? 210 : 148, ['--c' as string]: team ? teamColor(team) : 'var(--accent)' }}>
      {hero && <span className="absolute inset-y-0 right-0 w-[56%]"><Figure heroId={hero} w={1080} face={[0.55, 0.36]} zoom={top ? 1.7 : 1.9} /></span>}
      <span className="ov-pveil" />
      <span className="absolute inset-0 pl-4 flex items-center gap-4">
        <Face p={r.player} size={top ? 104 : 80} ring="rgba(255,255,255,.7)" />
        <span className="w-[46%]"><span className="block text-[13px] text-white/80">{ROLE_LABEL[r.role]}</span><Big text={r.player.name} max={top ? 28 : 21} style={{ color: '#fff' }} /><Big text={r.value.toFixed(1)} max={top ? 54 : 36} style={{ color: '#fff' }} className="!leading-none" /></span>
      </span>
    </To>
  );
}

export function Piatka({ hub, wide, h }: { hub: Hub; wide: boolean; h: number }) {
  if (!wide) {
    const heroes = heroesOf(hub.d.rankings.roles);
    const best = Math.max(...hub.d.rankings.roles.map((r) => r.value));
    return <div className="flex flex-col gap-10 pt-5"><div className="flex flex-col gap-1.5">{hub.d.rankings.roles.map((r) => <PhoneStripe key={r.role} r={r} hero={heroes.get(r)} top={r.value === best} />)}</div><TopicRow hub={hub} phone /><Band hub={hub} phone /></div>;
  }
  return (
    <>
      <div className="flex-1 min-h-0 flex flex-col pt-5 pb-3"><Stripes hub={hub} /></div>
      <TopicRow hub={hub} />
      <Band hub={hub} low={h < 800} />
    </>
  );
}
