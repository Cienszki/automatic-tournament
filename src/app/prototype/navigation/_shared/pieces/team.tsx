'use client';

// A team and its players, in the look of the live teams section: the wall of crests, the band in the
// team's own colour, the line-up, the matches and how it plays. All links; all follow their pane.

import { Check, Copy, ExternalLink, Eye, HandHelping, Shield, Sparkles, Swords } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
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
import { FitText, HeroWide, Label, LiveDot, PlayerAvatar, TeamCrest, useBox } from './basics';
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

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** A win rate on the page (rule 5: the theme's mark for winning, grey for losing; never green or red). */
export const wrColor = (wr: number) => (wr >= 0.5 ? 'var(--mark)' : 'var(--ink-muted)');
/** The same on the always-dark band: the accent lifted toward white, or a grey. */
export const bandWrColor = (wr: number) => (wr >= 0.5 ? BAND_LIT : 'rgba(255,255,255,.5)');
/** A result as a colour: the winner lit in the theme's mark, the loser greyed. */
export const resultColor = (r: 'W' | 'D' | 'L' | null): string | undefined => (r === 'W' ? 'var(--mark)' : r === 'L' ? 'var(--ink-muted)' : undefined);
/** The accent, lifted toward white so it reads on the dark band whatever the organizer chose. */
export const BAND_LIT = 'color-mix(in srgb, var(--accent) 55%, #fff)';
/** The team's colour lifted toward white, for words on the band (the live site's kicker). */
const TEAM_LIT = 'color-mix(in srgb, var(--team) 65%, #fff)';

export const statsTeam = (season: Season, id: string): TeamX | null => (season.hasStats ? season.model.teamById.get(id) ?? null : null);
export const statsPlayer = (season: Season, id: string): PlayerX | null => (season.hasStats ? season.model.playerById.get(id) ?? null : null);
/** A player's average performance score so far; null before a scored game. */
export function scoreOf(season: Season, id: string): number | null {
  const perfs = statsPlayer(season, id)?.perfs.filter((p) => Number.isFinite(p.score)) ?? [];
  return perfs.length ? perfs.reduce((s, p) => s + p.score, 0) / perfs.length : null;
}
/** The team's players' average score per game, the formula of the rankings (the live header's "Punkty fantasy"). */
export function teamScoreOf(season: Season, team: Team): number | null {
  const perfs = team.players.flatMap((p) => statsPlayer(season, p.id)?.perfs ?? []).filter((p) => Number.isFinite(p.score));
  return perfs.length ? perfs.reduce((s, p) => s + p.score, 0) / perfs.length : null;
}
/** Form is shown from this many games on: one tick alone reads like a glitch. */
export const FORM_MIN = 3;

/**
 * Behind a team, as the live team header draws it: the dark base, the crest blurred into a glow of its
 * own colours, a light of the team's colour behind the crest, the crest again as a large faded mark
 * at the right, and the gradients that keep the words readable. `glow` is where the light sits.
 */
export function TeamBackdrop({ team, glow = '12% 50%', mark = true, className }: { team: Team; glow?: string; mark?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn('absolute inset-0 overflow-hidden', className)} style={{ background: '#0b0b10' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {team.logoUrl && <img src={team.logoUrl} alt="" className="absolute inset-0 w-full h-full object-cover scale-150" style={{ filter: 'blur(48px) brightness(.55) saturate(1.6)' }} />}
      <span className="absolute inset-0" style={{ background: `radial-gradient(ellipse 55% 90% at ${glow}, color-mix(in srgb, var(--team) 45%, transparent), transparent 70%)` }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {mark && team.logoUrl && <img src={team.logoUrl} alt="" className="absolute right-[-4%] top-1/2 -translate-y-1/2 h-[170%] aspect-square object-contain opacity-[0.07]" />}
      <span className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(0,0,0,.78) 0%, rgba(0,0,0,.55) 55%, rgba(0,0,0,.35) 100%), linear-gradient(0deg, rgba(0,0,0,.55), transparent 45%)' }} />
    </span>
  );
}

function Big({ k, v, color, small }: { k: string; v: string; color?: string; small?: boolean }) {
  return (
    <span className="flex flex-col px-3.5 first:pl-0 border-l first:border-l-0 border-white/15">
      <span className={cn('font-logik-extended-bold tabular-nums leading-none whitespace-nowrap', small ? 'text-[21px]' : 'text-[28px]')} style={{ color }}>{v}</span>
      <span className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-white/55 whitespace-nowrap">{k}</span>
    </span>
  );
}

/** The last games as bars, oldest first: wins lit, losses grey. */
export function FormBars({ form, max = 20, lit = BAND_LIT, dim = 'rgba(255,255,255,.22)' }: { form: readonly boolean[]; max?: number; lit?: string; dim?: string }) {
  const shown = form.slice(-max);
  return (
    <span className="inline-flex gap-[3px] w-max" role="img" aria-label={`${t('teamPage.form')}: ${shown.map((w) => (w ? 'W' : 'P')).join(' ')}`} title={t('teamPage.form')}>
      {shown.map((w, i) => <span key={i} className="w-1.5 h-3.5" style={{ background: w ? lit : dim }} />)}
    </span>
  );
}

/** The captain's Discord name, with a button that copies it (the live header's "Kapitan"). */
export function CaptainCopy({ name, light }: { name: string; light?: boolean }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const id = window.setTimeout(() => setCopied(false), 1600); return () => window.clearTimeout(id); }, [copied]);
  return (
    <span className="inline-flex items-center gap-2 min-w-0 text-[13px]">
      <span className={cn('text-[10px] uppercase tracking-[0.2em] shrink-0', light ? 'text-white/50' : '')} style={light ? undefined : { color: 'var(--ink-muted)' }}>{t('team.captain')}</span>
      <DiscordIcon width={15} height={15} className="opacity-70 shrink-0" />
      <span className="truncate font-bold">{name}</span>
      <button type="button" onClick={() => { void navigator.clipboard?.writeText(name).catch(() => {}); setCopied(true); }} aria-label={copied ? t('teamPage.copied') : t('teamPage.copy')} title={copied ? t('teamPage.copied') : t('teamPage.copy')}
        className={cn('shrink-0 inline-flex items-center justify-center w-7 h-7 -my-1 rounded-full transition-colors', light ? 'hover:bg-white/10' : 'hover:bg-[var(--wash)]')}>
        {copied ? <Check className="w-3.5 h-3.5" aria-hidden /> : <Copy className="w-3.5 h-3.5 opacity-70" aria-hidden />}
      </button>
      <span aria-live="polite" className="sr-only">{copied ? t('teamPage.copied') : ''}</span>
    </span>
  );
}

