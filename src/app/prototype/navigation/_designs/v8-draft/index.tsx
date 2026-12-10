'use client';

// v8 Draft: the hero pick screen, with teams. All crests are the grid, two sides are empty. Nobody
// picked: the league and its lenses. One crest picked: that team. Two: their match, their history,
// the preparation, a comparison. The side's players are picked the same way. The lenses always look
// at what is picked; undoing a pick goes up.

import { useTranslations } from 'next-intl';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { usePersona, useSeason } from '../../_shared/context';
import { DesignMessages } from '../../_shared/DesignMessages';
import { PlaceLink, useFocusOnMove, useNav, useReducedMotion, useShortcuts } from '../../_shared/nav';
import { usePickerCorner } from '../../_shared/picker';
import { LiveDot, Pane, TeamCrest } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { Sponsors, TournamentLogo } from '../../_shared/pieces/links';
import { pathOf, samePlace } from '../../_shared/places';
import { titleOf } from '../../_shared/season/resolve';
import type { Player, Team } from '../../_shared/season/world';
import { LensBody, useLenses, type Lens } from './lens';
import { Flight, Grid, MarkSheet, RegisterCall, Side, Suggested, type GroupOf, type Target } from './parts';
import { picksOf, theirMatch } from './picks';
import { pl } from './pl';
import './draft.css';

/** As large as the middle allows: the grid takes about half the height and the width between the sides. */
function cellSize(win: { w: number; h: number }, groups: GroupOf[], n: number): number {
  const side = Math.min(320, Math.max(200, win.w * 0.16));
  const width = win.w - 2 * side - 64;
  const many = groups.length > 1;
  const gcols = groupCols(win.w, groups.length);
  const most = Math.max(...groups.map((g) => g.teams.length));
  const inGroup = many ? Math.min(4, Math.ceil(Math.sqrt(most))) : Math.max(4, Math.min(8, Math.ceil(n / 2)));
  const perRow = inGroup * gcols;
  const rows = many ? Math.ceil(groups.length / gcols) * (Math.ceil(most / inGroup) + 0.4) : Math.ceil(n / perRow);
  const byWidth = (width - (gcols - 1) * 24) / perRow - 8;
  const byHeight = (win.h * 0.56) / rows / 1.05;
  return Math.round(Math.max(72, Math.min(200, byWidth, byHeight)));
}

const groupCols = (w: number, n: number): number => (n > 3 ? (w > 1800 ? 3 : 2) : n);

export default function Draft() {
  return <DesignMessages ns="v8" messages={pl}><Page /></DesignMessages>;
}

