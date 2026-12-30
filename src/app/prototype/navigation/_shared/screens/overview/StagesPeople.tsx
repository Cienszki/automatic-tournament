'use client';

// Scena's stages about people (WP-91), each a different picture: Rankingi on the game's map, Rekordy
// a hero and its number, Liderzy a podium of heroes, Drużyna kolejki five tall cards.

import React from 'react';
import { ROLE_LABEL } from '@/features/stats/domain/season';
import { teamColor } from '../../fixtures/crests';
import { useSeason } from '../../context';
import { words } from '../../season/time';
import { t } from '../../text';
import { opponentOf, type Hub } from './data';
import { Big, Crest, Face, Figure, heroName, Kicker, MARK, MUTED, StageHead, statsPage, TITLE, To, Turns, usePlaces, useTurn, useWarmFigures, type Size } from './kit';

export interface StageProps { hub: Hub; size: Size; held: boolean; phone?: boolean }
const TURN_MS = 5000;

// -- Rankingi: the best of each position, where that position plays ----------------------------------

/** Where each position stands on the map: the middle of its photo, in percent of the stage. */
const LANES: Record<string, { x: number; y: number }> = {
  Offlane: { x: 13, y: 19 }, 'Soft Support': { x: 46, y: 19 }, Mid: { x: 39, y: 52 }, 'Hard Support': { x: 38, y: 85 }, Carry: { x: 73, y: 85 },
};

export function Rankingi({ hub, size, phone }: StageProps) {
  const at = usePlaces();
  const { roles, team } = hub.d.rankings;
  const best = Math.max(...roles.map((r) => r.value));
  if (phone) {
    return (
      <div>
        <Kicker>{t('overview.perGame')}</Kicker>
        <ul className="mt-3 grid gap-3">
          {[...roles].sort((a, b) => Number(b.value === best) - Number(a.value === best)).map((r) => {
            const top = r.value === best;
            return (
              <li key={r.role} className={top ? 'mb-3' : undefined}>
                <To to={at.player(r.player)} className="flex items-center gap-4">
                  <Face p={r.player} size={top ? 116 : 68} ring={top ? 'var(--mark)' : undefined} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px]" style={MUTED}>{ROLE_LABEL[r.role]}</span>
                    <Big text={r.player.name} max={top ? 30 : 21} className="ov-name" />
                    {top && <Big text={r.value.toFixed(1)} max={60} className="!leading-none" style={MARK} />}
                  </span>
                  {!top && <span className="font-logik-extended-bold text-[28px] tabular-nums" style={TITLE}>{r.value.toFixed(1)}</span>}
                </To>
              </li>
            );
          })}
        </ul>
        {team && <To to={at.team(team.team)} className="mt-3 pt-4 flex items-center gap-4" ><Crest x={team.team} size={68} /><span className="min-w-0 flex-1"><span className="block text-[13px]" style={MUTED}>{t('hub.bestTeam')}</span><Big text={team.team.name} max={22} className="ov-name" /></span><span className="font-logik-extended-bold text-[28px] tabular-nums" style={TITLE}>{team.value.toFixed(1)}</span></To>}
      </div>
    );
  }
  const photo = Math.min(size.h * 0.25, size.w * 0.155, 210);
  const hero = roles.find((r) => r.value === best)?.player.heroes.find((h) => h.heroId)?.heroId;
  const text = Math.min(size.w * 0.33 - photo * 1.07 - 30, 260);
  return (
    <>
      <svg aria-hidden className="ov-map ov-fade absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path className="ov-river" d="M1 1 C18 30 34 42 50 52 S82 74 99 99" />
        <g className="ov-roads">
          <path d="M9 85 V30 Q9 19 18 19 H93" /><path d="M9 85 H83 Q92 85 92 74 V19" /><path d="M9 85 L92 19" />
        </g>
      </svg>
      {hero && <div className="ov-side absolute" style={{ right: '-5%', width: '33%', top: '5%', height: '62%' }}><Figure heroId={hero} wide={1.2} className="ov-melt" /></div>}
      <StageHead to={statsPage('rankingi')} link={t('overview.to.rankingi')} className="absolute right-0 top-0"><Kicker>{t('overview.perGame')}</Kicker></StageHead>
      {roles.map((r, i) => {
        const top = r.value === best;
        const px = top ? photo * 1.14 : photo;
        const pos = LANES[r.role];
        return (
          <To key={r.role} to={at.player(r.player)} className="ov-up absolute flex items-center gap-4" style={{ left: `calc(${pos.x}% - ${px / 2}px)`, top: `calc(${pos.y}% - ${px / 2}px)`, ['--i' as string]: i }}>
            <Face p={r.player} size={px} ring={top ? 'var(--mark)' : undefined} className="shadow-[0_18px_40px_-12px_rgba(0,0,0,.55)]" />
            <span className="block" style={{ width: text }}>
              <span className="block text-[14px]" style={MUTED}>{ROLE_LABEL[r.role]}</span>
              <Big text={r.player.name} max={top ? 34 : 26} className="ov-name" />
              <Big text={r.value.toFixed(1)} max={photo * (top ? 0.42 : 0.3)} style={top ? MARK : undefined} />
            </span>
          </To>
        );
      })}
      {team && (
        <To to={at.team(team.team)} className="ov-up absolute left-0 flex items-center gap-4" style={{ top: `calc(85% - ${photo / 2}px)`, ['--i' as string]: 5 }}>
          <Crest x={team.team} size={photo * 0.92} />
          <span className="block" style={{ width: size.w * 0.38 - photo * 1.42 - 34 }}>
            <span className="block text-[14px] leading-tight" style={MUTED}>{t('hub.bestTeam')}</span>
            <Big text={team.team.name} max={24} lines={2} className="ov-name" />
            <Big text={team.value.toFixed(1)} max={photo * 0.3} />
          </span>
        </To>
      )}
    </>
  );
}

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

