'use client';

// Drużyny in v10 (WP-76): six ways to choose a team inside the page, each fitting 1 to 32 teams with
// their crests, the chosen team marked, a team one click away. Chosen by &teams=N (1 when not chosen):
//   1 Pasy            the band is the selector: one diagonal stripe per team in its colour; the chosen
//                     stripe widens into the team's panel. Next match and last series move below.
//   2 Zakładki        folder tabs (FolderTabs.tsx), crest and name, two rows for many teams; the
//                     chosen tab joins the team's panel
//   3 Karuzela        a row of crests, the centred one large, smaller with distance; arrows, wheel, drag
//   4 Siatka w pasie  the band shows the team; "Zmień drużynę" opens every crest over the band itself
//   5 Boczna lista    a list of crests and names beside the team, scrolling on its own, the chosen row
//                     joining the team's panel like a tab
//   6 Dok             one row in table order with places, magnified under the pointer like a dock

import { ChevronLeft, ChevronRight, LayoutGrid, X } from 'lucide-react';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLogoColor } from '@/components/teams-section/fit';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { FitText, Form, TeamCrest, useBox } from '../../_shared/pieces/basics';
import { statsTeam, TeamBand, TeamColor, wrColor } from '../../_shared/pieces/team';
import { TeamColumns } from '../../_shared/screens/TeamScreens';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { Folder, type FolderTab } from './FolderTabs';
import { usePickerTeams } from './Selectors';
import './selectors.css';

export const TEAM_SELECTORS: Record<number, string> = { 1: 'Pasy', 2: 'Zakładki', 3: 'Karuzela', 4: 'Siatka w pasie', 5: 'Boczna lista', 6: 'Dok' };

const PALETTE = ['#d64545', '#2f80ed', '#27ae60', '#f2994a', '#9b51e0', '#00a8a8', '#e2b93b', '#eb5ea8', '#56ccf2', '#6fcf97', '#bb6bd9', '#f25f5c'];

/** The team's colour read from its crest, else one from the palette by its place in the list. */
function useStripeColor(team: Team, i: number): string {
  return useLogoColor(team.logoUrl ?? undefined) ?? PALETTE[i % PALETTE.length];
}

/** The key of the chosen team's entry (with `&fill`, only its first copy is chosen). */
function chosenKey(teams: { team: Team; key: string }[], id: string): string | undefined {
  return teams.find((x) => x.team.id === id)?.key;
}

/** The band and the columns of the chosen team. */
function TeamBlock({ team, band = true }: { team: Team; band?: boolean }) {
  return (
    <TeamColor team={team}>
      {band && <div className="v9-band"><TeamBand team={team} /></div>}
      <div className="v9-teamcols v9-fade" key={team.id}><TeamColumns team={team} /></div>
    </TeamColor>
  );
}

// -- 1 Pasy ----------------------------------------------------------------------------------------

const SKEW = 16;
const BAND_H = 300;

function Big({ k, v, color }: { k: string; v: string; color?: string }) {
  return (
    <span className="flex flex-col pr-4 mr-4 border-r last:border-r-0 last:mr-0 border-white/20">
      <span className="font-logik-extended-bold tabular-nums leading-none text-[26px] whitespace-nowrap" style={{ color }}>{v}</span>
      <span className="mt-1 text-[12px] text-white/70">{k}</span>
    </span>
  );
}

