'use client';

// A team and its players, in the look of the live teams section: the wall of crests, the band in the
// team's own colour, the line-up, the matches and how it plays. All links; all follow their pane.

import { Ban, Check, Copy } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { CHAMFER_CLIP } from '@/components/ui/chamfer';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../context';
import { crestInfo, crestSrc, teamColor } from '../fixtures/crests';
import { mmrOf, standingOf, teamMmr, type Standing } from '../fixtures/teams';
import { PlaceLink } from '../nav';
import type { Player, Team } from '../season/world';
import { t } from '../text';
import { FitText, HeroWide, Label, PlayerAvatar, TeamCrest, useBox } from './basics';
import { CrestFill } from './crestTile';
import { DiscordIcon } from './links';
import { RoleIcon } from './teamParts';
import { placeAmong, scoreOf, statsPlayer, statsTeam, teamScoreOf, teamScorePlace } from './teamNumbers';
import { Tip, TipText } from './tip';

export { BAND_LIT, bandWrColor, resultColor, scoreOf, statsPlayer, statsTeam, teamScoreOf, wrColor } from './teamNumbers';
export { HeroStrip, RoleIcon } from './teamParts';
export { teamMatchList, TeamMatches } from './teamMatches';
export { TeamPubs, TeamStyle } from './teamStyle';
export { PlayerPanel } from './player';