/** The words of the band: kicker, name, motto, the numbers, then the form and the captain. White on the dark band. */
export function TeamHead({ team, size = 'wide' }: { team: Team; size?: 'wide' | 'band' | 'compact' }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  const rec = season.recordOfTeam(team.id);
  const row = season.tableOf(team.id)?.rows.find((r) => r.team.id === team.id);
  const played = rec.w + rec.d + rec.l > 0;
  const score = x && x.games.length > 0 ? teamScoreOf(season, team) : null;
  const status = !season.drawn && ['verified', 'pending', 'rejected'].includes(team.status) ? t(`teamPage.status.${team.status}`) : null;
  const kicker = [team.tag && `[${team.tag}]`, season.has.groups && season.drawn ? team.group?.name : null, row && row.played > 0 ? t('team.place', { n: season.rankOf(team.id) }) : null, status].filter(Boolean) as string[];
  const small = size !== 'wide';
  const avg = team.players.filter((p) => p.mmr).length ? Math.round(team.players.reduce((s, p) => s + (p.mmr ?? 0), 0) / team.players.filter((p) => p.mmr).length) : 0;
  const numbers = [
    played && { k: t('teamPage.record'), v: rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}` },
    x && x.games.length > 0 && { k: t('team.games'), v: `${x.wins}–${x.losses}` },
    x && x.games.length > 0 && { k: t('team.won'), v: pct(x.wr), color: bandWrColor(x.wr) },
    score !== null && { k: t('teamPage.fantasy'), v: score.toFixed(1) },
    team.totalMmr > 0 && { k: t('team.mmr'), v: team.totalMmr.toLocaleString('pl-PL') },
    !season.drawn && avg > 0 && { k: t('teamPage.avgMmr'), v: avg.toLocaleString('pl-PL') },
  ].filter(Boolean) as { k: string; v: string; color?: string }[];
  const form = x && x.form.length >= FORM_MIN ? x.form : null;
  return (
    <div className="min-w-0 w-full">
      {kicker.length > 0 && <p className="text-[11px] uppercase tracking-[0.3em] flex flex-wrap gap-x-3" style={{ color: TEAM_LIT }}>{kicker.map((k) => <span key={k}>{k}</span>)}</p>}
      <h1 data-screen-title tabIndex={-1} className="mt-1.5 outline-none"><FitText text={team.name} max={size === 'wide' ? 56 : size === 'compact' ? 34 : 44} min={18} lines={2} className="font-logik-extended-bold uppercase leading-[0.95]" /></h1>
      {team.motto && <p className="text-sm text-white/65 italic mt-1.5 line-clamp-1" title={team.motto}>„{team.motto}”</p>}
      {numbers.length > 0 && <div className={cn('flex flex-wrap gap-y-3', small ? 'mt-3' : 'mt-4')}>{numbers.map((n) => <Big key={n.k} {...n} small={small} />)}</div>}
      {(form || team.captainDiscord) && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-3">
          {form && <FormBars form={form} max={size === 'wide' ? 20 : 14} />}
          {team.captainDiscord && <CaptainCopy name={team.captainDiscord} light />}
        </div>
      )}
    </div>
  );
}

/**
 * The band: the team's header on its own (a phone, a team without the stripes). Always dark, in the
 * team's colours. `swap`: a design's way of changing teams (its CSS animates `.v9-swap-in` under
 * `[data-swap]`); without it the words rise as screens do.
 */
export function TeamBand({ team, compact, swap }: { team: Team; compact?: boolean; swap?: string }) {
  return (
    <section className="v9-teamband relative overflow-hidden text-white shrink-0" data-swap={swap}>
      <TeamBackdrop team={team} />
      <span className="absolute inset-x-0 bottom-0 h-[3px]" aria-hidden style={{ background: 'var(--team)' }} />
      <div key={team.id} className={cn(swap ? 'v9-swap-in' : 'nav-in', 'relative site-gutter flex flex-col sm:flex-row sm:items-center gap-x-8 gap-y-3', compact ? 'py-4' : 'py-5 lg:py-7')}>
        <TeamCrest team={team} size={compact ? 84 : 150} className={cn('drop-shadow-[0_10px_30px_rgba(0,0,0,.6)]', !compact && 'max-lg:!w-24 max-lg:!h-24')} />
        <TeamHead team={team} size={compact ? 'compact' : 'band'} />
      </div>
    </section>
  );
}

export function RosterList({ team, selected }: { team: Team; selected?: string | null }) {
  const season = useSeason();
  const scores = new Map(team.players.map((p) => [p.id, scoreOf(season, p.id)]));
  const best = Math.max(...[...scores.values()].map((x) => x ?? -99));
  return (
    <div>
      <Label color="var(--team)" right={[...scores.values()].some((x) => x !== null) ? <span className="pr-2">{t('player.score')}</span> : undefined}>{t('team.roster')}</Label>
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

/** Upcoming and live first (soonest first), then played (newest first). */
export function teamMatchList(season: Season, teamId: string): SeasonMatch[] {
  const mine = season.matchesOf(teamId).filter((m) => m.status !== 'bye');
  const ahead = mine.filter((m) => m.status !== 'done').sort((a, b) => (a.status === 'live' ? -1 : b.status === 'live' ? 1 : (a.at ?? Infinity) - (b.at ?? Infinity)));
  return [...ahead, ...mine.filter((m) => m.status === 'done').sort((a, b) => b.end - a.end)];
}

/** The team's series: the next one first, marked as next (or live), then the rest. */
export function TeamMatches({ team, limit }: { team: Team; limit?: number }) {
  const season = useSeason();
  const all = teamMatchList(season, team.id);
  const list = all.slice(0, limit);
  const next = season.nextOf(team.id);
  return (
    <div>
      <Label color="var(--team)" right={all.length ? t('common.matches', { n: all.length }) : undefined}>{t('team.matches')}</Label>
      {!list.length && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('team.noMatches')}</p>}
      <ul>
        {list.map((m) => {
          const opp = season.opponent(m, team.id);
          const r = season.resultFor(m, team.id);
          const w = m.at === null ? null : words(m.at, season.zone);
          const isNext = m.id === next?.id;
          const live = m.status === 'live';
          const score = m.scoreA !== null ? (m.a === team.id ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`) : null;
          return (
            <li key={m.id} style={{ borderBottom: '1px solid var(--line)', background: isNext ? 'linear-gradient(90deg, color-mix(in srgb, var(--team) 14%, transparent), transparent 80%)' : undefined }}>
              <PlaceLink to={m.place} className={cn('flex items-center gap-2.5 px-1 hover:bg-[var(--wash)]', isNext ? 'min-h-[60px]' : 'min-h-[40px]')}>
                <span className="w-[3px] self-stretch my-1.5" style={{ background: isNext ? (live ? 'var(--live)' : 'var(--team)') : r === 'W' ? 'var(--mark)' : r ? 'var(--line-strong)' : 'var(--line)' }} />
                <TeamCrest team={opp} size={isNext ? 32 : 24} />
                <span className="flex-1 min-w-0">
                  {isNext && <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em]" style={{ color: live ? 'var(--live)' : 'var(--mark)' }}>{live && <LiveDot />}{live ? t('common.live') : t('teamPage.next')}</span>}
                  <span className={cn('block truncate', isNext ? 'text-[15px] font-semibold' : 'text-[14px]')} style={isNext ? { color: 'var(--ink-heading)' } : undefined}>{opp?.name ?? t('common.tbd')}</span>
                </span>
                {score !== null && (m.status === 'done' || live)
                  ? <span className="font-logik-extended-bold tabular-nums" style={{ color: live ? 'var(--ink-heading)' : resultColor(r) ?? 'var(--ink)' }}>{score}</span>
                  : <span className="text-[13px] tabular-nums text-right" style={{ color: isNext ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{w ? `${w.weekday} ${w.date}, ${w.time}` : t('schedule.toBeSet')}</span>}
                {m.status === 'done' && <span className="w-11 text-right text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w?.date}</span>}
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
          <span className="text-[12px] leading-tight mt-0.5" style={{ color: 'var(--ink-muted)' }}>{x.k}</span>
        </span>
      ))}
    </div>
  );
}

