'use client';

// A team and its players, in the look of the live teams section: the wall of crests, the band in the
// team's own colour, the line-up, the matches and how it plays. All links; all follow their pane.

import { Ban, Check, Copy, TriangleAlert } from 'lucide-react';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useLogoColor } from '@/components/teams-section/fit';
import { useMyTeam, useSeason } from '../context';
import { mmrOf, standingOf, teamMmr, type Standing } from '../fixtures/teams';
import { PlaceLink } from '../nav';
import type { Player, Team } from '../season/world';
import { t } from '../text';
import { FitText, HeroWide, Label, PlayerAvatar, TeamCrest, useBox } from './basics';
import { DiscordIcon } from './links';
import { clockText } from './matches';
import { HeroStrip, Numbers, RoleIcon } from './teamParts';
import { BAND_LIT, bandWrColor, pct, placeAmong, scoreOf, statsPlayer, statsTeam, teamScoreOf, teamScorePlace } from './teamNumbers';
import { Tip, TipText } from './tip';

export { BAND_LIT, bandWrColor, resultColor, scoreOf, statsPlayer, statsTeam, teamScoreOf, wrColor } from './teamNumbers';
export { HeroStrip, RoleIcon } from './teamParts';
export { teamMatchList, TeamMatches } from './teamMatches';
export { PlayerPanel } from './player';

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

/** The team's colour lifted toward white, for words on the band (the live site's kicker). */
const TEAM_LIT = 'color-mix(in srgb, var(--team) 65%, #fff)';

/** Form is shown from this many games on: one tick alone reads like a glitch. */
export const FORM_MIN = 3;

/**
 * Behind a team, as the live team header draws it: the dark base, the crest blurred into a glow of its
 * own colours, a light of the team's colour behind the crest, the crest again as a large faded mark
 * at the right, and the gradients that keep the words readable. `glow` is where the light sits.
 */
export function TeamBackdrop({ team, glow = '12% 50%', mark = true, grey, className }: { team: Team; glow?: string; mark?: boolean; /** Without its colours: a team that no longer plays. */ grey?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn('absolute inset-0 overflow-hidden', className)} style={{ background: '#0b0b10', filter: grey ? 'grayscale(1)' : undefined }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {team.logoUrl && <img src={team.logoUrl} alt="" className="absolute inset-0 w-full h-full object-cover scale-150" style={{ filter: 'blur(48px) brightness(.55) saturate(1.6)' }} />}
      <span className="absolute inset-0" style={{ background: `radial-gradient(ellipse 55% 90% at ${glow}, color-mix(in srgb, var(--team) 45%, transparent), transparent 70%)` }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {mark && team.logoUrl && <img src={team.logoUrl} alt="" className="absolute right-[-4%] top-1/2 -translate-y-1/2 h-[170%] aspect-square object-contain opacity-[0.07]" />}
      <span className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(0,0,0,.78) 0%, rgba(0,0,0,.55) 55%, rgba(0,0,0,.35) 100%), linear-gradient(0deg, rgba(0,0,0,.55), transparent 45%)' }} />
    </span>
  );
}