/** Sets `--team`, the team's one colour (fixtures/crests.ts), for everything inside. */
export function TeamColor({ team, children, className }: { team: Team; children: React.ReactNode; className?: string }) {
  return <div className={className} style={{ ['--team' as string]: teamColor(team) }}>{children}</div>;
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
              {names && <span className="w-full mt-1 px-0.5 text-center h-[26px]"><FitText text={x.name} max={12} min={9} lines={2} className="font-semibold" style={{ color: 'var(--ink)' }} /></span>}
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

/**
 * Behind a team, as the live team header draws it: the dark base, the crest blurred into a glow of its
 * own colours, a light of the team's colour behind the crest, the crest again as a large faded mark
 * at the right, and the gradients that keep the words readable. `glow` is where the light sits.
 */
export function TeamBackdrop({ team, glow = '12% 50%', mark = true, grey, className }: { team: Team; glow?: string; mark?: boolean; /** Without its colours: a team that no longer plays. */ grey?: boolean; className?: string }) {
  // A logo on white would only wash the band grey: then the team's colour alone lights it.
  const pic = /^#[c-f].[c-f].[c-f]/.test(crestInfo(team).bg ?? '') ? null : team.logoUrl;
  return (
    <span aria-hidden className={cn('absolute inset-0 overflow-hidden', className)} style={{ background: '#0b0b10', filter: grey ? 'grayscale(1)' : undefined }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {pic && <img src={crestSrc(pic)} alt="" className="absolute inset-0 w-full h-full object-cover scale-150" style={{ filter: 'blur(48px) brightness(.55) saturate(1.6)' }} />}
      <span className="absolute inset-0" style={{ background: `radial-gradient(ellipse 55% 90% at ${glow}, color-mix(in srgb, var(--team) 45%, transparent), transparent 70%)` }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {mark && pic && <img src={crestSrc(pic, true)} alt="" style={{ maskImage: 'linear-gradient(90deg, transparent, #000 45%)' }} className="absolute right-[-4%] top-1/2 -translate-y-1/2 h-[170%] aspect-square object-contain opacity-[0.07]" />}
      <span className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(0,0,0,.78) 0%, rgba(0,0,0,.55) 55%, rgba(0,0,0,.35) 100%), linear-gradient(0deg, rgba(0,0,0,.55), transparent 45%)' }} />
    </span>
  );
}

interface BigItem { k: string; v: string; tip?: React.ReactNode }
/** The header's numbers in one row, the captain's button at its end; on a phone they wrap. */
function BigNumbers({ items, px, children }: { items: BigItem[]; px: number; children?: React.ReactNode }) {
  const label = 'mt-1.5 block text-[10px] uppercase tracking-[0.16em] text-white/60 whitespace-nowrap';
  return (
    <div className="flex flex-wrap items-end gap-y-3" style={{ columnGap: px * 0.55 }}>
      {items.map(({ k, v, tip }, i) => (
        <React.Fragment key={k}>
          {i > 0 && <span aria-hidden className="w-px self-stretch bg-white/15" />}
          <Tip tip={tip} className="block">
            <span className="font-logik-extended-bold tabular-nums whitespace-nowrap flex items-end h-9 leading-none" style={{ fontSize: px }}>{v}</span>
            <span className={label}><span className={tip ? 'v9-tip-word' : undefined}>{k}</span></span>
          </Tip>
        </React.Fragment>
      ))}
      {children && <span className="block" style={{ marginLeft: items.length ? px * 0.4 : 0 }}>{children}<span className={label}>{t('team.captain')}</span></span>}
    </div>
  );
}

/** The captain's Discord name, on the shape and colour of the site's Discord button; a click copies it. */
export function CaptainCopy({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const id = window.setTimeout(() => setCopied(false), 1600); return () => window.clearTimeout(id); }, [copied]);
  const Icon = copied ? Check : Copy;
  return (
    <button type="button" onClick={() => { void navigator.clipboard?.writeText(name).catch(() => {}); setCopied(true); }} title={copied ? t('teamPage.copied') : t('teamPage.copy')}
      className="flex items-center gap-2.5 h-9 max-w-[260px] pl-4 pr-3.5 text-white outline-none transition-[filter] hover:brightness-110 focus-visible:brightness-125" style={{ background: '#5865F2', clipPath: CHAMFER_CLIP }}>
      <DiscordIcon width={18} height={18} className="shrink-0" />
      <span className="truncate font-bold text-[15px]">{name}</span>
      <Icon className="w-4 h-4 shrink-0 opacity-85" aria-hidden />
      <span aria-live="polite" className="sr-only">{copied ? t('teamPage.copied') : ''}</span>
    </button>
  );
}

/** Where the team stands with the organizer, on the site's cut-corner shape: loud only for a ban, a refusal or the end. */
function StandingWord({ standing }: { standing: Standing }) {
  const { status, reason } = standing;
  const look = { banned: ['#ff8a80', '#0b0b10'], rejected: ['#ff8a80', '#0b0b10'], eliminated: ['#c9ccd3', '#0b0b10'], pending: ['rgba(255,255,255,.92)', '#0b0b10'], verified: ['rgba(255,255,255,.16)', '#fff'] }[status];
  const Icon = status === 'banned' || status === 'rejected' ? Ban : status === 'verified' ? Check : null;
  return (
    <Tip tip={reason && <TipText>{reason}</TipText>} className="inline-flex items-center gap-1.5 h-7 px-4 text-[11.5px] font-bold uppercase tracking-[0.12em] whitespace-nowrap" style={{ background: look[0], color: look[1], clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)' }}>
      {Icon && <Icon className="w-3.5 h-3.5" strokeWidth={2.6} aria-hidden />}{t(`teamPage.status.${status}`)}
    </Tip>
  );
}

const placeText = (p: { n: number; of: number } | null) => (p ? t('teamPage.placeOfTeams', { n: p.n, all: p.of }) : '');

/**
 * The words of the band: the name, its tag and motto in the team's colour, the numbers and the
 * captain. White on the dark band. Each has a place of its own height, so a change of team moves none.
 */
export function TeamHead({ team, size = 'wide' }: { team: Team; size?: 'wide' | 'band' | 'compact' }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  const played = !!x && x.games.length > 0;
  const score = played ? teamScoreOf(season, team) : null;
  const standing = standingOf(season, team);
  const phone = size === 'band';
  const mmr = teamMmr(season.world, team);
  const cap = season.world.bundle.config.mmrCap;
  const numbers = [
    played && { k: t('team.games'), v: `${x.wins}–${x.losses}` },
    score !== null && { k: t('teamPage.fantasy'), v: score.toFixed(1), tip: <TipText title={placeText(teamScorePlace(season, team))}>{t('teamPage.fantasyTip')}</TipText> },
    mmr > 0 && { k: t('team.mmr'), v: mmr.toLocaleString('pl-PL'), tip: <TipText title={placeText(placeAmong(mmr, season.teams.map((y) => teamMmr(season.world, y) || null)))}>{[t('teamPage.mmrTip', { avg: Math.round(mmr / Math.max(1, team.players.filter((p) => !p.substitute && mmrOf(season.world, p)).length)).toLocaleString('pl-PL') }), cap ? t('teamPage.mmrCap', { cap: Number(cap).toLocaleString('pl-PL') }) : null].filter(Boolean).join(' ')}</TipText> },
  ].filter(Boolean) as BigItem[];
  const word = standing && <span className="block mb-2.5 leading-none"><StandingWord standing={standing} /></span>;
  const name = <h1 data-screen-title tabIndex={-1} className="outline-none"><FitText text={team.name} max={size === 'wide' ? 56 : size === 'compact' ? 36 : 32} min={16} lines={2} className="font-logik-extended-bold uppercase leading-[0.95]" /></h1>;
  // The tag and the motto on one line, both the team's.
  const line = (
    <div className={cn('flex items-baseline gap-x-3', phone ? 'mt-2' : 'mt-2.5 h-6')} style={{ color: TEAM_LIT }}>
      {team.tag && <span className="shrink-0 font-bold tracking-[0.12em]" style={{ fontSize: phone ? 13 : 16 }}>[{team.tag}]</span>}
      {team.motto && <span className="min-w-0 flex-1"><FitText text={team.motto} max={phone ? 13 : 16} min={11} lines={phone ? 3 : 1} className="italic" /></span>}
    </div>
  );
  const facts = <BigNumbers items={numbers} px={size === 'wide' ? 28 : 22}>{team.captainDiscord && <CaptainCopy name={team.captainDiscord} />}</BigNumbers>;
  if (phone) return (
    <>
      <div className="flex gap-10">
        <span className={cn('v9-tile shrink-0', standing?.out && 'grayscale')} style={{ width: 92, height: 129 }}><CrestFill team={team} w={92} h={129} big /></span>
        <div className="min-w-0 flex-1 self-center">{word}{name}{line}</div>
      </div>
      <div className="mt-5">{facts}</div>
    </>
  );
  return (
    <div className="min-w-0 w-full">
      <div className="flex flex-col justify-end" style={{ height: size === 'wide' ? 132 : 122 }}>{word}{name}</div>
      {line}
      <div className="mt-5 h-[58px]">{facts}</div>
      <div className="h-6" />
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
      <div key={team.id} className={cn(swap ? 'v9-swap-in' : 'nav-in', 'relative site-gutter', compact ? 'py-4' : 'py-5')} data-out={out ? '' : undefined}>
        <TeamHead team={team} size="band" />
      </div>
    </section>
  );
}

/** What a line-up row is made of, for the room it has. */
const rowParts = (row: number) => ({ avatar: Math.round(Math.max(36, Math.min(76, row * 0.66))), name: row >= 88 ? 19 : row >= 66 ? 17 : 15.5, sub: row >= 88 ? 13 : 12 });
/** Quieter than the muted text of the page: a detail beside a name. */
const FAINT = 'color-mix(in srgb, var(--ink) 52%, transparent)';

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
        {(mmr || p.substitute) && <span className="block tabular-nums font-normal" style={{ fontSize: s.sub, color: FAINT }}>{[p.substitute ? t('team.substitute') : null, mmr ? t('common.mmr', { n: mmr }) : null].filter(Boolean).join(' · ')}</span>}
      </span>
    </>
  );
}

