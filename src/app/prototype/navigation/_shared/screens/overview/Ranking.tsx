'use client';

// Scena's first stage, Rankingi: the best of each position and the best team, in five versions the owner
// chooses from in the picker ("Rankingi", `&x-ranking=N`): Pozycja (one position at a time, as Rekordy),
// Kolumny (every position's first players), Skala (everybody on one scale), Portrety, Najlepszy.

import React, { useState } from 'react';
import { ROLE_LABEL } from '@/features/stats/domain/season';
import { t } from '../../text';
import { TEAMS, type Hub, type Ranks } from './data';
import { Big, Crest, Face, Figure, heroName, Kicker, MARK, MUTED, StageHead, statsPage, To, Turns, usePlaces, useTurn, useWarmFigures } from './kit';
import type { StageProps } from './StagesPeople';

export const RANKINGS = ['Pozycja', 'Kolumny', 'Skala', 'Portrety', 'Najlepszy'] as const;
type Row = Ranks['rows'][number];

const nameOf = (r: Row) => (r.player ?? r.team)?.name ?? '';
const titleOf = (key: string) => (key === TEAMS ? t('places.teams') : ROLE_LABEL[key]);
const Photo = ({ r, size, ring }: { r: Row; size: number; ring?: string }) => (r.team ? <Crest x={r.team} size={size} /> : <Face p={r.player} size={size} ring={ring} />);
const Head = ({ phone }: { phone?: boolean }) => <StageHead to={phone ? undefined : statsPage('rankingi')} link={t('overview.to.rankingi')}><Kicker>{t('overview.perGame')}</Kicker></StageHead>;
function useTo() {
  const at = usePlaces();
  return (r: Row) => (r.team ? at.team(r.team) : at.player(r.player));
}
const positions = (hub: Hub) => hub.ranks.filter((g) => g.key !== TEAMS);
const bestOf = (hub: Hub) => positions(hub).reduce((a, g) => (g.rows[0].value > a.rows[0].value ? g : a));

/** One of the next in a position: place, face, name, points; in a `narrow` column its points stand under the name. */
function Next({ r, place, h, narrow, faces, to }: { r: Row; place?: number; h: number; narrow?: boolean; faces?: boolean; to: ReturnType<typeof useTo> }) {
  if (narrow) return <li style={{ borderTop: '1px solid var(--line)' }}><To to={to(r)} className="flex items-center gap-2.5" style={{ height: h }}>{faces && <span className="shrink-0 w-8 grid place-items-center"><Photo r={r} size={32} /></span>}<span className="min-w-0 flex-1"><Big text={nameOf(r)} max={faces ? 16 : 14} min={8} className="ov-name" style={{ color: 'var(--ink)' }} /><span className="block text-[13px] tabular-nums leading-tight" style={MUTED}>{r.value.toFixed(1)}</span></span></To></li>;
  return (
    <li style={{ borderTop: '1px solid var(--line)' }}>
      <To to={to(r)} className="flex items-center gap-2.5" style={{ height: h }}>
        {place && <span className="w-5 text-[14px] tabular-nums shrink-0" style={MUTED}>{place}.</span>}
        <span className="shrink-0 grid place-items-center" style={{ width: Math.min(34, h - 8) }}><Photo r={r} size={Math.min(34, h - 8)} /></span>
        <span className="flex-1 min-w-0"><Big text={nameOf(r)} max={16} min={9} className="ov-name" style={{ color: 'var(--ink)' }} /></span>
        <span className="font-logik-extended-bold text-[16px] tabular-nums shrink-0">{r.value.toFixed(1)}</span>
      </To>
    </li>
  );
}

// -- 1. Pozycja: one position at a time, its best player with the hero they play most ------------------