function useMedia(query: string): boolean {
  const [on, setOn] = useState(false);
  useLayoutEffect(() => {
    const q = window.matchMedia(query);
    const set = () => setOn(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, [query]);
  return on;
}

/** The window's size, after mounting (the grid's cells follow it). */
function useWindow(): { w: number; h: number } {
  const [box, setBox] = useState({ w: 1280, h: 800 });
  useLayoutEffect(() => {
    const set = () => setBox({ w: window.innerWidth, h: window.innerHeight });
    set();
    window.addEventListener('resize', set);
    return () => window.removeEventListener('resize', set);
  }, []);
  return box;
}

function useGroups(): GroupOf[] {
  const season = useSeason();
  return useMemo(() => {
    if (season.tables.length > 1) return season.tables.map((x) => ({ key: x.group.id, name: x.group.name, teams: x.rows.map((r) => r.team) }));
    return [{ key: 'all', name: '', teams: season.teams }];
  }, [season]);
}

function Page() {
  const tt = useTranslations('v8');
  const nav = useNav();
  const season = useSeason();
  const persona = usePersona();
  const { tournament } = useTournament();
  const reduced = useReducedMotion();
  const phone = useMedia('(max-width: 899px)');
  const ref = useFocusOnMove<HTMLDivElement>();
  usePickerCorner(phone ? 'top-right' : 'bottom-right', 10, phone ? 10 : 10);
  const { place } = nav;
  const picks = picksOf(season, place, nav.query, persona);
  const lenses = useLenses(picks);
  const groups = useGroups();
  const win = useWindow();
  const [gridOpen, setGridOpen] = useState(false);
  const [mark, setMark] = useState(false);
  const special = place.kind === 'card-game' || place.kind === 'caster';

  // On the pick screen a player's own team stands ready on the left, the next rival lit in the grid.
  const ghost = picks.pick && persona.team ? persona.team : null;
  const a = picks.a ?? ghost;
  const b = picks.b;
  const next = a ? season.nextOf(a.id) : null;
  const rival = !b && a && next ? season.opponent(next, a.id)?.id ?? null : null;

  const moves = nav.moves;
  useLayoutEffect(() => { setGridOpen(false); setMark(false); }, [moves]);

  const pairTarget = (x: Team, y: Team): Target => {
    const m = theirMatch(season, x, y);
    return m ? { to: m.place } : { to: { kind: 'prep', pair: [x.slug, y.slug] } };
  };
  const target = (x: Team): Target => (a && a.id !== x.id ? pairTarget(a, x) : { to: x.place });
  const undoA: Target | null = picks.a ? (b ? { to: b.place } : { to: { kind: 'teams' } }) : null;
  const undoB: Target | null = picks.a && b ? { to: picks.a.place } : null;
  const playerA = (p: Player): Target => ({ to: p.place, query: b ? { vs: b.slug, vp: picks.pb?.slug ?? null } : undefined });
  const playerB = (p: Player): Target => (picks.pa && a ? { to: picks.pa.place, query: { vs: b!.slug, vp: p.slug } } : { to: p.place, query: a ? { vs: a.slug } : undefined });

  // Escape: undo the last pick, else up.
  const latest = useRef({ mark, gridOpen, picks, undoB, b, nav });
  latest.current = { mark, gridOpen, picks, undoB, b, nav };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const el = e.target as HTMLElement;
      if (el?.closest?.('input,textarea,select')) return;
      const x = latest.current;
      if (x.mark || x.gridOpen) { setMark(false); setGridOpen(false); e.preventDefault(); return; }
      if (x.picks.pb && x.picks.pa) { e.preventDefault(); x.nav.go(x.picks.pa.place, { query: { vs: x.b?.slug ?? null } }); return; }
      if (x.undoB) { e.preventDefault(); x.nav.go(x.undoB.to, { query: x.undoB.query }); return; }
      if (x.nav.up()) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const lensIndex = lenses.findIndex((l) => l.key === picks.lens);
  const goLens = (d: number) => { const l = lenses[(Math.max(0, lensIndex) + d + lenses.length) % lenses.length]; if (l) nav.go(l.to, { query: l.query }); };
  useShortcuts([
    { keys: ']', label: tt('keys.next'), run: () => goLens(1) },
    { keys: '[', label: tt('keys.prev'), run: () => goLens(-1) },
    { keys: 'g', label: tt('keys.grid'), run: () => { if (!picks.pick) setGridOpen((o) => !o); } },
    { keys: 't', label: tt('keys.mark'), run: () => setMark((o) => !o) },
  ], [lensIndex, lenses.length, picks.pick]);

  const token = `${pathOf(place)}${nav.query('vs') ?? ''}${nav.query('vp') ?? ''}|${gridOpen}`;
  const wideSides = !phone && (picks.pick || picks.family !== 'league' && picks.family !== 'other');
  const live = season.liveMatch;
  const suggested = live ?? (persona.team ? season.nextOf(persona.team.id) : null) ?? season.nextMatch;

  const lensBar = (l: Lens[], className?: string) => (
    <nav aria-label={tt('lenses')} className={cn('dr-lenses flex items-center gap-x-1 overflow-x-auto nav-noscroll', className)} style={{ justifyContent: 'safe center' }}>
      {l.map((x) => (
        <PlaceLink key={x.key} to={x.to} query={x.query} aria-current={x.key === picks.lens ? 'page' : undefined} data-on={x.key === picks.lens || undefined}
          className="dr-lens shrink-0 px-[0.9em] py-[0.75em] font-logik-extended-bold uppercase text-[clamp(13px,0.72vw,22px)] tracking-[0.08em] whitespace-nowrap outline-none">{x.label}</PlaceLink>
      ))}
    </nav>
  );

  const pickScreen = (
    <div className="relative h-full min-h-0 overflow-y-auto nav-scroll">
      <div aria-hidden className="dr-hero absolute inset-x-0 top-0 h-[min(60vh,560px)] pointer-events-none"><Pane className="h-full"><HeroMedia mediaOnly className="h-full" /></Pane></div>
      <div className="relative min-h-full flex flex-col items-center gap-5 px-4 pt-6 pb-8">
        <TournamentLogo kind="main" className="max-h-[110px] max-w-[min(420px,70%)] object-contain" />
        {suggested && suggested.a && suggested.b && <Suggested m={suggested} />}
        <RegisterCall />
        <Grid groups={groups} taken={[a?.id, b?.id].filter((x): x is string => !!x)} rival={rival} target={target} size={phone ? 80 : cellSize(win, groups, season.teams.length)} cols={phone ? 1 : groupCols(win.w, groups.length)} perRow={phone ? 4 : undefined} />
        {lensBar(lenses, 'mt-2 justify-center max-w-full')}
        {tournament?.description && <p className="max-w-[64ch] text-center text-[clamp(14px,0.8vw,20px)] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>{tournament.description.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>}
        <Sponsors height={36} />
      </div>
    </div>
  );

  const body = picks.pick ? pickScreen : <div key={`${pathOf(place)}|${nav.query('l')}|${nav.query('vs')}|${nav.query('vp')}`} className="dr-lens-in absolute inset-0"><LensBody place={place} picks={picks} /></div>;
  const sideA = <Side side="a" team={a} player={picks.pa} wide={wideSides} players={picks.family !== 'two' || place.kind === 'player'} ghost={!!ghost && !picks.a} undo={undoA} open={ghost && !picks.a ? { to: { kind: 'account', tab: 'matches' } } : null} playerTarget={playerA} onEmpty={() => setGridOpen(true)} />;
  const sideB = <Side side="b" team={b} player={picks.pb} wide={wideSides} players={picks.family !== 'two' || place.kind === 'player'} undo={undoB} open={null} playerTarget={playerB} onEmpty={() => setGridOpen(true)} />;
  const gridOverlay = (
    <div className="dr-grid-over absolute inset-0 z-10 overflow-y-auto nav-scroll px-4 py-8" data-open={gridOpen} style={{ background: 'color-mix(in srgb, var(--surface) 94%, transparent)' }}>
      {gridOpen && <Grid groups={groups} taken={[a?.id, b?.id].filter((x): x is string => !!x)} rival={rival} target={target} size={phone ? 80 : 96} cols={phone ? 1 : 2} perRow={phone ? 4 : undefined} />}
    </div>
  );
  const markButton = (
    <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-20">
      <button type="button" onClick={() => setMark((o) => !o)} aria-expanded={mark} aria-label={tt('more')} className="dr-mark w-14 h-14 rounded-full grid place-items-center outline-none">
        <TournamentLogo kind="organizer" height={44} className="rounded-full" />
      </button>
    </div>
  );

  if (special) return <div ref={ref}><LensBody place={place} picks={picks} /></div>;

  if (phone) {
    return (
      <div ref={ref} className="dr relative h-dvh flex flex-col" style={{ color: 'var(--ink)' }}>
        <h1 data-screen-title tabIndex={-1} className="sr-only">{titleOf(season, place)}</h1>
        {!picks.pick && <div className="shrink-0 pr-14 flex items-center" style={{ borderBottom: '1px solid var(--line)' }}>{lensBar(lenses, 'px-2 flex-1 min-w-0')}{live && !samePlace(live.place, place) && <PlaceLink to={live.place} aria-label={`${tt('live')}: ${season.team(live.a)?.name ?? ''} – ${season.team(live.b)?.name ?? ''}`} className="shrink-0 h-11 px-2 inline-flex items-center gap-1.5 font-bold tabular-nums text-[13px]"><LiveDot /><TeamCrest team={season.team(live.a)} size={18} />{live.scoreA}:{live.scoreB}<TeamCrest team={season.team(live.b)} size={18} /></PlaceLink>}</div>}
        <main className="relative flex-1 min-h-0"><Flight token={token} reduced={reduced}>{body}{gridOverlay}</Flight></main>
        <footer className="dr-dock relative shrink-0 grid grid-cols-[minmax(0,1fr)_64px_minmax(0,1fr)] items-center h-[76px] px-2" style={{ borderTop: '1px solid var(--line-strong)', background: 'color-mix(in srgb, var(--surface) 92%, transparent)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          onTouchStart={(e) => { (e.currentTarget as HTMLElement).dataset.x = String(e.touches[0].clientX); }}
          onTouchEnd={(e) => { const x0 = Number((e.currentTarget as HTMLElement).dataset.x); const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 60 && !picks.pick) goLens(dx < 0 ? 1 : -1); }}>
          <MarkSheet open={mark} close={() => setMark(false)} />
          <PhoneSlot team={a} side="a" undo={undoA} onEmpty={() => setGridOpen(true)} ghost={!!ghost && !picks.a} />
          <div className="relative h-full">{markButton}</div>
          <PhoneSlot team={b} side="b" undo={undoB} onEmpty={() => setGridOpen(true)} />
        </footer>
      </div>
    );
  }

  return (
    <div ref={ref} className="dr relative h-dvh grid" style={{ color: 'var(--ink)', gridTemplateColumns: wideSides ? 'clamp(200px, 16vw, 320px) minmax(0,1fr) clamp(200px, 16vw, 320px)' : '72px minmax(0,1fr) 72px' }}>
      <h1 data-screen-title tabIndex={-1} className="sr-only">{titleOf(season, place)}</h1>
      <Flight token={token} reduced={reduced}>
        <aside className="dr-side min-h-0" data-side="a" aria-label={a?.name ?? tt('pickA')}>{sideA}</aside>
        <main className="relative min-w-0 min-h-0 flex flex-col">
          {!picks.pick && (
            <header className="shrink-0 flex items-center gap-4 pl-2 pr-2" style={{ borderBottom: '1px solid var(--line)' }}>
              {lensBar(lenses, 'flex-1 min-w-0 justify-center')}
              <div className="shrink-0 flex items-center gap-4">{live && <Suggested m={live} size="small" />}<RegisterCall /></div>
            </header>
          )}
          <div className="relative flex-1 min-h-0">{body}{gridOverlay}</div>
          <footer className="relative shrink-0 h-[68px]" style={{ borderTop: '1px solid var(--line)' }}><MarkSheet open={mark} close={() => setMark(false)} />{markButton}</footer>
        </main>
        <aside className="dr-side min-h-0" data-side="b" aria-label={b?.name ?? tt('pickB')}>{sideB}</aside>
      </Flight>
    </div>
  );
}

function PhoneSlot({ team, side, undo, onEmpty, ghost }: { team: Team | null; side: 'a' | 'b'; undo: Target | null; onEmpty: () => void; ghost?: boolean }) {
  const tt = useTranslations('v8');
  if (!team) return <button type="button" onClick={onEmpty} aria-label={tt(side === 'a' ? 'pickA' : 'pickB')} className={cn('h-14 flex items-center gap-2', side === 'b' && 'justify-end')}><span className="dr-empty w-12 h-12 grid place-items-center text-xl" style={{ color: 'var(--ink-muted)' }}>+</span></button>;
  return (
    <div className={cn('min-w-0 flex items-center gap-2', side === 'b' && 'flex-row-reverse text-right')}>
      <PlaceLink to={ghost ? { kind: 'account', tab: 'matches' } : team.place} className={cn('shrink-0', ghost && 'dr-ghost')} aria-label={team.name}><span data-w={`t:${team.id}`} data-on="" className="inline-block"><TeamCrest team={team} size={48} /></span></PlaceLink>
      <span className="min-w-0 flex-1 text-[12px] font-bold uppercase leading-tight line-clamp-2" style={{ color: 'var(--ink-title)' }}>{team.name}</span>
      {undo && <PlaceLink to={undo.to} query={undo.query} aria-label={tt('undo', { name: team.name })} className="shrink-0 w-8 h-8 grid place-items-center rounded-full" style={{ color: 'var(--ink-muted)' }}>×</PlaceLink>}
    </div>
  );
}