/** The five who play, then the substitutes in one line under them, so every team's rows are as tall. */
const splitRoster = (team: Team, room: number | null) => {
  const main = team.players.filter((p) => !p.substitute);
  return room !== null && main.length >= 5 ? { main: main.slice(0, 5), more: [...main.slice(5), ...team.players.filter((p) => p.substitute)] } : { main: team.players, more: [] };
};
/** The room of a line-up's row: a fifth of the column, less the line of substitutes and the coach. */
const BENCH = 46;
export const rosterRow = (team: Team, room: number | null, min = 48, max = 126) => (room === null ? 62 : Math.max(min, Math.min(max, Math.floor((room - BENCH) / Math.max(5, splitRoster(team, room).main.length)) - 1)));

function Bench({ team, players, selected }: { team: Team; players: Player[]; selected?: string | null }) {
  const season = useSeason();
  if (!players.length && !team.coach) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-1 min-h-[45px] pl-3 text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
      {players.length > 0 && <span className="flex items-center gap-x-4">{t('team.substitute')}{players.map((p) => (
        <PlaceLink key={p.id} to={p.id === selected ? team.place : p.place} replace={!!selected} className="inline-flex items-center gap-2 font-bold hover:underline underline-offset-4" style={{ color: 'var(--ink)' }}><PlayerAvatar player={p} size={26} ring={p.id === selected ? 'var(--team)' : undefined} />{p.name}{mmrOf(season.world, p) && <span className="font-normal text-[12px]" style={{ color: FAINT }}>{t('common.mmr', { n: mmrOf(season.world, p)! })}</span>}</PlaceLink>
      ))}</span>}
      {team.coach && <span>{t('team.coach')} <b style={{ color: 'var(--ink)' }}>{team.coach}</b></span>}
    </p>
  );
}