/** The chosen stripe's panel: crest, name, record; drawn upright inside the slanted stripe. */
function StripePanel({ team }: { team: Team }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  const rec = season.recordOfTeam(team.id);
  const row = season.tableOf(team.id)?.rows.find((r) => r.team.id === team.id);
  const played = rec.w + rec.d + rec.l > 0;
  const kicker = [team.tag && `[${team.tag}]`, season.has.groups && season.drawn ? team.group?.name : null, row && row.played > 0 ? shared('team.place', { n: season.rankOf(team.id) }) : null].filter(Boolean).join('  ');
  return (
    <span className="v9-pasy-wide">
      <TeamCrest team={team} size={140} className="shrink-0 drop-shadow-[0_10px_30px_rgba(0,0,0,.6)]" />
      <span className="min-w-0 flex-1 block">
        {kicker && <span className="block text-[13px] whitespace-pre-wrap text-white/80">{kicker}</span>}
        <h1 data-screen-title tabIndex={-1} className="mt-1 outline-none"><FitText text={team.name} max={56} min={22} lines={2} className="font-logik-extended-bold uppercase" /></h1>
        {team.motto && <span className="block text-sm text-white/75 italic mt-1 line-clamp-1">„{team.motto}”</span>}
        <span className="flex flex-wrap gap-y-3 mt-3">
          {played && <Big k={shared('team.series')} v={rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}`} />}
          {x && x.games.length > 0 && <><Big k={shared('team.games')} v={`${x.wins}–${x.losses}`} /><Big k={shared('team.won')} v={`${Math.round(x.wr * 100)}%`} color={wrColor(x.wr)} /></>}
          {team.totalMmr > 0 && <Big k={shared('team.mmr')} v={team.totalMmr.toLocaleString('pl-PL')} />}
        </span>
        {row && row.form.length > 0 && <span className="block mt-3"><Form results={row.form} /></span>}
      </span>
    </span>
  );
}

function Stripe({ team, i, on, grow, thin }: { team: Team; i: number; on: boolean; grow: number; thin: boolean }) {
  const color = useStripeColor(team, i);
  return (
    <PlaceLink to={team.place} aria-current={on ? 'page' : undefined} aria-label={team.name} title={team.name} className="v9-pasy-stripe"
      style={{ flexGrow: grow, ['--c' as string]: color }}>
      <span aria-hidden className="v9-pasy-name" style={thin ? { fontSize: 11.5 } : undefined}>{thin ? team.tag || team.name : team.name}</span>
      <span aria-hidden className="v9-pasy-crest"><TeamCrest team={team} size={thin ? 22 : 34} /></span>
      {on && <StripePanel team={team} />}
    </PlaceLink>
  );
}

function Stripes({ team }: { team: Team }) {
  const teams = usePickerTeams();
  const n = teams.length;
  const on = chosenKey(teams, team.id);
  // The chosen stripe takes about half the band; the others share the rest.
  const grow = Math.max(1, 1.1 * (n - 1));
  const pad = Math.ceil(Math.tan((SKEW * Math.PI) / 180) * BAND_H / 2) + 2;
  return (
    <section aria-label="Drużyny" className="v9-pasy" style={{ height: BAND_H }}>
      <div className="v9-pasy-row" style={{ marginInline: -pad }}>
        {teams.map(({ team: x, key }, i) => <Stripe key={key} team={x} i={i} on={key === on} grow={key === on ? grow : 1} thin={n > 16} />)}
      </div>
    </section>
  );
}

function SmallMatch({ title, m, team, empty }: { title: string; m: SeasonMatch | null; team: Team; empty?: string }) {
  const season = useSeason();
  const box = 'block min-w-0 rounded-lg px-4 py-3';
  const style = { background: 'var(--wash)', boxShadow: 'inset 0 0 0 1px var(--line)' };
  if (!m) return <p className={box} style={style}><span className="block text-[12px]" style={{ color: 'var(--ink-muted)' }}>{title}</span><span className="text-[14px]">{empty}</span></p>;
  const opp = season.opponent(m, team.id);
  const w = m.at === null ? null : words(m.at, season.zone);
  const result = season.resultFor(m, team.id);
  return (
    <PlaceLink to={m.place} className={cn(box, 'group transition-colors hover:bg-[var(--wash)]')} style={style}>
      <span className="block text-[12px]" style={{ color: m.status === 'live' ? 'var(--live)' : 'var(--ink-muted)' }}>{title}</span>
      <span className="flex items-center gap-3 mt-1.5 min-w-0">
        <TeamCrest team={opp} size={34} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold group-hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{opp?.name ?? shared('common.tbd')}</span>
          {w && <span className="block text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w.weekday} {w.date}, {w.time}</span>}
        </span>
        {m.scoreA !== null && <span className="font-logik-extended-bold tabular-nums text-xl" style={{ color: result === 'W' ? 'var(--win)' : result === 'L' ? 'var(--loss)' : 'var(--ink-heading)' }}>{m.a === team.id ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`}</span>}
      </span>
    </PlaceLink>
  );
}