// -- Drużyna kolejki: five tall cards -------------------------------------------------------------------

export function Druzyna({ hub, size, phone }: StageProps) {
  const at = usePlaces();
  const season = useSeason();
  const totw = hub.d.totw;
  if (!totw) return null;
  const best = Math.max(...totw.picks.map((p) => p.entry.avg));
  return (
    <>
      <StageHead to={phone ? undefined : statsPage('druzyna-tygodnia')} link={t(hub.unit === 'week' ? 'overview.to.tydzien' : 'overview.to.druzyna')}>
        <Big text={totw.label} max={phone ? 24 : Math.min(size.h * 0.065, 46)} min={14} />
        <Kicker>{t('overview.bestSeries')}</Kicker>
      </StageHead>
      <div className={phone ? 'mt-4 -mx-4 px-4 flex gap-3 overflow-x-auto snap-x nav-noscroll' : 'relative flex-1 min-h-0 flex items-stretch gap-3.5 pt-5 pb-1'}>
        {totw.picks.map(({ role, entry: e }, i) => {
          const top = e.avg === best;
          const team = season.team(e.player.team?.id);
          return (
            <To key={role} to={at.player(e.player)} className="ov-card ov-up block" style={{ ['--c' as string]: team ? teamColor(team) : 'var(--accent)', ['--i' as string]: i, ...(phone ? { flex: '0 0 62%', height: 380, scrollSnapAlign: 'center' } : { flex: top ? '1.16 1 0' : '1 1 0', marginTop: top ? -14 : 14 }) }}>
              <Figure heroId={e.best.heroId} w={1080} face={[0.52, 0.27]} zoom={1.12} />
              <span className="ov-veil" />
              <span className="absolute inset-0 flex flex-col p-4 xl:p-5">
                <span className="pl-3 text-[14px] font-bold" style={{ textShadow: '0 1px 6px rgba(0,0,0,.7)' }}>{ROLE_LABEL[role]}</span>
                <span className="mt-auto flex items-end justify-between gap-2">
                  <Face p={e.player} size={top && !phone ? 92 : 76} ring={top ? '#fff' : 'rgba(255,255,255,.5)'} />
                  <span className="flex-1 min-w-0"><Big text={e.avg.toFixed(1)} max={top && !phone ? 52 : 38} className="text-right !leading-none" style={{ color: '#fff' }} /></span>
                </span>
                <span className="mt-2 block"><Big text={e.player.name} max={top ? 28 : 23} className="ov-name" style={{ color: '#fff' }} /></span>
                <span className="block text-[13px] leading-snug text-white/80 min-h-[36px]">{[e.player.team?.name, e.opp ? `${e.result} ${t('common.vs')} ${e.opp.name}` : null].filter(Boolean).map((x) => <span key={x} className="block">{x}</span>)}</span>
              </span>
            </To>
          );
        })}
      </div>
    </>
  );
}
