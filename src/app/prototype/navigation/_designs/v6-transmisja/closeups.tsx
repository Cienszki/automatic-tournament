'use client';

// Close-ups and full-frame scenes of places: a team, a player and a match as broadcast graphics
// that fill the frame, and the schedule as straps. The lower third names the graphic; its chips
// switch a team's graphic (line-up, matches, style).

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { heroName, heroRender } from '@/lib/stats-lab/heroes';
import { useTournament } from '@/context/TournamentContext';
import { useNow, useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { FitText, HeroIcon, HeroWide, LiveDot, PlayerAvatar, TeamCrest, useBox } from '../../_shared/pieces/basics';
import { TwitchIcon } from '../../_shared/pieces/links';
import { clockText, Countdown, useLiveGame } from '../../_shared/pieces/matches';
import { RoleIcon, scoreOf, statsPlayer, statsTeam, TeamColor } from '../../_shared/pieces/team';
import { matchContext } from '../../_shared/screens/MatchScreen';
import { UnitStrip } from '../../_shared/screens/ScheduleScreen';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import { ROLES, type Player, type Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { whenText } from './order';

export type TeamView = 'lineup' | 'matches' | 'style';

/** The frame minus the bug and the lower third, as a column that fills it. */
function Frame({ children, className, scroll }: { children: React.ReactNode; className?: string; scroll?: boolean }) {
  // The padding keeps the bug and the lower third clear; what does not fit scrolls inside, never under them.
  return (
    <div className="tm-stage absolute inset-0">
      <div className={cn('h-full flex flex-col gap-[2.2vh] min-h-0 overflow-y-auto overflow-x-hidden nav-noscroll', scroll && 'nav-scroll', className)}>{children}</div>
    </div>
  );
}

/** A phone: the graphics are told top to bottom. */
function usePhone(): boolean {
  const [phone, setPhone] = React.useState(false);
  React.useEffect(() => { const f = () => setPhone(window.innerWidth < 700); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return phone;
}

/** The window's height, for type that must fit a low frame. */
function useFrameHeight(): number {
  const [h, setH] = React.useState(1000);
  React.useEffect(() => { const f = () => setH(window.innerHeight); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return h;
}

function Figure({ value, label, color }: { value: string; label: string; color?: string }) {
  return (
    <span className="flex flex-col min-w-0 pr-[2vw] mr-[2vw] border-r last:border-r-0 last:mr-0 last:pr-0" style={{ borderColor: 'var(--line-strong)' }}>
      <span className="font-logik-extended-bold tabular-nums leading-none whitespace-nowrap text-[clamp(22px,3.4vw,60px)]" style={{ color: color ?? 'var(--ink-title)' }}>{value}</span>
      <span className="mt-1.5 text-[clamp(12px,0.9vw,15px)]" style={{ color: 'var(--ink-muted)' }}>{label}</span>
    </span>
  );
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const name = (team: Team | null | undefined) => team?.name ?? shared('common.tbd');

/** A match as a strap: time or result, both crests and names. */
function MatchStrap({ m, from, height }: { m: SeasonMatch; from?: Team; height?: number }) {
  const t = useTranslations('v6');
  const season = useSeason();
  const now = useNow(60_000);
  const a = season.team(m.a);
  const b = season.team(m.b);
  const result = from ? season.resultFor(m, from.id) : null;
  const big = (height ?? 0) > 80;
  const phone = usePhone();
  if (phone) {
    const side = (team: Team | null, score: number | null, won: boolean) => (
      <span className="flex items-center gap-2 min-w-0" style={{ opacity: m.status === 'done' && !won ? 0.6 : 1 }}>
        <TeamCrest team={team} size={22} /><span className="flex-1 min-w-0 truncate font-semibold text-[14px]">{name(team)}</span>
        {score !== null && <span className="font-logik-extended-bold tabular-nums">{score}</span>}
      </span>
    );
    return (
      <PlaceLink to={m.place} className="tm-strap grid grid-cols-[64px_minmax(0,1fr)] items-stretch gap-3 pr-3 min-h-[60px]">
        <span className="grid place-items-center px-1 text-[11px] font-bold tabular-nums text-center leading-tight" style={{ background: m.status === 'live' ? 'var(--live)' : 'var(--accent)', color: '#fff' }}>{m.status === 'live' ? shared('common.live') : m.at !== null ? (m.status === 'done' ? words(m.at, season.zone).date : whenText(t, season, m.at, now)) : ''}</span>
        <span className="grid gap-1 content-center py-1.5 min-w-0">{side(a, m.scoreA, m.winnerId === m.a)}{side(b, m.scoreB, m.winnerId === m.b)}</span>
      </PlaceLink>
    );
  }
  return (
    <PlaceLink to={m.place} className="tm-strap grid grid-cols-[minmax(76px,auto)_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 pr-4 min-h-[clamp(48px,6vh,64px)]" style={height ? { height } : undefined}>
      <span className="h-full grid place-items-center px-3 text-[13px] font-bold tabular-nums" style={{ background: m.status === 'live' ? 'var(--live)' : result === 'W' ? 'color-mix(in srgb, var(--win) 70%, #0b0b10)' : result === 'L' ? 'color-mix(in srgb, var(--loss) 60%, #0b0b10)' : 'var(--accent)', color: '#fff' }}>
        {m.status === 'live' ? shared('common.live') : m.at !== null ? (m.status === 'done' ? words(m.at, season.zone).date : whenText(t, season, m.at, now)) : shared('schedule.toBeSet')}
      </span>
      <span className="flex items-center justify-end gap-2.5 min-w-0"><span className="truncate font-logik-extended-bold uppercase" style={{ opacity: m.status === 'done' && m.winnerId !== m.a ? 0.6 : 1, fontSize: big ? 'clamp(14px,1.25vw,22px)' : 'clamp(12px,1vw,16px)' }}>{name(a)}</span><TeamCrest team={a} size={big ? 44 : 30} /></span>
      <span className="font-logik-extended-bold tabular-nums text-[clamp(16px,1.4vw,22px)] px-1">{m.scoreA !== null ? `${m.scoreA}:${m.scoreB}` : t('vs')}</span>
      <span className="flex items-center gap-2.5 min-w-0"><TeamCrest team={b} size={big ? 44 : 30} /><span className="truncate font-logik-extended-bold uppercase" style={{ opacity: m.status === 'done' && m.winnerId !== m.b ? 0.6 : 1, fontSize: big ? 'clamp(14px,1.25vw,22px)' : 'clamp(12px,1vw,16px)' }}>{name(b)}</span></span>
    </PlaceLink>
  );
}

function PlayerCard({ p, i }: { p: Player; i: number }) {
  const season = useSeason();
  const x = statsPlayer(season, p.id);
  const score = scoreOf(season, p.id);
  const hero = x?.heroes[0]?.heroId ?? p.recentHeroes[0]?.[0] ?? 0;
  return (
    <PlaceLink to={p.place} className="tm-card tm-in-up relative flex flex-col items-center justify-end min-h-0 h-full overflow-hidden text-center" style={{ animationDelay: `${120 + i * 60}ms` }}>
      {hero > 0 && <HeroWide heroId={hero} width="100%" className="absolute inset-0 !h-full opacity-60" style={{ aspectRatio: 'auto' }} />}
      <span className="absolute inset-0" aria-hidden style={{ background: 'linear-gradient(0deg, #0b0b10 30%, rgba(11,11,16,.55) 65%, rgba(11,11,16,.15))' }} />
      <span className="relative flex flex-col items-center gap-[1.2vh] w-full px-3 pb-[2.2vh]">
        <PlayerAvatar player={p} size={128} className="!w-[clamp(52px,11vh,136px)] !h-[clamp(52px,11vh,136px)]" ring="var(--team)" />
        <span className="w-full"><FitText text={p.name} max={26} min={12} className="font-logik-extended-bold uppercase text-white" /></span>
        <span className="flex items-center gap-1.5 text-[clamp(11px,0.85vw,14px)] text-white/70"><RoleIcon role={p.role} className="w-3.5 h-3.5" />{p.role ?? (p.substitute ? shared('team.substitute') : '')}</span>
        {score !== null && <span className="font-logik-extended-bold tabular-nums leading-none text-[clamp(22px,2.6vw,46px)] text-white">{score.toFixed(1)}</span>}
      </span>
    </PlaceLink>
  );
}

function TeamHead({ team }: { team: Team }) {
  const season = useSeason();
  const h = useFrameHeight();
  const x = statsTeam(season, team.id);
  const rec = season.recordOfTeam(team.id);
  const rank = season.rankOf(team.id);
  const kicker = [team.tag && `[${team.tag}]`, season.has.groups && season.drawn ? team.group?.name : null, rank < 999 ? shared('team.place', { n: rank }) : null].filter(Boolean).join('  ');
  return (
    <div className="shrink-0 grid grid-cols-[auto_minmax(0,1fr)] xl:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-[3vw] gap-y-4">
      <TeamCrest team={team} size={200} className="tm-in-zoom !w-[clamp(72px,17vh,210px)] !h-[clamp(72px,17vh,210px)] drop-shadow-[0_18px_40px_rgba(0,0,0,.5)]" />
      <div className="min-w-0 tm-in-left">
        {kicker && <p className="text-[clamp(13px,1vw,17px)] whitespace-pre-wrap" style={{ color: 'var(--ink-muted)' }}>{kicker}</p>}
        <FitText text={team.name} max={Math.max(28, Math.min(96, h * 0.075))} min={20} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} />
        {team.motto && <p className="mt-1 italic text-[clamp(13px,1vw,17px)] line-clamp-1" style={{ color: 'var(--ink-muted)' }}>„{team.motto}”</p>}
      </div>
      <div className="tm-in-right col-span-2 xl:col-span-1 flex flex-wrap gap-y-3">
        {rec.w + rec.l + rec.d > 0 && <Figure value={rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}`} label={shared('team.series')} />}
        {x && x.games.length > 0 && <Figure value={`${x.wins}–${x.losses}`} label={shared('team.games')} />}
        {x && x.games.length > 0 && <Figure value={pct(x.wr)} label={shared('team.won')} />}
        {team.totalMmr > 0 && <Figure value={team.totalMmr.toLocaleString('pl-PL')} label={shared('team.mmr')} />}
      </div>
    </div>
  );
}

function TeamLineup({ team }: { team: Team }) {
  const season = useSeason();
  const phone = usePhone();
  const next = season.nextOf(team.id);
  const last = season.lastOf(team.id);
  const players = team.players.slice(0, 6);
  return (
    <>
      {phone ? <Lineup team={team} /> : (
        <div className="flex-1 min-h-[180px] grid gap-[1vw]" style={{ gridTemplateColumns: `repeat(${Math.max(1, players.length)}, minmax(0, 1fr))` }}>
          {players.map((p, i) => <PlayerCard key={p.id} p={p} i={i} />)}
        </div>
      )}
      {(next || last) && (
        <div className="shrink-0 grid gap-2 lg:grid-cols-2 tm-in-up" style={{ animationDelay: '300ms' }}>
          {next && <MatchStrap m={next} from={team} />}
          {last && last.id !== next?.id && <MatchStrap m={last} from={team} />}
        </div>
      )}
    </>
  );
}

function TeamMatchesView({ team }: { team: Team }) {
  const season = useSeason();
  const mine = season.matchesOf(team.id);
  const list = [...mine.filter((m) => m.status !== 'done'), ...mine.filter((m) => m.status === 'done').sort((a, b) => b.end - a.end)];
  return (
    <div className="flex-1 min-h-0 overflow-y-auto nav-scroll grid gap-2 content-start lg:grid-cols-2">
      {list.map((m, i) => <div key={m.id} className="tm-in-left" style={{ animationDelay: `${i * 40}ms` }}><MatchStrap m={m} from={team} /></div>)}
    </div>
  );
}

function HeroRow({ title, items, tall }: { title: string; items: { heroId: number; n: number }[]; tall?: boolean }) {
  if (!items.length) return null;
  return (
    <section className="min-h-0 flex flex-col">
      <h3 className="tm-tag self-start px-3 py-1 text-[12px] font-bold uppercase tracking-[.16em]">{title}</h3>
      <div className={cn('mt-2 grid grid-cols-5 gap-[0.8vw]', tall && 'max-w-[calc(5*12.5vh*16/9+4*0.8vw)]')}>
        {items.slice(0, 5).map((h) => (
          <span key={h.heroId} className="relative block" title={heroName(h.heroId)}>
            <HeroWide heroId={h.heroId} width="100%" />
            <span className="absolute bottom-0 right-0 px-1.5 text-[clamp(11px,0.9vw,15px)] font-bold tabular-nums bg-black/75 text-white">{h.n}</span>
          </span>
        ))}
      </div>
    </section>
  );
}

function TeamStyleView({ team }: { team: Team }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  if (!x || !x.games.length) return <div className="flex-1" />;
  return (
    <div className="flex-1 min-h-0 grid gap-[3vh] gap-x-[4vw] lg:grid-cols-[auto_minmax(0,1fr)] items-center">
      <div className="grid gap-[3.5vh] tm-in-left lg:[&>span]:!border-r-0 lg:[&>span]:!mr-0 lg:[&>span]:!pr-0 max-lg:flex max-lg:flex-wrap">
        <Figure value={clockText(Math.round(x.avg.duration))} label={shared('team.length')} />
        <Figure value={x.avg.kills.toFixed(1)} label={shared('team.kills')} />
        <Figure value={x.radiant.games ? pct(x.radiant.wins / x.radiant.games) : '–'} label="Radiant" />
        <Figure value={x.dire.games ? pct(x.dire.wins / x.dire.games) : '–'} label="Dire" />
      </div>
      <div className="grid gap-[3vh] [align-content:safe_center] tm-in-up">
        <HeroRow tall title={shared('team.picks')} items={x.heroPicks.map((h) => ({ heroId: h.heroId, n: h.games }))} />
        <HeroRow tall title={shared('team.bansAgainst')} items={x.bansAgainst.map((b) => ({ heroId: b.heroId, n: b.count }))} />
        <HeroRow tall title={shared('team.bansBy')} items={x.bansBy.map((b) => ({ heroId: b.heroId, n: b.count }))} />
      </div>
    </div>
  );
}

export function TeamCloseUp({ id, view }: { id: string; view: TeamView }) {
  const season = useSeason();
  const team = season.team(id);
  if (!team) return null;
  return (
    <TeamColor team={team} className="absolute inset-0">
      <span className="tm-team-glow absolute inset-0 pointer-events-none" aria-hidden />
      <Frame scroll={view !== 'lineup'} className="max-md:!overflow-y-auto">
        <TeamHead team={team} />
        {view === 'lineup' ? <TeamLineup team={team} /> : view === 'matches' ? <TeamMatchesView team={team} /> : <TeamStyleView team={team} />}
      </Frame>
    </TeamColor>
  );
}

export function PlayerCloseUp({ teamId, id }: { teamId: string; id: string }) {
  const season = useSeason();
  const h = useFrameHeight();
  const team = season.team(teamId);
  const player = season.player(teamId, id);
  const x = player ? statsPlayer(season, player.id) : null;
  const perfs = useMemo(() => [...(x?.perfs ?? [])].sort((a, b) => b.game.start - a.game.start), [x]);
  if (!team || !player) return null;
  const n = perfs.length;
  const avg = (f: (p: (typeof perfs)[number]) => number) => (n ? perfs.reduce((s, p) => s + f(p), 0) / n : 0);
  const score = scoreOf(season, player.id);
  const top = x?.heroes[0]?.heroId ?? player.recentHeroes[0]?.[0] ?? 0;
  const render = top > 0 ? heroRender(top) : undefined;
  const heroes = x?.heroes.length ? x.heroes.map((h) => ({ heroId: h.heroId, n: h.games })) : player.recentHeroes.map(([heroId, games]) => ({ heroId, n: games }));
  return (
    <TeamColor team={team} className="absolute inset-0">
      <span className="tm-team-glow absolute inset-0 pointer-events-none" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {render && <img src={render} alt="" aria-hidden className="tm-render tm-in-right absolute right-[2%] bottom-[var(--tm-bottom)] h-[62%] max-w-[44%] object-contain object-bottom opacity-40 pointer-events-none" />}
      <Frame className="max-lg:!overflow-y-auto">
        <div className="shrink-0 flex items-center gap-[2.5vw] tm-in-left">
          <PlayerAvatar player={player} size={200} className="!w-[clamp(80px,20vh,220px)] !h-[clamp(80px,20vh,220px)]" ring="var(--team)" />
          <div className="min-w-0 flex-1">
            <FitText text={player.name} max={Math.max(30, Math.min(110, h * 0.09))} min={22} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} />
            <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[clamp(14px,1.1vw,19px)]" style={{ color: 'var(--ink-muted)' }}>
              <RoleIcon role={player.role} />{[player.role, player.mmr ? shared('common.mmr', { n: player.mmr }) : null].filter(Boolean).join(' · ')}
              <PlaceLink to={team.place} className="inline-flex items-center gap-2 font-semibold hover:underline underline-offset-4" style={{ color: 'var(--ink)' }}><TeamCrest team={team} size={22} />{team.name}</PlaceLink>
            </p>
          </div>
        </div>
        <div className="flex-1 min-h-0 max-lg:flex-none grid gap-[3vh] gap-x-[3vw] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="lg:min-h-0 flex flex-col gap-[3vh] [justify-content:safe_center]">
            {x && n > 0 && (
              <div className="flex flex-wrap gap-y-3 tm-in-left" style={{ animationDelay: '80ms' }}>
                <Figure value={`${x.wins}–${x.losses}`} label={shared('team.games')} />
                <Figure value={pct(x.wr)} label={shared('team.won')} />
                <Figure value={`${avg((p) => p.kills).toFixed(1)}/${avg((p) => p.deaths).toFixed(1)}/${avg((p) => p.assists).toFixed(1)}`} label="K/D/A" />
                {score !== null && <Figure value={score.toFixed(1)} label={shared('player.score')} />}
              </div>
            )}
            <div className="tm-in-up grid gap-[2.5vh]" style={{ animationDelay: '140ms' }}>
              <HeroRow tall title={x?.heroes.length ? shared('player.heroes') : shared('player.recent')} items={heroes} />
              {x?.heroes.length ? <HeroRow tall title={shared('player.recent')} items={player.recentHeroes.map(([heroId, games]) => ({ heroId, n: games }))} /> : null}
            </div>
          </div>
          <div className="lg:min-h-0 flex flex-col [justify-content:safe_center] gap-1.5">
            {perfs.slice(0, 7).map((p, i) => {
              const opp = p.radiant ? p.game.direTeam : p.game.radiantTeam;
              const m = season.match(p.game.matchId);
              const row = (
                <span className="tm-strap tm-in-right grid grid-cols-[6px_auto_minmax(0,1fr)_auto_auto] items-center gap-3 pr-4 min-h-[clamp(44px,7vh,76px)]" style={{ animationDelay: `${160 + i * 40}ms` }}>
                  <span className="h-full" style={{ background: p.win ? 'var(--win)' : 'var(--loss)' }} />
                  <HeroWide heroId={p.heroId} width={96} className="max-md:!w-16" />
                  <span className="truncate text-[clamp(13px,1.1vw,18px)] font-semibold">{opp?.name ?? '?'}</span>
                  <span className="font-logik-extended-bold tabular-nums text-[clamp(13px,1.1vw,18px)]">{p.kills}/{p.deaths}/{p.assists}</span>
                  <span className="w-[72px] text-right text-[12px] tabular-nums text-white/60">{Math.round(p.gpm)} GPM</span>
                </span>
              );
              return m ? <PlaceLink key={p.game.id} to={m.place}>{row}</PlaceLink> : <span key={p.game.id}>{row}</span>;
            })}
          </div>
        </div>
      </Frame>
    </TeamColor>
  );
}

function MatchSide({ m, side }: { m: SeasonMatch; side: 'a' | 'b' }) {
  const season = useSeason();
  const team = season.team(m[side]);
  const rec = team ? season.recordOfTeam(team.id) : null;
  const right = side === 'b';
  const body = (
    <span className={cn('flex items-center gap-[1.6vw] min-w-0', right ? 'flex-row tm-in-right' : 'flex-row-reverse text-right tm-in-left')} style={{ opacity: m.status === 'done' && m.winnerId !== m[side] ? 0.6 : 1 }}>
      <TeamCrest team={team} size={160} className="!w-[clamp(56px,14vh,170px)] !h-[clamp(56px,14vh,170px)] drop-shadow-[0_16px_36px_rgba(0,0,0,.5)]" />
      <span className="min-w-0 flex-1">
        <FitText text={name(team)} max={60} min={14} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} />
        {rec && rec.w + rec.l + rec.d > 0 && <span className="block mt-1 tabular-nums text-[clamp(12px,1vw,16px)]" style={{ color: 'var(--ink-muted)' }}>{rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}`}</span>}
      </span>
    </span>
  );
  return team ? <TeamColor team={team} className="min-w-0"><PlaceLink to={team.place} className="block">{body}</PlaceLink></TeamColor> : <div className="min-w-0">{body}</div>;
}

function Lineup({ team, game = null, right }: { team: Team; game?: { perfs: { tid: string; pid: string; heroId: number; kills: number; deaths: number; assists: number; player?: { name: string; avatar?: string | null } }[] } | null; right?: boolean }) {
  const season = useSeason();
  const phone = usePhone();
  const rows = game
    ? game.perfs.filter((p) => p.tid === team.id).map((p) => ({ key: p.pid, player: season.world.playerById.get(p.pid) ?? null, name: p.player?.name ?? shared('match.unknown'), heroId: p.heroId, kda: `${p.kills}/${p.deaths}/${p.assists}`, score: null as number | null }))
    : team.players.filter((p) => !p.substitute).slice(0, 5).map((p) => ({ key: p.id, player: p, name: p.name, heroId: 0, kda: '', score: scoreOf(season, p.id) }));
  rows.sort((a, b) => ROLES.indexOf((a.player?.role ?? 'x') as (typeof ROLES)[number]) - ROLES.indexOf((b.player?.role ?? 'x') as (typeof ROLES)[number]));
  return (
    <div className={cn('grid gap-1.5 content-center min-h-0', !phone && 'h-full')} style={phone ? undefined : { gridTemplateRows: `repeat(${rows.length}, minmax(0, 84px))` }}>
      {rows.map((r, i) => {
        const inner = (
          <span className={cn('tm-strap h-full grid items-center gap-3 px-3 min-h-[52px]', right ? 'grid-cols-[auto_minmax(0,1fr)_auto] tm-in-right' : 'grid-cols-[auto_minmax(0,1fr)_auto] tm-in-left')} style={{ animationDelay: `${100 + i * 40}ms` }}>
            {r.heroId > 0 ? <HeroWide heroId={r.heroId} width={84} /> : <PlayerAvatar player={r.player ?? { name: r.name, avatar: null }} size={48} className="max-md:!w-9 max-md:!h-9" />}
            <span className="min-w-0"><span className="block truncate font-semibold text-[clamp(13px,1vw,17px)]">{r.name}</span>{r.heroId > 0 && <span className="block truncate text-[12px] text-white/60">{heroName(r.heroId)}</span>}{!r.heroId && r.player?.role && <span className="block truncate text-[12px] text-white/60">{r.player.role}</span>}</span>
            <span className="font-logik-extended-bold tabular-nums text-[clamp(13px,1.1vw,18px)]">{r.kda || (r.score !== null ? r.score.toFixed(1) : '')}</span>
          </span>
        );
        return r.player ? <PlaceLink key={r.key} to={r.player.place} className={cn('block', !phone && 'min-h-0')}>{inner}</PlaceLink> : <span key={r.key} className={cn('block', !phone && 'min-h-0')}>{inner}</span>;
      })}
    </div>
  );
}

export function MatchCloseUp({ id }: { id: string }) {
  const t = useTranslations('v6');
  const season = useSeason();
  const { tournament } = useTournament();
  useNow(60_000);
  const m = season.match(id);
  const game = useLiveGame(m);
  if (!m) return null;
  const a = season.team(m.a);
  const b = season.team(m.b);
  const games = m.games.length && season.hasStats ? season.model.games.filter((g) => g.matchId === m.id).sort((x, y) => x.start - y.start) : [];
  const lastGame = games[games.length - 1] ?? null;
  const w = m.at === null ? null : words(m.at, season.zone);
  return (
    <Frame className="max-lg:!overflow-y-auto">
      <div className="shrink-0 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[2vw]">
        <MatchSide m={m} side="a" />
        <div className="tm-in-zoom text-center">
          {m.scoreA !== null ? <div className="font-logik-extended-bold tabular-nums leading-none text-[clamp(44px,7vw,130px)]" style={{ color: 'var(--ink-title)' }}>{m.scoreA}<span style={{ color: 'var(--ink-muted)' }}>:</span>{m.scoreB}</div>
            : m.at !== null && m.status === 'upcoming' ? <div className="font-logik-extended-bold tabular-nums leading-none text-[clamp(30px,4.4vw,80px)]" style={{ color: 'var(--ink-title)' }}><Countdown to={m.at} /></div>
              : <div className="text-[clamp(30px,4vw,64px)]" style={{ color: 'var(--ink-muted)' }}>{t('vs')}</div>}
          <div className="mt-2 text-[clamp(12px,1vw,16px)] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{m.status === 'live' && game ? `${shared('match.game', { n: game.number })} · ${clockText(game.clock)}` : w ? `${w.weekdayLong} ${w.date}, ${w.time}` : ''}</div>
          {m.status === 'live' && game && <div className="mt-2 font-logik-extended-bold tabular-nums text-[clamp(18px,1.8vw,30px)]" style={{ color: 'var(--ink-heading)' }}><LiveDot className="mr-2" />{game.radiantId === m.a ? `${game.radiantKills} : ${game.direKills}` : `${game.direKills} : ${game.radiantKills}`}</div>}
          {m.status !== 'done' && tournament?.twitchUrl && (m.status === 'live' || season.nextMatch?.id === m.id) && <a href={tournament.twitchUrl} target="_blank" rel="noopener noreferrer" className="tm-cta mt-3 inline-flex items-center gap-2 px-4 h-10 text-[14px] font-bold"><TwitchIcon width={16} height={16} />{shared('match.watch')}</a>}
        </div>
        <MatchSide m={m} side="b" />
      </div>
      {games.length > 0 && (
        <div className="shrink-0 flex flex-wrap justify-center gap-2 tm-in-up">
          {games.map((g, i) => {
            const winner = season.team(g.winnerId);
            const kills = g.radiant === m.a ? [g.radiantKills, g.direKills] : [g.direKills, g.radiantKills];
            return (
              <span key={g.id} className="tm-strap inline-flex items-center gap-3 pl-0 pr-4 h-11">
                <span className="tm-rank h-full grid place-items-center px-3 font-logik-extended-bold text-[13px] !w-auto">{shared('match.game', { n: i + 1 })}</span>
                <TeamCrest team={winner} size={24} alt={winner?.name} />
                <span className="font-logik-extended-bold tabular-nums">{kills[0]}:{kills[1]}</span>
                <span className="text-[13px] tabular-nums text-white/60">{clockText(g.duration)}</span>
                {g.mvp?.player && <span className="hidden md:inline-flex items-center gap-1.5 text-[13px] text-white/80"><PlayerAvatar player={{ name: g.mvp.player.name, avatar: g.mvp.player.avatar }} size={20} />MVP {g.mvp.player.name}</span>}
              </span>
            );
          })}
        </div>
      )}
      {a && b && (
        <div className="flex-1 min-h-[220px] max-md:flex-none grid gap-x-[3vw] gap-y-4 md:grid-cols-2">
          <Lineup team={a} game={lastGame} />
          <Lineup team={b} game={lastGame} right />
        </div>
      )}
      {!(a && b) && <p className="flex-1 grid place-items-center text-[clamp(16px,1.4vw,22px)]" style={{ color: 'var(--ink-muted)' }}>{matchContext(season, m)}</p>}
    </Frame>
  );
}

/** Terminarz as straps: the steps on top, the step's matches filling the frame. */
export function ScheduleScene({ unit: key }: { unit?: string }) {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const units = season.units;
  const at = key ? units.findIndex((u) => u.key === key) : season.unitIndex;
  const unit = units[Math.max(0, at)];
  if (!unit) return null;
  const league = season.format === 'league' && unit.matches.some((m) => m.groupId) && season.tables.length > 1;
  const calendar = season.format === 'mmr-limited';
  // Days of a calendar: this one and the next ones, as many as make a full frame.
  const days = calendar ? (() => { const out = [unit]; for (const u of units.slice(Math.max(0, at) + 1)) { if (out.length >= (box.w >= 1700 ? 3 : box.w >= 1400 ? 2 : 1) || out.reduce((n, x) => n + x.matches.length, 0) >= 12) break; out.push(u); } return out; })() : [];
  const columns: { title: string | null; list: SeasonMatch[] }[] = league
    ? season.tables.map(({ group }) => ({ title: group.name, list: unit.matches.filter((m) => m.groupId === group.id) }))
    : calendar ? days.map((d) => { const w = words(d.matches[0]?.at ?? d.start ?? 0, season.zone); return { title: `${w.weekdayLong} ${w.date}`, list: d.matches }; })
    : (() => {
      // A short round stands beside the round after it (or before it), so a wide frame is not half empty.
      const i = Math.max(0, at);
      const beside = box.w > 1100 && unit.matches.length <= 6 ? units[i + 1] ?? units[i - 1] : undefined;
      if (beside && beside.matches.length) {
        const pair = units.indexOf(beside) > i ? [unit, beside] : [beside, unit];
        return pair.map((u) => ({ title: u.label, list: u.matches }));
      }
      const half = box.w > 1100 && unit.matches.length > 8 ? Math.ceil(unit.matches.length / 2) : unit.matches.length;
      return [{ title: null, list: unit.matches.slice(0, half) }, ...(half < unit.matches.length ? [{ title: null, list: unit.matches.slice(half) }] : [])];
    })();
  // The straps grow with the frame, so a round of four still fills it.
  const most = Math.max(1, ...columns.map((c) => c.list.length + (c.title ? 1 : 0)));
  const rowH = box.h ? Math.max(48, Math.min(128, Math.floor(box.h * 0.8 / most) - 8)) : undefined;
  return (
    <Frame>
      <div className="shrink-0"><UnitStrip units={units} from={Math.max(0, at)} span={1} /></div>
      <div ref={ref} className={cn('flex-1 min-h-0 grid gap-x-[2vw] gap-y-6 [align-content:safe_center] overflow-y-auto nav-scroll', columns.length === 1 && 'w-full max-w-[1400px] mx-auto')} style={{ gridTemplateColumns: `repeat(${box.w < 760 ? 1 : columns.length}, minmax(0, 1fr))` }}>
        {columns.map((c, n) => (
          <section key={n} className={cn('min-w-0 grid gap-2', calendar ? 'content-start' : '[align-content:safe_center]')}>
            {c.title && <h3 className="tm-tag self-start justify-self-start px-3 py-1 font-logik-extended-bold uppercase text-[13px] tracking-wider">{c.title}</h3>}
            {c.list.map((m, i) => <div key={m.id} className="tm-in-left" style={{ animationDelay: `${n * 80 + i * 40}ms` }}><MatchStrap m={m} height={rowH} /></div>)}
          </section>
        ))}
      </div>
    </Frame>
  );
}

export const TEAM_VIEWS: TeamView[] = ['lineup', 'matches', 'style'];