/** Next match and last series, out of the band (which is now the selector) and into the content. */
function MatchesCard({ team }: { team: Team }) {
  const season = useSeason();
  if (!season.drawn) return null;
  const next = season.nextOf(team.id);
  const last = season.lastOf(team.id);
  return (
    <div className="site-gutter pt-5">
      <div className="grid grid-cols-2 gap-3 max-w-[760px]">
        <SmallMatch title={shared(next?.status === 'live' ? 'common.live' : 'team.next')} m={next} team={team} empty={shared('team.noNext')} />
        {last && <SmallMatch title={shared('team.last')} m={last} team={team} />}
      </div>
    </div>
  );
}

// -- 2 Zakładki ------------------------------------------------------------------------------------

function TeamTabs({ team }: { team: Team }) {
  const teams = usePickerTeams();
  const n = teams.length;
  const on = chosenKey(teams, team.id);
  const rows = n <= 8 ? 1 : 2;
  const short = n > 16;
  const tabs: FolderTab[] = teams.map(({ team: x, key }) => ({
    key, to: x.place, current: key === on, title: x.name,
    label: <><TeamCrest team={x} size={short ? 20 : 24} /><span className="min-w-0 truncate normal-case tracking-normal text-[13.5px]">{short ? x.tag || x.name : x.name}</span></>,
  }));
  return (
    <div className="site-gutter pt-4 pb-6">
      <Folder tabs={tabs} rows={rows} fill={rows > 1} label="Drużyny" tabClassName={short ? '!px-2 !gap-1.5' : '!px-3'} panelClassName="p-3">
        <div className="rounded-lg overflow-hidden"><TeamBlock team={team} /></div>
      </Folder>
    </div>
  );
}

// -- 3 Karuzela ------------------------------------------------------------------------------------

const BIG = 112;
const sizeAt = (d: number) => Math.max(30, BIG * Math.pow(0.76, Math.abs(d)));
function xAt(d: number): number {
  let x = 0;
  for (let k = 0; k < Math.abs(d); k++) x += (sizeAt(k) + sizeAt(k + 1)) / 2 + 22;
  return Math.sign(d) * x;
}

