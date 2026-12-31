'use client';

// Scena's stages about people (WP-91), each a different picture: Rekordy a hero and its number,
// Liderzy a podium of heroes, Drużyna kolejki five slanted stripes. Rankingi has a file of its own.

import React from 'react';
import { useSeason } from '../../context';
import { words } from '../../season/time';
import { t } from '../../text';
import { opponentOf, type Hub } from './data';
import { Big, Face, Figure, heroName, Kicker, MARK, MUTED, StageHead, statsPage, To, Turns, usePlaces, useTurn, useWarmFigures, type Size } from './kit';
import { Stripes } from './Stripes';

export interface StageProps { hub: Hub; size: Size; held: boolean; phone?: boolean; /** Which drawing of Rankingi (Ranking.tsx). */ version?: number }
const TURN_MS = 5000;

// -- Rekordy: the hero and its number ------------------------------------------------------------

export function Rekordy({ hub, size, held, phone }: StageProps) {
  const at = usePlaces();
  const season = useSeason();
  const list = hub.records;
  const [i, pick] = useTurn('records', list.length, TURN_MS, held);
  useWarmFigures(list.map((r) => r.perf.heroId), 1080);
  const r = list[i];
  if (!r) return null;
  const { perf } = r;
  const opp = opponentOf(perf);
  const line = [perf.heroId ? heroName(perf.heroId) : null, opp ? t('overview.against', { team: opp.name }) : null, words(perf.game.start * 1000, season.zone).dateShort].filter(Boolean).join(' · ');
  const w = phone ? size.w : size.w * 0.6;
  return (
    <>
      <div key={`f${r.key}`} className="ov-side absolute" style={phone ? { right: -58, top: 0, width: '70%', height: 300 } : { right: size.w > size.h * 2.4 ? '6%' : '-5%', top: '5%', bottom: 78, width: '62%' }}>
        <span className="ov-floor" style={{ left: '12%', right: '12%', bottom: -14, height: 40 }} />
        <Figure heroId={perf.heroId} className="ov-shade" />
      </div>
      <StageHead to={phone ? undefined : statsPage('rekordy')} link={t('overview.to.rekordy')} />
      <div className="relative flex flex-col justify-center" style={{ width: w, height: phone ? 372 : undefined, flex: phone ? undefined : '1 1 0' }}>
        <div key={r.key} className="ov-up">
          <Big text={r.label} max={phone ? 24 : Math.min(size.h * 0.06, 42)} min={14} />
          <Big text={r.value} max={phone ? 108 : Math.min(size.h * 0.44, 340)} className="!leading-[0.95]" style={{ ...MARK, marginLeft: '-0.03em' }} />
          <To to={at.player(perf.player)} className="mt-3 flex items-center gap-4" style={{ maxWidth: phone ? undefined : 560 }}>
            <Face p={perf.player} size={phone ? 76 : Math.min(116, size.h * 0.16)} />
            <span className="min-w-0 flex-1"><Big text={perf.player?.name ?? ''} max={phone ? 28 : 44} className="ov-name" />{perf.team && <span className="block text-[16px]" style={HEADLESS}>{perf.team.name}</span>}</span>
          </To>
          <To to={at.match(perf.game.matchId)} className="mt-3 inline-block"><span className="ov-name text-[15px]" style={MUTED}>{line}</span></To>
        </div>
      </div>
      <Turns items={list.map((x) => ({ key: x.key, label: x.label, value: x.value }))} on={i} pick={pick} className={phone ? 'mt-2' : 'relative'} />
    </>
  );
}
const HEADLESS = { color: 'var(--ink)' } as const;

// -- Liderzy: three heroes on a podium ---------------------------------------------------------------

/** Second, first, third: their pedestal's height, the figure's room above it, their colour's strength. */
const STEPS = [{ place: 1, foot: 0.32, up: 0.46, tone: 62 }, { place: 0, foot: 0.4, up: 0.58, tone: 92 }, { place: 2, foot: 0.26, up: 0.42, tone: 44 }] as const;