interface BigItem { k: string; v: string; color?: string; tip?: React.ReactNode }
/** The header's numbers, as large as one line of them allows (a wide heading font, five numbers); on a phone they wrap. */
function BigNumbers({ items, max }: { items: BigItem[]; max: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const text = items.map((x) => x.v).join();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const one = () => el.lastElementChild!.getBoundingClientRect().top - el.firstElementChild!.getBoundingClientRect().top < 4;
      let px = max;
      for (; px >= 19; px--) { el.style.setProperty('--big', `${px}px`); if (one()) return; }
      el.style.setProperty('--big', `${Math.min(max, 24)}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el.parentElement!);
    document.fonts?.ready.then(fit).catch(() => {});
    const late = window.setTimeout(fit, 700);
    return () => { window.clearTimeout(late); ro.disconnect(); };
  }, [text, max]);
  return (
    <div className="overflow-hidden">
      <div ref={ref} className="flex flex-wrap items-end gap-y-3" style={{ marginLeft: `calc(-1px - var(--big, ${max}px) / 2)` }}>
        {items.map(({ k, v, color, tip }) => (
          <Tip key={k} tip={tip} className="flex flex-col border-l border-white/15" style={{ paddingInline: `calc(var(--big, ${max}px) / 2)` }}>
            <span className="font-logik-extended-bold tabular-nums leading-none whitespace-nowrap" style={{ color, fontSize: `var(--big, ${max}px)` }}>{v}</span>
            <span className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-white/60 whitespace-nowrap"><span className={tip ? 'v9-tip-word' : undefined}>{k}</span></span>
          </Tip>
        ))}
      </div>
    </div>
  );
}

/** The last games as bars, oldest first: wins lit, losses grey. */
export function FormBars({ form, max = 20, lit = BAND_LIT, dim = 'rgba(255,255,255,.22)' }: { form: readonly boolean[]; max?: number; lit?: string; dim?: string }) {
  const shown = form.slice(-max);
  return (
    <span className="inline-flex gap-[3px] w-max" role="img" aria-label={`${t('teamPage.form')}: ${shown.map((w) => (w ? 'W' : 'P')).join(' ')}`} >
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

/** Where the team stands with the organizer: a quiet word until it is a warning, a ban or the end. */
function StandingWord({ standing }: { standing: Standing }) {
  const { status, reason, out } = standing;
  const loud = out || status === 'warning' || status === 'rejected';
  const Icon = status === 'warning' ? TriangleAlert : status === 'banned' || status === 'rejected' ? Ban : null;
  const word = t(`teamPage.status.${status}`);
  if (!loud) return <span style={{ color: status === 'pending' ? '#fff' : 'rgba(255,255,255,.6)' }}>{word}</span>;
  return (
    <Tip tip={reason && <TipText>{reason}</TipText>} className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[inherit] -my-1 px-2 py-1 text-[#0b0b10]" style={{ background: status === 'warning' ? '#ffc24d' : status === 'eliminated' ? '#c9ccd3' : '#ff8a80' }}>
      {Icon && <Icon className="w-3.5 h-3.5" strokeWidth={2.6} aria-hidden />}<span className="-mr-[0.2em]">{word}</span>
    </Tip>
  );
}

const placeText = (p: { n: number; of: number } | null) => (p ? t('teamPage.placeOfTeams', { n: p.n, all: p.of }) : '');

/** The words of the band: kicker, name, motto, the numbers, then the form and the captain. White on the dark band. */
export function TeamHead({ team, size = 'wide' }: { team: Team; size?: 'wide' | 'band' | 'compact' }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  const rec = season.recordOfTeam(team.id);
  const row = season.tableOf(team.id)?.rows.find((r) => r.team.id === team.id);
  const played = rec.w + rec.d + rec.l > 0;
  const score = x && x.games.length > 0 ? teamScoreOf(season, team) : null;
  const standing = standingOf(season, team);
  const kicker = [team.tag && `[${team.tag}]`, season.has.groups && season.drawn ? team.group?.name : null, row && row.played > 0 ? t('team.place', { n: season.rankOf(team.id) }) : null].filter(Boolean) as string[];
  const small = size !== 'wide';
  const mmr = teamMmr(season.world, team);
  const cap = season.world.bundle.config.mmrCap;
  const numbers = [
    played && { k: t('teamPage.record'), v: rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}`, tip: rec.d ? <TipText>{t('teamPage.recordTip')}</TipText> : null },
    x && x.games.length > 0 && { k: t('team.games'), v: `${x.wins}–${x.losses}` },
    x && x.games.length > 0 && { k: t('team.won'), v: pct(x.wr), color: bandWrColor(x.wr) },
    score !== null && { k: t('teamPage.fantasy'), v: score.toFixed(1), tip: <TipText title={placeText(teamScorePlace(season, team))}>{t('teamPage.fantasyTip')}</TipText> },
    mmr > 0 && { k: t('team.mmr'), v: mmr.toLocaleString('pl-PL'), tip: <TipText title={placeText(placeAmong(mmr, season.teams.map((y) => teamMmr(season.world, y) || null)))}>{[t('teamPage.mmrTip', { avg: Math.round(mmr / Math.max(1, team.players.filter((p) => !p.substitute && mmrOf(season.world, p)).length)).toLocaleString('pl-PL') }), cap ? t('teamPage.mmrCap', { cap: Number(cap).toLocaleString('pl-PL') }) : null].filter(Boolean).join(' ')}</TipText> },
  ].filter(Boolean) as BigItem[];
  const form = x && x.form.length >= FORM_MIN ? x.form : null;
  return (
    <div className="min-w-0 w-full">
      <p className="text-[11px] uppercase tracking-[0.3em] flex flex-wrap items-center gap-x-4 gap-y-1.5 min-h-[20px]" style={{ color: TEAM_LIT }}>{kicker.map((k) => <span key={k}>{k}</span>)}{standing && <StandingWord standing={standing} />}</p>
      <h1 data-screen-title tabIndex={-1} className="mt-1.5 outline-none"><FitText text={team.name} max={size === 'wide' ? 56 : size === 'compact' ? 34 : 44} min={18} lines={2} className="font-logik-extended-bold uppercase leading-[0.95]" /></h1>
      {team.motto && <p className="text-sm text-white/65 italic mt-1.5 line-clamp-1" title={team.motto}>„{team.motto}”</p>}
      {numbers.length > 0 && <div className={small ? 'mt-3' : 'mt-4'}><BigNumbers items={numbers} max={small ? 21 : 28} /></div>}
      {(form || team.captainDiscord) && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-3">
          {form && <Tip tip={<TipText>{t('teamPage.formTip')}</TipText>} className="inline-flex"><FormBars form={form} max={size === 'wide' ? 20 : 14} /></Tip>}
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
  const season = useSeason();
  const out = !!standingOf(season, team)?.out;
  return (
    <section className="v9-teamband relative overflow-hidden text-white shrink-0" data-swap={swap}>
      <TeamBackdrop team={team} grey={out} />
      <span className="absolute inset-x-0 bottom-0 h-[3px]" aria-hidden style={{ background: out ? '#8a8d95' : 'var(--team)' }} />
      <div key={team.id} className={cn(swap ? 'v9-swap-in' : 'nav-in', 'relative site-gutter flex flex-col sm:flex-row sm:items-center gap-x-8 gap-y-3', compact ? 'py-4' : 'py-5 lg:py-7')}>
        <TeamCrest team={team} size={compact ? 84 : 150} className={cn('drop-shadow-[0_10px_30px_rgba(0,0,0,.6)]', out && 'grayscale', !compact && 'max-lg:!w-24 max-lg:!h-24')} />
        <TeamHead team={team} size={compact ? 'compact' : 'band'} />
      </div>
    </section>
  );
}

/** What a line-up row is made of, for the room it has. */
const rowParts = (row: number) => ({ avatar: Math.round(Math.max(36, Math.min(76, row * 0.66))), name: row >= 88 ? 19 : row >= 66 ? 17 : 15.5, sub: row >= 88 ? 13.5 : 12.5 });

function Who({ p, row, best }: { p: Player; row: number; best: boolean }) {
  const season = useSeason();
  const s = rowParts(row);
  const mmr = mmrOf(season.world, p);
  return (
    <>
      <span className="shrink-0" style={{ color: 'var(--ink-muted)' }}><RoleIcon role={p.role} className={row >= 88 ? 'w-[18px] h-[18px]' : undefined} /></span>
      <PlayerAvatar player={p} size={s.avatar} ring={best ? 'var(--team)' : undefined} />
      <span className="flex-1 min-w-0">
        <FitText text={p.name} max={s.name} min={11} className="font-bold" style={{ color: 'var(--ink)' }} />
        {(mmr || p.substitute) && <span className="block tabular-nums" style={{ fontSize: s.sub, color: 'var(--ink-muted)' }}>{[p.substitute ? t('team.substitute') : null, mmr ? t('common.mmr', { n: mmr }) : null].filter(Boolean).join(' · ')}</span>}
      </span>
    </>
  );
}

const coachH = (team: Team) => (team.coach ? 34 : 0);
/** `room`: how tall the list may be: the rows share it. `heroes`: how many favourite heroes a row shows. */
export function RosterList({ team, selected, room = null, width = 520 }: { team: Team; selected?: string | null; room?: number | null; width?: number }) {
  const season = useSeason();
  const scores = new Map(team.players.map((p) => [p.id, scoreOf(season, p.id)]));
  const best = Math.max(...[...scores.values()].map((x) => x ?? -99));
  const row = room === null ? 62 : Math.max(48, Math.min(126, Math.floor((room - coachH(team)) / Math.max(1, team.players.length)) - 1));
  const parts = rowParts(row);
  const shown = width >= 500 && row >= 60 ? 3 : 2;
  const hero = width < 400 ? 40 : Math.min(row >= 88 ? 66 : 54, Math.floor((width - 270) / shown) - 4);
  return (
    <section className="min-w-0">
      <Label color="var(--team)" right={[...scores.values()].some((x) => x !== null) ? <Tip tip={<TipText>{t('player.scoreTip')}</TipText>} className="pr-2"><span className="v9-tip-word">{t('player.score')}</span></Tip> : undefined}>{t('team.roster')}</Label>
      {!team.players.length && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('team.noRoster')}</p>}
      <ul className="-mt-2">
        {team.players.map((p) => {
          const x = statsPlayer(season, p.id);
          const heroes = x?.heroes.length ? x.heroes.map((h) => h.heroId) : p.recentHeroes.map((h) => h[0]);
          const s = scores.get(p.id) ?? null;
          const on = p.id === selected;
          const top = s !== null && s === best;
          return (
            <li key={p.id} style={{ borderBottom: '1px solid var(--line)', background: on ? 'linear-gradient(90deg, color-mix(in srgb, var(--team) 26%, transparent), color-mix(in srgb, var(--team) 8%, transparent))' : undefined, boxShadow: on ? 'inset 3px 0 0 var(--team)' : undefined }}>
              <PlaceLink to={on ? team.place : p.place} replace={!!selected} aria-current={on ? 'true' : undefined} className="flex items-center gap-3.5 pl-3 pr-2 transition-colors hover:bg-[var(--wash)] outline-none focus-visible:ring-2 ring-inset ring-[var(--accent)]" style={{ minHeight: row }}>
                <Who p={p} row={row} best={top} />
                <span className="flex gap-1 shrink-0">{heroes.slice(0, shown).map((h) => <HeroWide key={h} heroId={h} width={hero} />)}</span>
                {s !== null && <span className="w-12 text-right font-logik-extended-bold tabular-nums" style={{ fontSize: parts.name, color: top ? 'var(--mark)' : 'var(--ink)' }}>{s.toFixed(1)}</span>}
              </PlaceLink>
            </li>
          );
        })}
      </ul>
      {team.coach && <p className="pt-2.5 text-[14px]"><span style={{ color: 'var(--ink-muted)' }}>{t('team.coach')} </span><b>{team.coach}</b></p>}
    </section>
  );
}

/**
 * Before the team's first game: the line-up and what each player plays in public games, in one row
 * each. `both`: the last six months and all time side by side; else only the first.
 */
export function RosterHeroes({ team, selected, room = null, both }: { team: Team; selected?: string | null; room?: number | null; both?: boolean }) {
  const season = useSeason();
  const row = room === null ? 64 : Math.max(52, Math.min(124, Math.floor((room - coachH(team)) / Math.max(1, team.players.length)) - 1));
  const known = team.players.some((p) => p.recentHeroes.length || p.allHeroes.length);
  const strip = (list: [number, number, number][]) => (
    <span className="grid grid-cols-5 gap-1.5 items-center">
      {list.slice(0, 5).map(([h, n]) => <span key={h} className="relative block"><HeroWide heroId={h} width="100%" className="block" style={{ maxHeight: row - 18 }} /><span className="absolute bottom-0 right-0 text-[11px] font-bold bg-black/75 text-white px-1 tabular-nums">{n}</span></span>)}
    </span>
  );
  const cols = cn('grid items-center gap-x-10 gap-y-2 grid-cols-1', known && (both ? 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.1fr)]' : 'md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]'));
  return (
    <section className="min-w-0">
      <div className={cn(cols, '!items-end')}>
        <Label color="var(--team)">{t('team.roster')}</Label>
        {known && <div className="max-md:hidden"><Label color="var(--team)">{t('player.recent')}</Label></div>}
        {known && both && <div className="max-xl:hidden"><Label color="var(--team)">{t('player.overall')}</Label></div>}
      </div>
      {!team.players.length && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('team.noRoster')}</p>}
      <ul className="-mt-2">
        {team.players.map((p) => {
          const on = p.id === selected;
          return (
            <li key={p.id} style={{ borderBottom: '1px solid var(--line)', background: on ? 'color-mix(in srgb, var(--team) 14%, transparent)' : undefined, boxShadow: on ? 'inset 3px 0 0 var(--team)' : undefined }}>
              <PlaceLink to={on ? team.place : p.place} replace={!!selected} className={cn(cols, 'py-1 transition-colors hover:bg-[var(--wash)] outline-none focus-visible:ring-2 ring-inset ring-[var(--accent)]')} style={{ minHeight: row }}>
                <span className="flex items-center gap-3.5 pl-3 min-w-0"><Who p={p} row={row} best={false} /></span>
                {known && <span className={cn('block min-w-0', !p.recentHeroes.length && 'max-md:hidden')}>{strip(p.recentHeroes)}</span>}
                {known && both && <span className="block min-w-0 max-xl:hidden">{strip(p.allHeroes)}</span>}
              </PlaceLink>
            </li>
          );
        })}
      </ul>
      {team.coach && <p className="pt-2.5 text-[14px]"><span style={{ color: 'var(--ink-muted)' }}>{t('team.coach')} </span><b>{team.coach}</b></p>}
    </section>
  );
}