function Carousel({ team }: { team: Team }) {
  const nav = useNav();
  const teams = usePickerTeams();
  const n = teams.length;
  const sel = Math.max(0, teams.findIndex((x) => x.team.id === team.id));
  const [center, setCenter] = useState(sel);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; c: number } | null>(null);
  const dragged = useRef(false);
  useEffect(() => { setCenter(sel); }, [sel]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let last = 0;
    const on = (e: WheelEvent) => {
      e.preventDefault();
      const now = performance.now();
      if (now - last < 90) return;
      last = now;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      setCenter((c) => Math.max(0, Math.min(n - 1, c + Math.sign(d))));
    };
    el.addEventListener('wheel', on, { passive: false });
    return () => el.removeEventListener('wheel', on);
  }, [n]);
  const move = (by: number) => setCenter((c) => Math.max(0, Math.min(n - 1, c + by)));
  const arrow = (by: number) => {
    const Icon = by < 0 ? ChevronLeft : ChevronRight;
    return (
      <button type="button" onClick={() => move(by)} disabled={by < 0 ? center <= 0 : center >= n - 1} aria-label={by < 0 ? 'Poprzednie drużyny' : 'Następne drużyny'}
        className="relative z-[2] shrink-0 w-11 h-11 rounded-full grid place-items-center transition-colors hover:bg-[var(--wash)] disabled:opacity-25" style={{ border: '1px solid var(--line)', color: 'var(--ink-heading)' }}>
        <Icon className="w-5 h-5" aria-hidden />
      </button>
    );
  };
  const focus = teams[center]?.team;
  return (
    <div className="site-gutter pt-5 pb-4 flex items-center gap-4">
      {arrow(-1)}
      <div ref={box} tabIndex={0} role="region" aria-roledescription="karuzela" aria-label="Drużyny: strzałki przewijają, Enter otwiera"
        className="v9-carousel relative flex-1 min-w-0 h-[196px] overflow-hidden outline-none focus-visible:ring-2 ring-[var(--accent)] rounded-xl touch-pan-y select-none"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
          else if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
          else if (e.key === 'Enter' && focus) { e.preventDefault(); nav.go(focus.place); }
        }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, c: center }; dragged.current = false; }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 6) dragged.current = true;
          setCenter(Math.max(0, Math.min(n - 1, d.c - Math.round(dx / 64))));
        }}
        onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}>
        {teams.map(({ team: x, key }, i) => {
          const d = i - center;
          if (Math.abs(d) > 12) return null;
          const s = sizeAt(d) / BIG;
          const chosen = x.id === team.id && i === sel;
          return (
            <PlaceLink key={key} to={x.place} title={x.name} aria-current={chosen ? 'page' : undefined} draggable={false}
              onClick={(e) => { if (dragged.current) { e.preventDefault(); dragged.current = false; } }}
              className="v9-carousel-item" style={{ transform: `translate(calc(${xAt(d)}px - 50%), 0) scale(${s})`, opacity: Math.max(0.3, 1 - Math.abs(d) * 0.09), zIndex: 20 - Math.abs(d) }}>
              <span className="relative grid place-items-center" style={{ width: BIG, height: BIG }}>
                {chosen && <span aria-hidden className="absolute inset-[-16%] rounded-full" style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--accent) 55%, transparent), transparent 70%)' }} />}
                <TeamCrest team={x} size={BIG} className="relative drop-shadow-[0_10px_24px_rgba(0,0,0,.5)]" />
              </span>
              <span className="mt-2 w-[180px] text-center font-logik-extended-bold uppercase text-[15px] leading-tight line-clamp-2" style={{ color: chosen ? 'var(--ink-heading)' : 'var(--ink)', opacity: Math.abs(d) <= 1 ? 1 : 0 }}>{x.name}</span>
              {chosen && <span aria-hidden className="mt-1 w-12 h-[3px] rounded-full" style={{ background: 'var(--accent)', boxShadow: '0 0 10px var(--accent)' }} />}
            </PlaceLink>
          );
        })}
      </div>
      {arrow(1)}
    </div>
  );
}

// -- 4 Siatka w pasie ------------------------------------------------------------------------------

