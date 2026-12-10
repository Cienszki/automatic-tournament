'use client';

// A team and its players, in the look of the live teams section: the wall of crests, the band in the
// team's own colour, the line-up, the matches and how it plays. All links; all follow their pane.

import { ExternalLink, Eye, HandHelping, Shield, Sparkles, Swords } from 'lucide-react';
import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { heroName } from '@/lib/stats-lab/heroes';
import { useLogoColor } from '@/components/teams-section/fit';
import type { Perf, PlayerX, TeamX } from '@/features/stats/domain/derive';
import { useMyTeam, useSeason } from '../context';
import { PlaceLink } from '../nav';
import type { Season, SeasonMatch } from '../season/season';
import { words } from '../season/time';
import type { Player, Team } from '../season/world';
import { t } from '../text';
import { FitText, Form, HeroWide, Label, LiveDot, PlayerAvatar, TeamCrest, useBox } from './basics';
import { clockText } from './matches';
import { DiscordIcon } from './links';

const ROLE_ICON: Record<string, React.ComponentType<{ className?: string }>> = { Carry: Swords, Mid: Sparkles, Offlane: Shield, 'Soft Support': HandHelping, 'Hard Support': Eye };
export function RoleIcon({ role, className }: { role: string | null; className?: string }) {
  const Icon = role ? ROLE_ICON[role] : undefined;
  return Icon ? <span title={role ?? undefined} className="inline-flex"><Icon className={cn('w-4 h-4', className)} /></span> : <span className={cn('w-4 h-4 inline-block', className)} />;
}

/** Sets `--team`, the team's colour read from its logo (else the theme's), for everything inside. */
export function TeamColor({ team, children, className }: { team: Team; children: React.ReactNode; className?: string }) {
  const color = useLogoColor(team.logoUrl ?? undefined);
  return <div className={className} style={{ ['--team' as string]: color ?? 'var(--accent)' }}>{children}</div>;
}

/** Every team's crest at once, as big as the box allows; the chosen one lit. */
export function CrestWall({ selected, maxHeight = 260, names = true, className }: { selected?: string | null; maxHeight?: number; names?: boolean; className?: string }) {
  const season = useSeason();
  const mine = useMyTeam()?.id;
  const [ref, box] = useBox<HTMLUListElement>();
  const n = season.teams.length;
  const layout = useMemo(() => {
    const gap = 6;
    const nameH = names ? 30 : 0;
    let best = { cols: Math.max(1, Math.min(n, 6)), logo: 44 };
    if (!box.w || !n) return best;
    best = { cols: n, logo: 0 };
    for (let rows = 1; rows <= 8; rows++) {
      const cols = Math.ceil(n / rows);
      const logo = Math.floor(Math.min(112, (box.w - gap * (cols - 1)) / cols - 14, (maxHeight - gap * (rows - 1)) / rows - nameH));
      if (logo > best.logo) best = { cols, logo };
      if (logo >= 72) break;
    }
    return best.logo >= 34 ? best : { cols: Math.max(3, Math.floor(box.w / 76)), logo: 44 };
  }, [box.w, n, maxHeight, names]);
  return (
    <ul ref={ref} className={cn('grid gap-1.5', className)} style={{ gridTemplateColumns: `repeat(${layout.cols}, minmax(0,1fr))` }}>
      {season.teams.map((x) => {
        const on = x.id === selected;
        return (
          <li key={x.id} className="min-w-0">
            <PlaceLink to={x.place} title={x.name} aria-label={names ? undefined : x.name}
              className={cn('flex flex-col items-center min-w-0 py-1 transition-opacity duration-200 hover:opacity-100 focus-visible:opacity-100 outline-none focus-visible:ring-2 ring-[var(--accent)]', on || !selected ? 'opacity-100' : 'opacity-60')}>
              <span className="relative flex items-center justify-center" style={{ width: layout.logo, height: layout.logo }}>
                {on && <span className="absolute inset-[-12%] rounded-full" style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--team, var(--accent)) 45%, transparent), transparent 70%)' }} />}
                <TeamCrest team={x} size={layout.logo} className="relative" />
              </span>
              {names && <span className="w-full mt-1 px-0.5 text-center h-[26px]"><FitText text={x.name} max={12} min={9} lines={2} className="font-semibold" style={{ color: on ? 'var(--ink-heading)' : 'var(--ink)' }} /></span>}
              <span className="h-[2px] mt-0.5 w-3/5" style={{ background: on ? 'var(--team, var(--accent))' : mine === x.id ? 'var(--accent)' : 'transparent' }} />
            </PlaceLink>
          </li>
        );
      })}
    </ul>
  );
}