/**
 * How the team plays; before its first game, its players' heroes in public games. `wide`: the numbers
 * and picks beside the bans, for a column twice as wide (a team with few matches).
 */
export function TeamStyle({ team, wide }: { team: Team; wide?: boolean }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  if (!x || !x.games.length) {
    return (
      <div>
        <Label color="var(--team)">{t('team.before')}</Label>
        <ul className={cn('grid gap-1.5', wide && 'xl:grid-cols-2 xl:gap-x-10')}>
          {team.players.filter((p) => p.recentHeroes.length || p.allHeroes.length).map((p) => (
            <li key={p.id} className="flex items-center gap-3"><span className="w-24 shrink-0 truncate text-[13px] font-semibold">{p.name}</span><span className="flex-1 max-w-[560px] grid grid-cols-5 gap-1">{(p.recentHeroes.length ? p.recentHeroes : p.allHeroes).map(([h]) => <HeroWide key={h} heroId={h} width="100%" />)}</span></li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div>
      <Label color="var(--team)">{t('team.style')}</Label>
      <div className={cn('grid gap-4', wide && 'xl:grid-cols-2 xl:gap-x-10')}>
        <div className="grid gap-4 content-start">
          <Numbers items={[
            { k: t('team.length'), v: clockText(Math.round(x.avg.duration)) }, { k: t('team.kills'), v: x.avg.kills.toFixed(1) },
            { k: t('teamPage.winRadiant'), v: x.radiant.games ? pct(x.radiant.wins / x.radiant.games) : '–' }, { k: t('teamPage.winDire'), v: x.dire.games ? pct(x.dire.wins / x.dire.games) : '–' },
          ]} />
          <HeroStrip title={t('team.picks')} items={x.heroPicks.map((h) => ({ heroId: h.heroId, n: h.games }))} />
        </div>
        <div className="grid gap-4 content-start">
          <HeroStrip title={t('team.bansAgainst')} items={x.bansAgainst.map((b) => ({ heroId: b.heroId, n: b.count }))} />
          <HeroStrip title={t('team.bansBy')} items={x.bansBy.map((b) => ({ heroId: b.heroId, n: b.count }))} />
        </div>
      </div>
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
                <span className="w-[3px] self-stretch my-1.5" style={{ background: p.win ? 'var(--mark)' : 'var(--line-strong)' }} />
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