function GridInBand({ team }: { team: Team }) {
  const teams = usePickerTeams();
  const on = chosenKey(teams, team.id);
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [team.id]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); setOpen(false); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [open]);
  const crest = teams.length > 16 ? 44 : 60;
  return (
    <TeamColor team={team}>
      <div className="relative">
        <div className="v9-band"><TeamBand team={team} /></div>
        <button type="button" onClick={() => setOpen((x) => !x)} aria-expanded={open}
          className="absolute top-3 right-[var(--site-gutter,3rem)] z-[2] inline-flex items-center gap-2 h-9 px-4 rounded-full text-[13px] font-semibold text-white transition-colors hover:bg-white/20"
          style={{ background: 'rgba(255,255,255,.12)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.28)' }}>
          <LayoutGrid className="w-4 h-4" aria-hidden />Zmień drużynę
        </button>
        {open && (
          <div role="dialog" aria-label="Wybierz drużynę" className="v9-gridband absolute inset-x-0 top-0 min-h-full z-[3] site-gutter py-4">
            <div className="flex items-center mb-3">
              <span className="text-[12px] font-bold uppercase tracking-[0.18em] text-white/80">Wybierz drużynę</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Zamknij" className="ml-auto w-9 h-9 rounded-full grid place-items-center text-white hover:bg-white/15"><X className="w-4 h-4" aria-hidden /></button>
            </div>
            <ul className="grid gap-1" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${teams.length > 16 ? 96 : 132}px, 1fr))` }}>
              {teams.map(({ team: x, key }) => (
                <li key={key} className="min-w-0">
                  <PlaceLink to={x.place} title={x.name} aria-current={key === on ? 'page' : undefined} onClick={() => setOpen(false)} className="v9-gridband-item">
                    <TeamCrest team={x} size={crest} />
                    <span className="w-full truncate text-center text-[12.5px] font-semibold">{teams.length > 16 ? x.tag || x.name : x.name}</span>
                  </PlaceLink>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="v9-teamcols v9-fade" key={team.id}><TeamColumns team={team} /></div>
    </TeamColor>
  );
}

// -- 5 Boczna lista --------------------------------------------------------------------------------

function SideList({ team }: { team: Team }) {
  const teams = usePickerTeams();
  const on = chosenKey(teams, team.id);
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const box = list.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !el) return;
    const top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top - box.clientHeight / 2 + el.offsetHeight / 2;
  }, [team.id]);
  const compact = teams.length > 16;
  return (
    <div className="site-gutter pt-5 pb-6 grid items-start" style={{ gridTemplateColumns: '248px minmax(0, 1fr)' }}>
      <ul ref={list} aria-label="Drużyny" className="v9-blist sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto nav-noscroll py-3">
        {teams.map(({ team: x, key }) => (
          <li key={key}>
            <PlaceLink to={x.place} title={x.name} aria-current={key === on ? 'page' : undefined} className={cn('v9-blist-row', compact && '!h-9')}>
              <TeamCrest team={x} size={compact ? 24 : 30} />
              <span className="min-w-0 flex-1 truncate">{x.name}</span>
            </PlaceLink>
          </li>
        ))}
      </ul>
      <div className="v9-fpanel min-w-0 p-3"><div className="rounded-lg overflow-hidden"><TeamBlock team={team} /></div></div>
    </div>
  );
}

// -- 6 Dok -----------------------------------------------------------------------------------------

function Dock({ team }: { team: Team }) {
  const season = useSeason();
  const teams = usePickerTeams();
  const n = teams.length;
  const on = chosenKey(teams, team.id);
  const [ref, box] = useBox<HTMLDivElement>();
  const [mx, setMx] = useState<number | null>(null);
  const gap = 4;
  const slot = Math.max(30, Math.min(84, Math.floor((box.w || 1600) / n)));
  const base = slot - gap - 8;
  const left = ((box.w || n * slot) - n * slot) / 2;
  const scale = (i: number) => {
    if (mx === null) return 1;
    const d = Math.abs(mx - (left + i * slot + slot / 2)) / (slot * 3);
    return d < 1 ? 1 + 0.9 * (Math.cos(d * Math.PI) + 1) / 2 : 1;
  };
  // One name above the dock: the team nearest the pointer.
  const near = mx === null ? -1 : Math.max(0, Math.min(n - 1, Math.floor((mx - left) / slot)));
  return (
    <div className="site-gutter pt-10 pb-2">
      <div ref={ref} className="v9-dock" style={{ height: base * 1.9 + 46 }}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMx(e.clientX - r.left); }} onPointerLeave={() => setMx(null)}>
        <ul aria-label="Drużyny" className="absolute inset-x-0 bottom-0 flex justify-center items-end" style={{ gap }}>
          {teams.map(({ team: x, key }, i) => {
            const s = scale(i);
            const chosen = key === on;
            const rank = season.rankOf(x.id);
            return (
              <li key={key} className="relative flex flex-col items-center" style={{ width: base * s + 8 }}>
                {i === near && <span className="v9-dock-tip">{x.name}</span>}
                <PlaceLink to={x.place} title={x.name} aria-current={chosen ? 'page' : undefined} className="v9-dock-item">
                  {rank > 0 && <span className="text-[10.5px] tabular-nums font-bold" style={{ color: chosen ? 'var(--accent)' : 'var(--ink-muted)' }}>{rank}.</span>}
                  <TeamCrest team={x} size={Math.round(base * s)} />
                  <span aria-hidden className="v9-dock-dot" />
                </PlaceLink>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

// -- The page --------------------------------------------------------------------------------------

/** Drużyny with one of the six selectors; the team's band, info and columns under or beside it. */
export function TeamSelectorPage({ v, team }: { v: number; team: Team }) {
  switch (v) {
    case 1: return <><Stripes team={team} /><TeamColor team={team}><MatchesCard team={team} /></TeamColor><TeamBlock team={team} band={false} /></>;
    case 2: return <TeamTabs team={team} />;
    case 3: return <><Carousel team={team} /><TeamBlock team={team} /></>;
    case 4: return <GridInBand team={team} />;
    case 5: return <SideList team={team} />;
    default: return <><Dock team={team} /><TeamBlock team={team} /></>;
  }
}