/** How the team plays: the pace, the sides, whom it picks, what is banned against it and by it. */
export function TeamStyle({ team, room = null }: { team: Team; room?: number | null }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  if (!x || !x.games.length) return null;
  const side = (s: { games: number; wins: number }) => (s.games ? pct(s.wins / s.games) : '–');
  const { winDuration, lossDuration } = x.avg;
  const lengths = [winDuration ? t('teamPage.lengthWon', { time: clockText(Math.round(winDuration)) }) : null, lossDuration ? t('teamPage.lengthLost', { time: clockText(Math.round(lossDuration)) }) : null].filter(Boolean).join(', ');
  // The three strips share what the numbers leave.
  const tile = room === null ? null : Math.max(48, Math.min(150, Math.floor((room - 74 - 3 * 48) / 3)));
  const games = x.games.length;
  return (
    <section className="min-w-0">
      <Label color="var(--team)">{t('team.style')}</Label>
      <div className="grid gap-5 pt-1">
        <Numbers items={[
          { k: t('team.length'), v: clockText(Math.round(x.avg.duration)), tip: <TipText>{t('teamPage.lengthTip')} {lengths && `${lengths[0].toUpperCase()}${lengths.slice(1)}.`}</TipText> },
          { k: t('team.kills'), v: x.avg.kills.toFixed(1), tip: <TipText>{t('teamPage.killsAvgTip', { them: x.avg.deaths.toFixed(1) })}</TipText> },
          { k: 'Radiant', v: side(x.radiant), tip: <TipText>{t('teamPage.sideTip', { side: 'Radiant', w: x.radiant.wins, n: x.radiant.games })}</TipText> },
          { k: 'Dire', v: side(x.dire), tip: <TipText>{t('teamPage.sideTip', { side: 'Dire', w: x.dire.wins, n: x.dire.games })}</TipText> },
        ]} />
        <HeroStrip height={tile} title={t('team.picks')} items={x.heroPicks.map((h) => ({ heroId: h.heroId, n: h.games, wins: h.wins }))} />
        <HeroStrip height={tile} title={t('team.bansAgainst')} items={x.bansAgainst.map((b) => ({ heroId: b.heroId, n: b.count, note: t('teamPage.banTip', { n: b.count, all: games }) }))} />
        <HeroStrip height={tile} title={t('team.bansBy')} items={x.bansBy.map((b) => ({ heroId: b.heroId, n: b.count, note: t('teamPage.banTip', { n: b.count, all: games }) }))} />
      </div>
    </section>
  );
}