/** `room`: how tall the list may be: the rows share it. `heroes`: how many favourite heroes a row shows. */
export function RosterList({ team, selected, room = null, width = 520 }: { team: Team; selected?: string | null; room?: number | null; width?: number }) {
  const season = useSeason();
  const scores = new Map(team.players.map((p) => [p.id, scoreOf(season, p.id)]));
  const scored = [...scores.values()].some((x) => x !== null);
  const best = Math.max(...[...scores.values()].map((x) => x ?? -99));
  const row = rosterRow(team, room);
  const { main, more } = splitRoster(team, room);
  const parts = rowParts(row);
  const shown = width >= 500 && row >= 60 ? 3 : 2;
  const hero = width < 400 ? 40 : Math.min(row >= 88 ? 66 : 54, Math.floor((width - 270) / shown) - 4);
  return (
    <section className="min-w-0">
      <Label color="var(--team)" right={scored ? <Tip tip={<TipText>{t('player.scoreTip')}</TipText>} className="pr-2"><span className="v9-tip-word">{t('player.score')}</span></Tip> : undefined}>{t('team.roster')}</Label>
      {!team.players.length && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('team.noRoster')}</p>}
      <ul key={team.id} className="-mt-2 v9-fadein">
        {main.map((p) => {
          const x = statsPlayer(season, p.id);
          const heroes = x?.heroes.length ? x.heroes.map((h) => h.heroId).filter((h) => h > 0) : p.recentHeroes.map((h) => h[0]);
          const s = scores.get(p.id) ?? null;
          const on = p.id === selected;
          const top = s !== null && s === best;
          return (
            <li key={p.id} style={{ borderBottom: '1px solid var(--line)', background: on ? 'linear-gradient(90deg, color-mix(in srgb, var(--team) 26%, transparent), color-mix(in srgb, var(--team) 8%, transparent))' : undefined, boxShadow: on ? 'inset 3px 0 0 var(--team)' : undefined }}>
              <PlaceLink to={on ? team.place : p.place} replace={!!selected} aria-current={on ? 'true' : undefined} className="flex items-center gap-3.5 pl-3 pr-2 transition-colors hover:bg-[var(--wash)] outline-none focus-visible:ring-2 ring-inset ring-[var(--accent)]" style={{ height: room === null ? undefined : row, minHeight: row }}>
                <Who p={p} row={row} best={top} />
                <span className="flex gap-1 shrink-0" style={{ width: shown * hero + (shown - 1) * 4 }}>{heroes.slice(0, shown).map((h) => <HeroWide key={h} heroId={h} width={hero} />)}</span>
                {scored && <span className="w-12 text-right font-logik-extended-bold tabular-nums" style={{ fontSize: parts.name, color: top ? 'var(--mark)' : s === null ? 'var(--ink-muted)' : 'var(--ink)' }}>{s === null ? '–' : s.toFixed(1)}</span>}
              </PlaceLink>
            </li>
          );
        })}
      </ul>
      <Bench team={team} players={more} selected={selected} />
    </section>
  );
}

/**
 * Before the team's first game: the line-up and what each player plays in public games, in one row
 * each. `both`: the last six months and all time side by side; else only the first.
 */
export function RosterHeroes({ team, selected, room = null, both }: { team: Team; selected?: string | null; room?: number | null; both?: boolean }) {
  const season = useSeason();
  const row = room === null ? 64 : rosterRow(team, room, 52, 124);
  const { main, more } = splitRoster(team, room);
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
      <ul key={team.id} className="-mt-2 v9-fadein">
        {main.map((p) => {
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
      <Bench team={team} players={more} selected={selected} />
    </section>
  );
}