export function Liderzy({ hub, size, held, phone }: StageProps) {
  const at = usePlaces();
  const list = hub.leaders;
  const [i, pick] = useTurn('leaders', list.length, TURN_MS, held);
  useWarmFigures(list.flatMap((s) => s.rows.map((r) => r.player.heroes[0]?.heroId ?? 0)), 640);
  const s = list[i];
  if (!s) return <Kicker>{t('stats.empty')}</Kicker>;
  const h = phone ? 430 : size.h - 96;
  return (
    <>
      <StageHead to={phone ? undefined : statsPage('liderzy')} link={t('overview.to.liderzy')}>
        <div key={s.key} className="ov-up"><Big text={s.label} max={phone ? 24 : Math.min(size.h * 0.075, 52)} min={14} /><Kicker>{t('overview.average')}</Kicker></div>
      </StageHead>
      <div className="relative flex items-end" style={{ height: phone ? h : undefined, flex: phone ? undefined : '1 1 0', gap: phone ? 6 : 14 }}>
        {STEPS.map((step) => {
          const r = s.rows[step.place];
          const first = step.place === 0;
          const hero = r.player.heroes.find((x) => x.heroId)?.heroId;
          const foot = h * step.foot;
          return (
            <To key={`${s.key}${step.place}`} to={at.player(r.player)} className="relative block flex-1 min-w-0" style={{ flexGrow: first ? 1.18 : 1 }}>
              {hero && <span className="ov-up block relative" style={{ height: h * step.up, ['--i' as string]: 2 - step.place + 2 }}><span className="ov-floor" style={{ left: '8%', right: '8%', bottom: -10, height: 26 }} /><Figure heroId={hero} w={640} wide={phone ? 1.25 : 1.2} className="ov-shade" /></span>}
              <span className="ov-rise block relative" style={{ height: foot, background: `linear-gradient(180deg, color-mix(in srgb, var(--accent) ${step.tone}%, #14141a), color-mix(in srgb, var(--accent) ${Math.round(step.tone * 0.4)}%, #0e0e13))`, ['--i' as string]: 2 - step.place }}>
                <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: 'rgba(255,255,255,.55)' }} />
              </span>
              <span className="ov-fade absolute inset-x-0 bottom-0 flex flex-col items-center justify-center text-center text-white" style={{ height: foot, padding: phone ? '0 6px' : '0 20px', gap: phone ? 4 : 6, ['--i' as string]: 5 }}>
                <Big text={r.value} max={phone ? (first ? 34 : 26) : Math.min(foot * 0.34, first ? 92 : 64)} style={{ color: '#fff' }} />
                <span className="flex items-center justify-center w-full min-w-0" style={{ gap: 12, flexDirection: phone ? 'column' : 'row' }}>
                  <Face p={r.player} size={phone ? 48 : first ? Math.min(92, foot * 0.32) : Math.min(68, foot * 0.32)} ring="rgba(255,255,255,.75)" />
                  <span className="min-w-0 text-left" style={{ flex: phone ? undefined : '0 1 auto', width: phone ? '100%' : undefined, maxWidth: phone ? undefined : '66%' }}>
                    <span className={phone ? 'block text-center' : 'block'} style={{ width: phone ? undefined : Math.max(110, (size.w / 3.2) * 0.52) }}><Big text={r.player.name} max={phone ? 14 : first ? 28 : 22} className="ov-name" style={{ color: '#fff' }} /></span>
                    {!phone && r.player.team && <span className="block text-[13px] leading-tight text-white/75">{r.player.team.name}</span>}
                  </span>
                </span>
              </span>
            </To>
          );
        })}
      </div>
      <Turns items={list.map((x) => ({ key: x.key, label: x.label }))} on={i} pick={pick} className={phone ? 'mt-3' : 'relative pt-3'} />
    </>
  );
}

// -- Drużyna kolejki: five slanted stripes in their teams' colours ----------------------------------------

export function Druzyna({ hub, size, phone }: StageProps) {
  const totw = hub.d.totw;
  if (!totw) return null;
  return (
    <>
      <StageHead to={phone ? undefined : statsPage('druzyna-tygodnia')} link={t(hub.unit === 'week' ? 'overview.to.tydzien' : 'overview.to.druzyna')}>
        <Big text={totw.label} max={phone ? 24 : Math.min(size.h * 0.065, 46)} min={14} />
        <Kicker>{t('overview.bestSeries')}</Kicker>
      </StageHead>
      <Stripes picks={totw.picks} phone={phone} />
    </>
  );
}