function Big({ k, v, color }: { k: string; v: string; color?: string }) {
  return (
    <span className="flex flex-col pr-3 mr-3 sm:pr-4 sm:mr-4 border-r last:border-r-0 last:mr-0 border-white/15">
      <span className="font-logik-extended-bold tabular-nums leading-none text-[19px] lg:text-[26px] whitespace-nowrap" style={{ color }}>{v}</span>
      <span className="mt-1 text-[12px] text-white/65">{k}</span>
    </span>
  );
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
export const wrColor = (wr: number) => `color-mix(in srgb, #3fbf7f ${Math.round(Math.max(0, Math.min(1, (wr - 0.3) / 0.4)) * 100)}%, #e5534b)`;
export const statsTeam = (season: Season, id: string): TeamX | null => (season.hasStats ? season.model.teamById.get(id) ?? null : null);
export const statsPlayer = (season: Season, id: string): PlayerX | null => (season.hasStats ? season.model.playerById.get(id) ?? null : null);
/** A player's average performance score so far; null before a scored game. */
export function scoreOf(season: Season, id: string): number | null {
  const perfs = statsPlayer(season, id)?.perfs.filter((p) => Number.isFinite(p.score)) ?? [];
  return perfs.length ? perfs.reduce((s, p) => s + p.score, 0) / perfs.length : null;
}

/** The band: crest, name, numbers, form, the captain, and the next and last match. Always dark, in the team's colour. */
export function TeamBand({ team, compact }: { team: Team; compact?: boolean }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  const rec = season.recordOfTeam(team.id);
  const row = season.tableOf(team.id)?.rows.find((r) => r.team.id === team.id);
  const played = rec.w + rec.d + rec.l > 0;
  const next = season.nextOf(team.id);
  const last = season.lastOf(team.id);
  const kicker = [team.tag && `[${team.tag}]`, season.has.groups && season.drawn ? team.group?.name : null, row && row.played > 0 ? t('team.place', { n: season.rankOf(team.id) }) : null].filter(Boolean).join('  ');
  return (
    <section className="relative overflow-hidden text-white shrink-0" style={{ background: '#0b0b10' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {team.logoUrl && <img src={team.logoUrl} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover scale-150" style={{ filter: 'blur(44px) brightness(.5) saturate(1.5)' }} />}
      <span className="absolute inset-0" aria-hidden style={{ background: 'radial-gradient(ellipse 60% 100% at 12% 50%, color-mix(in srgb, var(--team) 42%, transparent), transparent 70%), linear-gradient(90deg, rgba(0,0,0,.76), rgba(0,0,0,.5) 55%, rgba(0,0,0,.35)), linear-gradient(0deg, rgba(0,0,0,.55), transparent 45%)' }} />
      <span className="absolute inset-x-0 bottom-0 h-[3px]" aria-hidden style={{ background: 'var(--team)' }} />
      <div className={cn('relative site-gutter flex flex-col sm:flex-row sm:items-center gap-x-8 gap-y-3', compact ? 'py-4' : 'py-5 lg:py-7')}>
        <TeamCrest team={team} size={compact ? 84 : 150} className={cn('drop-shadow-[0_10px_30px_rgba(0,0,0,.6)]', !compact && 'max-lg:!w-24 max-lg:!h-24')} />
        <div className="flex-1 min-w-0 w-full">
          {kicker && <p className="text-[13px] whitespace-pre-wrap" style={{ color: 'color-mix(in srgb, var(--team) 55%, #fff)' }}>{kicker}</p>}
          <h1 data-screen-title tabIndex={-1} className="mt-1"><FitText text={team.name} max={compact ? 34 : 60} min={20} lines={2} className="font-logik-extended-bold uppercase" /></h1>
          {team.motto && <p className="text-sm text-white/70 italic mt-1 line-clamp-2">„{team.motto}”</p>}
          <div className="flex flex-wrap gap-y-3 mt-3">
            {played && <Big k={t('team.series')} v={rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}`} />}
            {x && x.games.length > 0 && <><Big k={t('team.games')} v={`${x.wins}–${x.losses}`} /><Big k={t('team.won')} v={pct(x.wr)} color={wrColor(x.wr)} /></>}
            {team.totalMmr > 0 && <Big k={t('team.mmr')} v={team.totalMmr.toLocaleString('pl-PL')} />}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-3 text-[14px]">
            {row && row.form.length > 0 && <Form results={row.form} />}
            {team.captainDiscord && <span className="inline-flex items-center gap-2 min-w-0"><span className="text-white/60">{t('team.captain')}</span><DiscordIcon width={15} height={15} className="opacity-70 shrink-0" /><span className="truncate font-bold">{team.captainDiscord}</span></span>}
          </div>
        </div>
        {season.drawn && (
          <div className="sm:w-[240px] lg:w-[300px] shrink-0 sm:pl-6 sm:border-l border-white/15 grid gap-3 max-sm:grid-cols-2">
            <BandMatch title={t(next?.status === 'live' ? 'common.live' : 'team.next')} m={next} team={team} empty={t('team.noNext')} />
            {last && <BandMatch title={t('team.last')} m={last} team={team} />}
          </div>
        )}
      </div>
    </section>
  );
}

function BandMatch({ title, m, team, empty }: { title: string; m: SeasonMatch | null; team: Team; empty?: string }) {
  const season = useSeason();
  if (!m) return <p className="text-[14px] text-white/65"><span className="block text-[12px] text-white/55">{title}</span>{empty}</p>;
  const opp = season.opponent(m, team.id);
  const w = m.at === null ? null : words(m.at, season.zone);
  const result = season.resultFor(m, team.id);
  const color = result === 'W' ? '#5fd79b' : result === 'L' ? '#ff8a80' : '#fff';
  return (
    <PlaceLink to={m.place} className="block min-w-0 group">
      <span className="flex items-center gap-1.5 text-[12px] text-white/60">{m.status === 'live' && <LiveDot />}{title}</span>
      <span className="flex items-center gap-2.5 mt-1 min-w-0">
        <TeamCrest team={opp} size={30} />
        <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold group-hover:underline underline-offset-4">{opp?.name ?? t('common.tbd')}</span>{w && <span className="block text-[12px] tabular-nums text-white/65">{w.weekday} {w.date}, {w.time}</span>}</span>
        {m.scoreA !== null && <span className="font-logik-extended-bold tabular-nums text-lg" style={{ color }}>{m.a === team.id ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`}</span>}
      </span>
    </PlaceLink>
  );
}

export function RosterList({ team, selected }: { team: Team; selected?: string | null }) {
  const season = useSeason();
  const scores = new Map(team.players.map((p) => [p.id, scoreOf(season, p.id)]));
  const best = Math.max(...[...scores.values()].map((x) => x ?? -99));
  return (
    <div>
      <Label color="var(--team)">{t('team.roster')}</Label>
      {!team.players.length && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('team.noRoster')}</p>}
      <ul>
        {team.players.map((p) => {
          const x = statsPlayer(season, p.id);
          const heroes = x?.heroes.length ? x.heroes.map((h) => h.heroId) : p.recentHeroes.map((h) => h[0]);
          const s = scores.get(p.id) ?? null;
          const on = p.id === selected;
          return (
            <li key={p.id} style={{ borderBottom: '1px solid var(--line)', background: on ? 'color-mix(in srgb, var(--team) 14%, transparent)' : undefined, boxShadow: on ? 'inset 3px 0 0 var(--team)' : undefined }}>
              <PlaceLink to={p.place} replace={!!selected} className="flex items-center gap-3 min-h-[56px] px-2 hover:bg-[var(--wash)]">
                <span style={{ color: 'var(--ink-muted)' }}><RoleIcon role={p.role} /></span>
                <PlayerAvatar player={p} size={40} ring={s !== null && s === best ? 'var(--team)' : undefined} />
                <span className="flex-1 min-w-0"><span className="block truncate font-bold">{p.name}</span><span className="block truncate text-[12px]" style={{ color: 'var(--ink-muted)' }}>{[p.substitute ? t('team.substitute') : null, p.mmr ? t('common.mmr', { n: p.mmr }) : null].filter(Boolean).join(' · ')}</span></span>
                <span className="hidden min-[400px]:flex gap-1">{heroes.slice(0, 2).map((h) => <HeroWide key={h} heroId={h} width={44} />)}</span>
                <span className="w-10 text-right font-logik-extended-bold tabular-nums" style={{ color: s !== null && s === best ? 'var(--ink-heading)' : 'var(--ink)' }}>{s === null ? '' : s.toFixed(1)}</span>
              </PlaceLink>
            </li>
          );
        })}
      </ul>
      {team.coach && <p className="pt-2 text-[14px]"><span style={{ color: 'var(--ink-muted)' }}>{t('team.coach')} </span><b>{team.coach}</b></p>}
    </div>
  );
}

/** The team's series, the next ones first. */
export function TeamMatches({ team, limit }: { team: Team; limit?: number }) {
  const season = useSeason();
  const mine = season.matchesOf(team.id);
  const list = [...mine.filter((m) => m.status !== 'done'), ...mine.filter((m) => m.status === 'done').sort((a, b) => b.end - a.end)].slice(0, limit);
  return (
    <div>
      <Label color="var(--team)" right={mine.length ? t('common.matches', { n: mine.length }) : undefined}>{t('team.matches')}</Label>
      {!list.length && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('team.noMatches')}</p>}
      <ul>
        {list.map((m) => {
          const opp = season.opponent(m, team.id);
          const r = season.resultFor(m, team.id);
          const w = m.at === null ? null : words(m.at, season.zone);
          return (
            <li key={m.id} style={{ borderBottom: '1px solid var(--line)' }}>
              <PlaceLink to={m.place} className="flex items-center gap-2.5 min-h-[40px] px-1 hover:bg-[var(--wash)]">
                <span className="w-[3px] self-stretch my-1.5" style={{ background: r === 'W' ? 'var(--win)' : r === 'L' ? 'var(--loss)' : r === 'D' ? '#e0a03c' : m.status === 'live' ? 'var(--live)' : 'var(--line-strong)' }} />
                <TeamCrest team={opp} size={24} />
                <span className="flex-1 min-w-0 truncate text-[14px]">{opp?.name ?? t('common.tbd')}</span>
                {m.scoreA !== null
                  ? <span className="font-logik-extended-bold tabular-nums" style={{ color: r === 'W' ? 'var(--win)' : r === 'L' ? 'var(--loss)' : undefined }}>{m.a === team.id ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`}</span>
                  : <span className="text-[13px] tabular-nums" style={{ color: 'var(--ink-heading)' }}>{w ? `${w.weekday} ${w.date}, ${w.time}` : t('schedule.toBeSet')}</span>}
                {m.scoreA !== null && <span className="w-11 text-right text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w?.date}</span>}
              </PlaceLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function HeroStrip({ title, items }: { title: string; items: { heroId: number; n: number }[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="text-[12px] mb-1" style={{ color: 'var(--ink-muted)' }}>{title}</p>
      <div className="grid grid-cols-5 gap-1.5">
        {items.slice(0, 5).map((h) => (
          <span key={h.heroId} className="relative block" title={heroName(h.heroId)}><HeroWide heroId={h.heroId} width="100%" /><span className="absolute bottom-0 right-0 text-[11px] font-bold bg-black/75 text-white px-1 tabular-nums">{h.n}</span></span>
        ))}
      </div>
    </div>
  );
}

function Numbers({ items }: { items: { k: string; v: string; color?: string }[] }) {
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((x, i) => (
        <span key={x.k} className={cn('flex flex-col min-w-0', i > 0 && 'pl-3 border-l')} style={{ borderColor: 'var(--line)' }}>
          <FitText text={x.v} max={21} min={8} className="font-logik-extended-bold tabular-nums whitespace-nowrap" style={{ color: x.color ?? 'var(--ink-heading)' }} />
          <span className="text-[12px] truncate" style={{ color: 'var(--ink-muted)' }}>{x.k}</span>
        </span>
      ))}
    </div>
  );
}

/** How the team plays; before its first game, its players' heroes in public games. */
export function TeamStyle({ team }: { team: Team }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  if (!x || !x.games.length) {
    return (
      <div>
        <Label color="var(--team)">{t('team.before')}</Label>
        <ul className="grid gap-1.5">
          {team.players.filter((p) => p.recentHeroes.length || p.allHeroes.length).map((p) => (
            <li key={p.id} className="flex items-center gap-3"><span className="w-24 shrink-0 truncate text-[13px] font-semibold">{p.name}</span><span className="flex-1 grid grid-cols-5 gap-1">{(p.recentHeroes.length ? p.recentHeroes : p.allHeroes).map(([h]) => <HeroWide key={h} heroId={h} width="100%" />)}</span></li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      <div>
        <Label color="var(--team)">{t('team.style')}</Label>
        <Numbers items={[
          { k: t('team.length'), v: clockText(Math.round(x.avg.duration)) }, { k: t('team.kills'), v: x.avg.kills.toFixed(1) },
          { k: 'Radiant', v: x.radiant.games ? pct(x.radiant.wins / x.radiant.games) : '–' }, { k: 'Dire', v: x.dire.games ? pct(x.dire.wins / x.dire.games) : '–' },
        ]} />
      </div>
      <HeroStrip title={t('team.picks')} items={x.heroPicks.map((h) => ({ heroId: h.heroId, n: h.games }))} />
      <HeroStrip title={t('team.bansAgainst')} items={x.bansAgainst.map((b) => ({ heroId: b.heroId, n: b.count }))} />
      <HeroStrip title={t('team.bansBy')} items={x.bansBy.map((b) => ({ heroId: b.heroId, n: b.count }))} />
    </div>
  );
}

const steam32 = (id: string) => { try { return String(BigInt(id) - BigInt(76561197960265728)); } catch { return null; } };

/** A player: numbers, heroes, and every game played. */
export function PlayerPanel({ player, heading = true }: { player: Player; heading?: boolean }) {
  const season = useSeason();
  const x = statsPlayer(season, player.id);
  const perfs: Perf[] = useMemo(() => [...(x?.perfs ?? [])].sort((a, b) => b.game.start - a.game.start), [x]);
  const n = perfs.length;
  const avg = (f: (p: Perf) => number) => (n ? perfs.reduce((s, p) => s + f(p), 0) / n : 0);
  const score = scoreOf(season, player.id);
  const id32 = /^\d{17}$/.test(player.id) ? steam32(player.id) : null;
  const links = id32 ? [['Steam', `https://steamcommunity.com/profiles/${player.id}`], ['Dotabuff', `https://www.dotabuff.com/players/${id32}`], ['OpenDota', `https://www.opendota.com/players/${id32}`]] : [];
  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
      <div className="grid gap-4 content-start">
        <div className="flex items-center gap-4">
          <PlayerAvatar player={player} size={84} ring="var(--team)" />
          <div className="min-w-0 flex-1">
            {heading ? <h1 data-screen-title tabIndex={-1}><FitText text={player.name} max={30} min={15} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} /></h1> : <FitText text={player.name} max={26} min={14} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} />}
            <p className="flex flex-wrap items-center gap-x-2 text-[14px] mt-0.5" style={{ color: 'var(--ink-muted)' }}><RoleIcon role={player.role} />{[player.role, player.mmr ? t('common.mmr', { n: player.mmr }) : null].filter(Boolean).join(' · ')}</p>
            <p className="flex flex-wrap gap-x-4 mt-1">{links.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-2.5 text-[13px] hover:underline underline-offset-4">{name}<ExternalLink className="w-3 h-3 opacity-60" aria-hidden /></a>)}</p>
          </div>
        </div>
        {x && n > 0 && <Numbers items={[
          { k: t('team.games'), v: `${x.wins}–${x.losses}` }, { k: t('team.won'), v: pct(x.wr), color: wrColor(x.wr) },
          { k: 'K/D/A', v: `${avg((p) => p.kills).toFixed(1)}/${avg((p) => p.deaths).toFixed(1)}/${avg((p) => p.assists).toFixed(1)}` }, { k: t('player.score'), v: score === null ? '–' : score.toFixed(1) },
        ]} />}
        {x && <HeroStrip title={t('player.heroes')} items={x.heroes.map((h) => ({ heroId: h.heroId, n: h.games }))} />}
        <HeroStrip title={t('player.recent')} items={player.recentHeroes.map(([heroId, games]) => ({ heroId, n: games }))} />
        <HeroStrip title={t('player.overall')} items={player.allHeroes.map(([heroId, games]) => ({ heroId, n: games }))} />
      </div>
      <div className="min-w-0">
        <Label color="var(--team)" right={n ? t('common.games', { n }) : undefined}>{t('player.history')}</Label>
        {!n && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('player.noGames')}</p>}
        <ul>
          {perfs.map((p) => {
            const opp = p.radiant ? p.game.direTeam : p.game.radiantTeam;
            const m = season.match(p.game.matchId);
            const row = (
              <span className="flex items-center gap-2.5 min-h-[38px] px-1">
                <span className="w-[3px] self-stretch my-1.5" style={{ background: p.win ? 'var(--win)' : 'var(--loss)' }} />
                <HeroWide heroId={p.heroId} width={46} />
                <span className="flex-1 min-w-0 truncate text-[14px]">{opp?.name ?? '?'}</span>
                <span className="font-logik-extended-bold tabular-nums text-[13px]">{p.kills}/{p.deaths}/{p.assists}</span>
                <span className="w-16 text-right text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{Math.round(p.gpm)} GPM</span>
              </span>
            );
            return <li key={p.game.id} style={{ borderBottom: '1px solid var(--line)' }}>{m ? <PlaceLink to={m.place} className="block hover:bg-[var(--wash)]">{row}</PlaceLink> : row}</li>;
          })}
        </ul>
      </div>
    </div>
  );
}
