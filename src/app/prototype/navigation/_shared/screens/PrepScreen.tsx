'use client';

// Match preparation: pick two teams, then a briefing from the season's data: the lanes side by side,
// what the rival picks and bans, how they win. (The live tool also reads public ranked games and has
// a draft simulator; neither is possible here without the network.)

import dynamic from 'next/dynamic';
import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { heroName } from '@/lib/stats-lab/heroes';
import { eloTimeline } from '@/features/stats/domain/season';
import { useMyTeam, useSeason } from '../context';
import { PlaceLink, useNav } from '../nav';
import { FitText, HeroWide, Label, PlayerAvatar, TeamCrest } from '../pieces/basics';
import { HeroStrip, RoleIcon, scoreOf, statsPlayer, statsTeam } from '../pieces/team';
import { clockText, MatchRow } from '../pieces/matches';
import type { Season } from '../season/season';
import { ROLES, type Player, type Team } from '../season/world';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { useVariant } from '../picker';
import { Screen, type ScreenProps } from './Screen';

const eloKept = new WeakMap<object, Map<string, number>>();
export function eloOf(season: Season, teamId: string): number {
  if (!season.hasStats) return 1500;
  let map = eloKept.get(season.model);
  if (!map) { map = eloTimeline(season.model).now; eloKept.set(season.model, map); }
  return map.get(teamId) ?? 1500;
}
/** Chance that `a` beats `b` in one game, by Elo. */
export const chanceOf = (season: Season, a: string, b: string): number => 1 / (1 + 10 ** ((eloOf(season, b) - eloOf(season, a)) / 400));