function Pozycja({ hub, size, held, phone }: StageProps) {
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

// -- 2. Kolumny: every position's leader and the next ones under them -----------------------------------

function Kolumny({ hub, size, phone }: StageProps) {
  const to = useTo();
  const best = bestOf(hub).key;
  const col = phone ? 200 : (size.w - 28 * (hub.ranks.length - 1)) / hub.ranks.length;
  const photo = Math.min(col, phone ? 150 : size.h * 0.27, 210);
  const faceless = col < 165;
  const narrow = !phone && col < 230;
  const h = phone ? 40 : faceless ? 42 : 46;
  const n = phone ? 4 : Math.max(1, Math.min(6, Math.floor((size.h - photo - 180) / h)));
  return (
    <>
      <Head phone={phone} />
      <div className={phone ? 'mt-4 -mx-4 px-4 flex gap-7 overflow-x-auto nav-noscroll' : 'relative flex-1 min-h-0 grid content-center items-start'} style={phone ? undefined : { gridTemplateColumns: `repeat(${hub.ranks.length}, minmax(0, 1fr))`, gap: 28 }}>
        {hub.ranks.map((g, k) => {
          const top = g.rows[0];
          return (
            <section key={g.key} className="ov-up min-w-0" style={{ ['--i' as string]: k, ...(phone ? { flex: `0 0 ${col}px` } : {}) }}>
              <h3 className="mb-3" style={{ font: 'inherit' }}><Big text={titleOf(g.key)} className="h-5 !leading-5" max={15} min={8} style={{ color: 'var(--ink-heading)', fontFamily: 'inherit', fontWeight: 700 }} /></h3>
              <To to={to(top)} className="block">
                <span className="grid place-items-center justify-items-start" style={{ height: photo }}><Photo r={top} size={photo} ring={g.key === best ? 'var(--mark)' : undefined} /></span>
                <Big text={top.value.toFixed(1)} max={Math.min(60, col * 0.32)} className="mt-3 !leading-none" style={g.key === best ? MARK : undefined} />
                <Big text={nameOf(top)} max={24} min={8} className="ov-name mt-1 mb-3 h-[27px] !leading-[27px]" />
              </To>
              <ol>{g.rows.slice(1, n + 1).map((r) => <Next key={r.id} r={r} h={h} narrow={narrow} faces={col >= 165} to={to} />)}</ol>
            </section>
          );
        })}
      </div>
    </>
  );
}

// -- 3. Skala: everybody on one scale of points -----------------------------------------------------------

function Skala({ hub, size, phone }: StageProps) {
  const to = useTo();
  const [over, setOver] = useState<string | null>(null);
  const best = bestOf(hub).key;
  const all = hub.ranks.flatMap((g) => g.rows.map((r) => r.value));
  const lo = Math.floor(Math.min(...all));
  const hi = Math.ceil(Math.max(...all));
  const step = hi - lo > 12 ? 4 : 2;
  const ticks = Array.from({ length: 20 }, (_, k) => Math.ceil(lo / step) * step + k * step).filter((v) => v <= hi);
  const H = phone ? 500 : size.h - 40;
  const row = (H - 26) / hub.ranks.length;
  const big = Math.min(row * (phone ? 0.6 : 0.8), 92);
  const small = phone ? 22 : Math.min(row * 0.44, 40);
  const side = phone ? 98 : Math.min(330, size.w * 0.28);
  const label = phone ? 0 : 118;
  const x0 = label + small / 2;
  const x1 = size.w - side - big / 2 - 10;
  const x = (v: number) => x0 + ((v - lo) / Math.max(1, hi - lo)) * (x1 - x0);
  return (
    <>
      <Head phone={phone} />
      <div className="relative" style={{ height: H, marginTop: 8 }}>
        <svg aria-hidden width={size.w} height={H} className="absolute inset-0">
          {ticks.map((v) => <g key={v}><line x1={x(v)} x2={x(v)} y1={0} y2={H - 26} stroke="var(--line)" /><text x={x(v)} y={H - 6} textAnchor="middle" fontSize={13} fill="var(--ink-muted)">{v}</text></g>)}
          {hub.ranks.map((g, k) => <line key={g.key} x1={x(Math.min(...g.rows.map((r) => r.value)))} x2={x(g.rows[0].value)} y1={row * (k + 0.5)} y2={row * (k + 0.5)} stroke={g.key === best ? 'var(--mark)' : 'var(--line-strong)'} strokeWidth={3} />)}
        </svg>
        {hub.ranks.map((g, k) => {
          const shown = g.rows.find((r) => r.id === over) ?? g.rows[0];
          return (
            <section key={g.key} aria-label={titleOf(g.key)} className="ov-fade absolute inset-x-0" style={{ top: row * k, height: row, ['--i' as string]: k }}>
              <span className="absolute font-bold text-[14px]" style={phone ? { left: 0, top: 0, ...MUTED } : { left: 0, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-heading)' }}>{titleOf(g.key)}</span>
              {[...g.rows].reverse().map((r) => {
                const first = r === g.rows[0];
                const s = first ? big : small;
                return (
                  <To key={r.id} to={to(r)} aria-label={`${nameOf(r)}, ${r.value.toFixed(1)}`} onMouseEnter={() => setOver(r.id)} onMouseLeave={() => setOver(null)} onFocus={() => setOver(r.id)} onBlur={() => setOver(null)}
                    className="ov-dot absolute grid place-items-center" style={{ width: s, height: s, left: x(r.value) - s / 2, top: row / 2 - s / 2 }}>
                    <Photo r={r} size={s} ring={first && g.key === best ? 'var(--mark)' : 'var(--surface)'} />
                  </To>
                );
              })}
              <span className="absolute right-0 flex flex-col justify-center" style={{ width: side - 14, top: 0, bottom: 0 }}>
                <Big text={shown.value.toFixed(1)} max={phone ? 28 : Math.min(50, row * 0.46)} className="!leading-none" style={g.key === best && shown === g.rows[0] ? MARK : undefined} />
                <Big text={nameOf(shown)} max={phone ? 15 : Math.min(23, row * 0.24)} min={9} className="mt-0.5" />
              </span>
            </section>
          );
        })}
      </div>
    </>
  );
}

// -- 4. Portrety: the five as one team, the best team under them -----------------------------------------

function Portrety({ hub, size, phone }: StageProps) {
  const to = useTo();
  const best = bestOf(hub).key;
  const five = positions(hub);
  const team = hub.ranks.find((g) => g.key === TEAMS)?.rows[0];
  const gap = phone ? 14 : 32;
  const col = phone ? (size.w - gap) / 2 : (size.w - gap * (five.length - 1)) / five.length;
  const crest = phone ? 76 : Math.min(108, size.h * 0.17);
  const photo = phone ? col * 0.9 : Math.min(col * 0.94, size.h - crest - 200, 250);
  return (
    <>
      <Head phone={phone} />
      <ul className={phone ? 'mt-4 grid grid-cols-2' : 'relative flex-1 min-h-0 grid items-center'} style={{ gap: phone ? '26px 14px' : gap, ...(phone ? {} : { gridTemplateColumns: `repeat(${five.length}, minmax(0, 1fr))` }) }}>
        {five.map((g, k) => {
          const r = g.rows[0];
          return (
            <li key={g.key} className="ov-up min-w-0" style={{ ['--i' as string]: k }}>
              <To to={to(r)} className="block text-center">
                <span className="grid place-items-center"><Face p={r.player} size={photo} ring={g.key === best ? 'var(--mark)' : undefined} /></span>
                <Big text={r.value.toFixed(1)} max={Math.min(66, col * 0.32)} className="mt-3 !leading-none" style={g.key === best ? MARK : undefined} />
                <Big text={nameOf(r)} max={28} min={11} className="ov-name mt-1" />
                <span className="block text-[14px]" style={MUTED}>{titleOf(g.key)}</span>
              </To>
            </li>
          );
        })}
      </ul>
      {team?.team && (
        <div className="relative flex items-center gap-6 pt-4" style={{ borderTop: '1px solid var(--line-strong)', marginTop: phone ? 26 : 0, flexWrap: phone ? 'wrap' : undefined }}>
          <To to={to(team)} className="flex items-center gap-5 flex-1 min-w-0">
            <Crest x={team.team} size={crest} />
            <span className="min-w-0 flex-1"><span className="block text-[14px]" style={MUTED}>{t('hub.bestTeam')}</span><Big text={nameOf(team)} max={phone ? 24 : 36} className="ov-name" /></span>
            <span className="font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: phone ? 34 : 50, color: 'var(--ink-title)' }}>{team.value.toFixed(1)}</span>
          </To>
          {!phone && <span className="flex gap-2 shrink-0">{team.team.players.slice(0, 5).map((p) => <To key={p.id} to={to({ id: p.id, player: p, value: 0 })} aria-label={p.name}><Face p={p} size={Math.min(52, crest * 0.55)} /></To>)}</span>}
        </div>
      )}
    </>
  );
}

// -- 5. Najlepszy: the season's best player, everybody else in a list beside them ------------------------

function Najlepszy({ hub, size, phone }: StageProps) {
  const to = useTo();
  const top = bestOf(hub);
  const r = top.rows[0];
  const rest = hub.ranks.filter((g) => g !== top);
  const photo = phone ? 168 : Math.min(size.h * 0.42, size.w * 0.27);
  const row = phone ? 78 : Math.min(118, (size.h - 60) / rest.length);
  return (
    <>
      <Head phone={phone} />
      <div className={phone ? 'mt-4 grid gap-8' : 'relative flex-1 min-h-0 grid items-center'} style={phone ? undefined : { gridTemplateColumns: 'minmax(0, 1.12fr) minmax(0, 1fr)', gap: '6%' }}>
        <To to={to(r)} className="ov-up block min-w-0">
          <span className="flex items-end" style={{ gap: phone ? 16 : 28 }}>
            <Face p={r.player} size={photo} ring="var(--mark)" />
            <span className="flex-1 min-w-0"><Big text={r.value.toFixed(1)} max={phone ? 84 : Math.min(size.h * 0.3, 210)} className="!leading-[0.9]" style={MARK} /></span>
          </span>
          <Big text={nameOf(r)} max={phone ? 40 : Math.min(84, size.h * 0.13)} className="ov-name mt-5 !leading-none" />
          <span className="flex items-center gap-3 mt-3" style={{ fontSize: phone ? 15 : 18 }}><Crest x={r.player?.team} size={phone ? 30 : 38} /><span>{[r.player?.team?.name, titleOf(top.key)].filter(Boolean).join(' · ')}</span></span>
        </To>
        <ul className="min-w-0">
          {rest.map((g, k) => (
            <li key={g.key} className="ov-up" style={{ borderTop: k ? '1px solid var(--line)' : undefined, ['--i' as string]: k + 1 }}>
              <To to={to(g.rows[0])} className="flex items-center gap-5" style={{ height: row }}>
                <Photo r={g.rows[0]} size={Math.min(row - 14, 88)} />
                <span className="min-w-0 flex-1"><span className="block text-[14px]" style={MUTED}>{g.key === TEAMS ? t('hub.bestTeam') : titleOf(g.key)}</span><Big text={nameOf(g.rows[0])} max={phone ? 22 : 29} className="ov-name" /></span>
                <span className="font-logik-extended-bold tabular-nums shrink-0" style={{ fontSize: phone ? 28 : Math.min(42, row * 0.42), color: 'var(--ink-title)' }}>{g.rows[0].value.toFixed(1)}</span>
              </To>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

const VERSIONS = [Pozycja, Kolumny, Skala, Portrety, Najlepszy];
export function Rankingi(props: StageProps) {
  const Version = VERSIONS[(props.version ?? 1) - 1] ?? Pozycja;
  return <Version {...props} />;
}