function Side({ title, color, chosen, other, pick }: { title: string; color: string; chosen: Team | null; other: Team | null; pick: (x: Team) => void }) {
  const season = useSeason();
  return (
    <div className="min-w-0">
      <Label color={color}>{chosen?.name ?? title}</Label>
      <div className="grid gap-x-3 grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3">
        {season.teams.map((x) => (
          <button key={x.id} type="button" disabled={x.id === other?.id} aria-pressed={x.id === chosen?.id} onClick={() => pick(x)}
            className="flex items-center gap-3 px-2 min-h-[52px] text-left hover:bg-[var(--wash)] disabled:opacity-30" style={x.id === chosen?.id ? { background: `color-mix(in srgb, ${color} 18%, transparent)` } : undefined}>
            <TeamCrest team={x} size={32} />
            <span className="min-w-0"><span className="block text-[14px] font-semibold leading-tight [overflow-wrap:anywhere]">{x.name}</span>{season.hasStats && <span className="block text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>Elo {Math.round(eloOf(season, x.id))}</span>}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Pick({ props }: { props: ScreenProps }) {
  const season = useSeason();
  const nav = useNav();
  const mine = useMyTeam();
  const next = mine ? season.nextOf(mine.id) : season.nextMatch;
  const [us, setUs] = useState<Team | null>(mine);
  const [them, setThem] = useState<Team | null>(null);
  const open = (a: Team | null, b: Team | null) => { if (a && b && a !== b) nav.go({ kind: 'prep', pair: [a.slug, b.slug] }); };
  const a = season.team(next?.a ?? null);
  const b = season.team(next?.b ?? null);
  const [left, right] = mine && b?.id === mine.id ? [b, a] : [a, b];
  return (
    <Screen {...props} heading={t('places.prep')}>
      <div className="mx-auto max-w-6xl">
        {left && right && (
          <PlaceLink to={{ kind: 'prep', pair: [left.slug, right.slug] }} className="mx-auto mb-8 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 hover:underline underline-offset-4">
            <span style={{ color: 'var(--ink-muted)' }}>{t(mine ? 'schedule.mine' : 'schedule.next')}</span>
            <TeamCrest team={left} size={26} /><b>{left.name}</b><span style={{ color: 'var(--ink-muted)' }}>{t('common.vs')}</span><b>{right.name}</b><TeamCrest team={right} size={26} />
          </PlaceLink>
        )}
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
          <Side title={t('prep.us')} color="var(--win)" chosen={us} other={them} pick={(x) => { setUs(x); open(x, them); }} />
          <Side title={t('prep.them')} color="var(--loss)" chosen={them} other={us} pick={(x) => { setThem(x); open(us, x); }} />
        </div>
      </div>
    </Screen>
  );
}

function Lane({ player, right }: { player: Player | undefined; right?: boolean }) {
  const season = useSeason();
  if (!player) return <span className="min-w-0" style={{ color: 'var(--ink-muted)' }}>–</span>;
  const x = statsPlayer(season, player.id);
  const score = scoreOf(season, player.id);
  const heroes = x?.heroes.length ? x.heroes.map((h) => [h.heroId, `${h.wins}:${h.games - h.wins}`] as const) : player.recentHeroes.map(([h, g]) => [h, String(g)] as const);
  const kda = x && x.games ? (x.perfs.reduce((s, p) => s + p.kills + p.assists, 0) / Math.max(1, x.perfs.reduce((s, p) => s + p.deaths, 0))).toFixed(1) : '–';
  return (
    <div className={cn('min-w-0 flex flex-col gap-2 md:items-center md:gap-4', right ? 'md:flex-row-reverse text-right items-end' : 'md:flex-row')}>
      <PlaceLink to={player.place} className={cn('flex items-center gap-3 min-w-0 w-full md:flex-1 hover:underline underline-offset-4', right && 'flex-row-reverse')}>
        <PlayerAvatar player={player} size={52} className="max-sm:!w-10 max-sm:!h-10" />
        <span className="min-w-0 flex-1"><FitText text={player.name} max={19} min={11} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} /><span className="block text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{[score === null ? null : `${score.toFixed(1)} ${t('common.points')}`, x?.games ? `${x.wins}:${x.losses}` : null, `KDA ${kda}`].filter(Boolean).join(' · ')}</span></span>
      </PlaceLink>
      <span className={cn('flex gap-1.5 shrink-0', right && 'flex-row-reverse')}>{heroes.slice(0, 3).map(([h, text]) => <span key={h} className="text-center" title={heroName(h)}><HeroWide heroId={h} width={46} /><span className="block text-[11px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{text}</span></span>)}</span>
    </div>
  );
}

/** The two line-ups lane by lane. */
export function Lanes({ a, b }: { a: Team; b: Team }) {
  return (
    <div>
      {ROLES.map((role) => (
        <div key={role} className="grid grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_84px_minmax(0,1fr)] items-center gap-2 sm:gap-4 py-3" style={{ borderBottom: '1px solid var(--line)' }}>
          <Lane player={a.players.find((p) => p.role === role && !p.substitute)} />
          <span className="flex flex-col items-center gap-1 text-[12px] text-center" style={{ color: 'var(--ink-muted)' }}><RoleIcon role={role} className="w-5 h-5" /><span className="hidden sm:inline">{role}</span></span>
          <Lane player={b.players.find((p) => p.role === role && !p.substitute)} right />
        </div>
      ))}
    </div>
  );
}

/** Both teams in a band, with the chances between them. */
export function VersusBand({ a, b }: { a: Team; b: Team }) {
  const season = useSeason();
  const p = Math.round(chanceOf(season, a.id, b.id) * 100);
  const side = (x: Team, right?: boolean) => {
    const r = season.recordOfTeam(x.id);
    const s = season.streakOf(x.id);
    return (
      <PlaceLink to={x.place} className={cn('min-w-0 flex flex-col items-center sm:flex-row gap-3 sm:gap-5', right && 'sm:flex-row-reverse sm:text-right')}>
        <TeamCrest team={x} size={84} className="max-sm:!w-14 max-sm:!h-14" />
        <span className="min-w-0 w-full flex-1 text-center sm:text-inherit"><FitText text={x.name} max={34} min={12} lines={2} className="font-logik-extended-bold uppercase" />
          <span className="block text-[13px] text-white/70 tabular-nums">{[t('prep.series', { record: r.d ? `${r.w}:${r.d}:${r.l}` : `${r.w}:${r.l}` }), season.hasStats ? `Elo ${Math.round(eloOf(season, x.id))}` : null, s && s.length > 1 && s.result !== 'D' ? t(s.result === 'W' ? 'prep.wins' : 'prep.losses', { n: s.length }) : null].filter(Boolean).join(' · ')}</span></span>
      </PlaceLink>
    );
  };
  return (
    <section className="relative text-white site-gutter py-6" style={{ background: 'linear-gradient(90deg, color-mix(in srgb, var(--accent) 45%, #0b0b10), #0b0b10 45%, #0b0b10 60%, color-mix(in srgb, var(--tournament-secondary, var(--accent)) 35%, #0b0b10))' }}>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_220px_minmax(0,1fr)] items-center gap-3 sm:gap-6">
        {side(a)}
        <div className="text-center">
          {season.hasStats ? <><div className="flex justify-between text-[14px] font-bold tabular-nums"><span>{p}%</span><span className="font-normal text-white/60 max-sm:hidden">Elo</span><span>{100 - p}%</span></div><div className="mt-1 h-1.5 flex bg-white/25"><span className="h-full" style={{ width: `${p}%`, background: 'var(--accent)' }} /></div></> : t('common.vs')}
        </div>
        {side(b, true)}
      </div>
    </section>
  );
}

function Rival({ team }: { team: Team }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  if (!x || !x.games.length) return null;
  return (
    <div className="grid gap-4 content-start">
      <div><Label>{team.name}</Label>
        <p className="text-[14px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{[t('prep.length', { time: clockText(Math.round(x.avg.duration)) }), `Radiant ${x.radiant.wins}:${x.radiant.games - x.radiant.wins}`, `Dire ${x.dire.wins}:${x.dire.games - x.dire.wins}`].join(' · ')}</p></div>
      <HeroStrip title={t('team.picks')} items={x.heroPicks.map((h) => ({ heroId: h.heroId, n: h.games }))} />
      <HeroStrip title={t('team.bansBy')} items={x.bansBy.map((h) => ({ heroId: h.heroId, n: h.count }))} />
      <HeroStrip title={t('team.bansAgainst')} items={x.bansAgainst.map((h) => ({ heroId: h.heroId, n: h.count }))} />
    </div>
  );
}

const NEW_PREP = [dynamic(() => import('./stats98/prepPages').then((m) => m.PrepOdprawa), { ssr: false }), dynamic(() => import('./stats98/prepPages').then((m) => m.PrepStol), { ssr: false })];

/** Version 1 is the page as it was; 2 and 3 are design round 10 (WP-98). The picker changes them. */
export function PrepScreen({ pair, ...props }: ScreenProps & { pair?: [string, string] }) {
  const season = useSeason();
  const New = NEW_PREP[useVariant('stats-prep', t('places.prep'), ['Obecna', 'Odprawa', 'Stół draftu'], 2) - 2];
  if (!New || !season.hasStats || (pair && !pair.every((x) => season.team(x)))) return <PrepBefore pair={pair} {...props} />;
  return <Screen {...props} title={false} scroll={false} fit={false} className="ov-page !pb-0"><h1 data-screen-title tabIndex={-1} className="sr-only">{t('places.prep')}</h1><New pair={pair} /></Screen>;
}

function PrepBefore({ pair, ...props }: ScreenProps & { pair?: [string, string] }) {
  const season = useSeason();
  if (!pair) return <Pick props={props} />;
  const [a, b] = pair.map((x) => season.team(x));
  if (!a || !b || a === b) return <NotFoundScreen {...props} />;
  const met = season.h2h(a.id, b.id).filter((m) => m.a && m.b);
  return (
    <Screen {...props} heading={props.title === false ? null : t('places.prep')} gutter={false}
      under={<p className="text-center mt-1"><PlaceLink to={{ kind: 'prep' }} className="text-sm hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{t('prep.other')}</PlaceLink></p>}>
      <VersusBand a={a} b={b} />
      <div className="site-gutter pt-4">
        <Lanes a={a} b={b} />
        <div className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2"><Rival team={a} /><Rival team={b} /></div>
        {met.length > 0 && <div className="mt-8"><Label>{t('match.h2h')}</Label>{met.map((m) => <MatchRow key={m.id} match={m} />)}</div>}
      </div>
    </Screen>
  );
}
