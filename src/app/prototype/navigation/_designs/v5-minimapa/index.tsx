'use client';

// v5 Minimapa: the site is a place. Start is the Dota map in the tournament's colours, every drawn
// thing a link with a living line: our base is Start and you, the enemy's base the bracket and its
// final, the middle lane the season with a tower for every round, the top lane the tables, the bottom
// lane the teams as creeps, the river the day's matches as runes, the jungles the statistics, Roshan's
// pit the records. Elsewhere the map sits in the corner as the minimap with the camera on the place;
// the camera moves the way the map lies.

import { Bell, Map as MapIcon, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { useIsLight, useNotifications, usePersona, useSeason } from '../../_shared/context';
import { DesignMessages } from '../../_shared/DesignMessages';
import { PlaceLink, useEscapeUp, useFocusOnMove, useNav, useReducedMotion, useShortcuts } from '../../_shared/nav';
import { usePickerCorner } from '../../_shared/picker';
import { FitText, LiveDot, Pane, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { HeroButtons, SocialLinks, Sponsors, TournamentLogo } from '../../_shared/pieces/links';
import { Countdown, MatchRow } from '../../_shared/pieces/matches';
import { pathOf, samePlace, type Place } from '../../_shared/places';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { ScheduleScreen } from '../../_shared/screens/ScheduleScreen';
import { titleOf } from '../../_shared/season/resolve';
import { words } from '../../_shared/season/time';
import { t } from '../../_shared/text';
import { MapArt } from './art';
import type { Pt } from './geo';
import { buildMap, cameraOf, chainOf, runeMatches, type MapNode } from './nodes';
import { pl } from './pl';
import './minimapa.css';

export default function Minimapa() {
  return <DesignMessages ns="v5" messages={pl}><Page /></DesignMessages>;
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

type Dir = 'up' | 'down' | 'left' | 'right';
const VEC: Record<Dir, Pt> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** The neighbour in a direction, among the things of the same lane or jungle only; null when there is none that way. */
function neighbourIn(chain: MapNode[], from: Pt, dir: Dir, here: Place): MapNode | null {
  const [vx, vy] = VEC[dir];
  const i = chain.findIndex((n) => samePlace(n.place, here));
  const near = i >= 0 ? [chain[i - 1], chain[i + 1]].filter((n): n is MapNode => !!n) : chain;
  let best: MapNode | null = null;
  let score = -Infinity;
  for (const n of near) {
    const dx = n.at[0] - from[0];
    const dy = n.at[1] - from[1];
    const d = Math.hypot(dx, dy) || 1;
    const cos = (dx * vx + dy * vy) / d;
    if (cos > 0.2 && cos - d / 4000 > score) { score = cos - d / 4000; best = n; }
  }
  return best;
}

function useMap() {
  const season = useSeason();
  const persona = usePersona();
  const unread = useNotifications().filter((n) => n.unread).length;
  const tt = useTranslations('v5');
  return useMemo(() => buildMap(season, persona, unread, { unread: (n) => tt('unread', { n }), kills: (value, player) => tt('kills', { value, player }) }), [season, persona, unread, tt]);
}

/** The screen; on every move it comes in the way the camera went on the map. */
function Stage({ place, from, to, reduced, titled }: { place: Place; from: { at: Pt; size: number } | null; to: { at: Pt; size: number }; reduced: boolean; titled: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const key = pathOf(place);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !from || reduced) return;
    const dx = to.at[0] - from.at[0];
    const dy = to.at[1] - from.at[1];
    const d = Math.hypot(dx, dy) || 1;
    const zoom = to.size / from.size;
    const push = d > 20 ? 90 : 0;
    const scale = zoom < 0.9 ? 0.93 : zoom > 1.1 ? 1.06 : 1;
    el.animate([{ transform: `translate(${(dx / d) * push}px, ${(dy / d) * push}px) scale(${scale})`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.22,.9,.24,1)' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per place
  }, [key]);
  const live = !!useSeason().liveMatch;
  return <div ref={ref} key={key} className="absolute inset-0">{place.kind === 'schedule' ? <ScheduleScreen unit={place.unit} live={!live} title={titled} /> : <PlaceScreen place={place} title={titled} />}</div>;
}

function Page() {
  const tt = useTranslations('v5');
  const nav = useNav();
  const season = useSeason();
  const light = useIsLight();
  const reduced = useReducedMotion();
  const wide = useMedia('(min-width: 1024px)');
  const { place } = nav;
  const home = place.kind === 'start';
  const special = place.kind === 'card-game' || place.kind === 'caster';
  const ref = useFocusOnMove<HTMLDivElement>();
  usePickerCorner('bottom-right', 10, 10);

  const { nodes, lanes, runeLabel } = useMap();
  const cam = cameraOf(season, place, nodes, lanes);
  const currentNode = nodes.find((n) => samePlace(n.place, place)) ?? null;
  const current = currentNode?.id ?? null;
  const chain = chainOf(nodes, place, currentNode);
  const [overlay, setOverlay] = useState(false);
  const [hot, setHot] = useState<string | null>(null);

  // The camera's last places, for the trail and the move.
  const last = useRef<{ at: Pt; size: number } | null>(null);
  const [trail, setTrail] = useState<Pt[]>([]);
  const prev = last.current && pathOf(place) !== '' ? last.current : null;
  useEffect(() => {
    const was = last.current;
    last.current = cam;
    if (was && (was.at[0] !== cam.at[0] || was.at[1] !== cam.at[1])) setTrail((t) => [...t, was.at].slice(-3));
    setOverlay(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [nav.moves]);

  const walk = (dir: Dir) => { const n = neighbourIn(chain, cam.at, dir, place); if (n) nav.go(n.place); };
  useShortcuts([
    { keys: 'm', label: tt('keys.map'), run: () => { if (!home) setOverlay((o) => !o); } },
    { keys: 'ArrowUp', label: tt('keys.up'), run: () => walk('up') },
    { keys: 'ArrowDown', label: tt('keys.down'), run: () => walk('down') },
    { keys: 'ArrowLeft', label: tt('keys.left'), run: () => walk('left') },
    { keys: 'ArrowRight', label: tt('keys.right'), run: () => walk('right') },
  ], [pathOf(place), chain.map((n) => n.id).join()]);
  useEscapeUp(!overlay);
  useEffect(() => {
    if (!overlay) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); setOverlay(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlay]);

  const art = (mode: 'big' | 'phone') => <MapArt nodes={nodes} lanes={lanes} mode={mode} hot={hot} setHot={setHot} current={current} runeLabel={runeLabel} title={tt('map')} camera={home ? null : cam} onGo={() => setOverlay(false)} />;

  return (
    <div ref={ref} className="mm relative h-dvh overflow-hidden" data-light={light} style={{ color: 'var(--ink)' }}>
      {home ? (wide ? <StartWide map={art('big')} /> : <StartPhone map={art('phone')} />) : (
        <>
          <main className="mm-stage absolute inset-y-0 right-0" style={{ left: wide && !special ? 'var(--mm-rail)' : 0, ['--mm-rail' as string]: 'clamp(272px, 18vw, 400px)' }}>
            <Stage place={place} from={prev} to={cam} reduced={reduced} titled={!wide} />
          </main>
          {!special && (wide
            ? <Rail nodes={nodes} chain={chain} hot={hot} setHot={setHot} current={current} cam={cam} trail={trail} lanes={lanes} openMap={() => setOverlay(true)} />
            : <PhoneMap cam={cam} nodes={nodes} lanes={lanes} open={overlay} setOpen={setOverlay} map={art('phone')} />)}
          {wide && !special && (
            <div className="mm-sheet fixed inset-0 z-[9] grid place-items-center" data-open={overlay} style={{ background: 'color-mix(in srgb, var(--surface) 88%, transparent)' }} onMouseDown={(e) => { if (e.target === e.currentTarget) setOverlay(false); }}>
              <div className="relative" style={{ width: 'min(calc(100dvh - 48px), calc(100vw - 48px))', aspectRatio: '1' }}>
                {overlay && art('big')}
                <button type="button" onClick={() => setOverlay(false)} aria-label={tt('closeMap')} className="absolute -right-2 -top-2 w-11 h-11 grid place-items-center rounded-full" style={{ background: 'var(--surface)', border: '1px solid var(--line)', color: 'var(--ink)' }}><X className="w-5 h-5" aria-hidden /></button>
              </div>
            </div>
          )}
        </>
      )}
      {/* The screen reader's name of where we are on Start. */}
      {home && <h1 data-screen-title tabIndex={-1} className="sr-only">{season.world.bundle.config.name}</h1>}
    </div>
  );
}

/** Live or registration: one action from everywhere. */
function Call({ className, pill }: { className?: string; pill?: boolean }) {
  const season = useSeason();
  const persona = usePersona();
  const tt = useTranslations('v5');
  const live = season.liveMatch;
  if (live) {
    const a = season.team(live.a);
    const b = season.team(live.b);
    return (
      <PlaceLink to={live.place} title={`${a?.name ?? ''} – ${b?.name ?? ''}`} className={cn('flex items-center gap-2 py-2 text-[14px] hover:underline underline-offset-4', className)} style={pill ? { background: 'var(--surface)', boxShadow: '0 0 0 1px var(--line-strong), 0 6px 18px rgba(0,0,0,.3)' } : undefined}>
        <LiveDot /><b className="uppercase tracking-wide shrink-0" style={{ color: 'var(--live)' }}>{tt('live')}</b>
        <TeamCrest team={a} size={20} /><b className="tabular-nums shrink-0" style={{ color: 'var(--ink-heading)' }}>{live.scoreA}:{live.scoreB}</b><TeamCrest team={b} size={20} />
      </PlaceLink>
    );
  }
  if (season.registrationOpen && !persona.team) return <PlaceLink to={{ kind: 'account', tab: 'register' }} className={cn('flex items-center gap-2 py-2 text-[14px] hover:underline underline-offset-4', className)} style={pill ? { background: 'var(--surface)', boxShadow: '0 0 0 1px var(--line-strong), 0 6px 18px rgba(0,0,0,.3)' } : undefined}><span className="w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} /><b className="uppercase tracking-wide" style={{ color: 'var(--mark)' }}>{tt('registration')}</b><Countdown to={season.registration.closes} /></PlaceLink>;
  return null;
}

function You() {
  const persona = usePersona();
  const unread = useNotifications().filter((n) => n.unread).length;
  if (persona.key === 'guest') return <PlaceLink to={{ kind: 'signin' }} className="py-2 text-[14px] font-semibold hover:underline underline-offset-4">{t('places.signin')}</PlaceLink>;
  return (
    <div className="flex items-center gap-2 min-w-0">
      <PlaceLink to={{ kind: 'account', tab: 'profile' }} className="flex items-center gap-2 min-w-0 py-1 hover:underline underline-offset-4"><PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={26} /><span className="truncate text-[14px] font-semibold">{persona.name}</span></PlaceLink>
      <PlaceLink to={{ kind: 'notifications' }} aria-label={`Powiadomienia${unread ? `: ${unread}` : ''}`} className="relative ml-auto w-10 h-10 grid place-items-center rounded-full hover:bg-[var(--wash)]">
        <Bell className="w-[18px] h-[18px]" aria-hidden />{unread > 0 && <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full text-[10px] font-bold grid place-items-center text-white" style={{ background: 'var(--live)' }}>{unread}</span>}
      </PlaceLink>
    </div>
  );
}

function Rail({ nodes, chain, lanes, hot, setHot, current, cam, trail, openMap }: { nodes: MapNode[]; chain: MapNode[]; lanes: ReturnType<typeof buildMap>['lanes']; hot: string | null; setHot: (h: string | null) => void; current: string | null; cam: { at: Pt; size: number }; trail: Pt[]; openMap: () => void }) {
  const nav = useNav();
  const season = useSeason();
  const tt = useTranslations('v5');
  const title = titleOf(season, nav.place);
  const pointed = hot ? nodes.find((n) => n.id === hot) : null;
  const list = chain.length ? chain : nodes.filter((n) => n.kind === 'rune');
  return (
    <aside className="mm-rail fixed inset-y-0 left-0 z-[5] flex flex-col" style={{ width: 'clamp(272px, 18vw, 400px)', borderRight: '1px solid var(--line)', background: 'color-mix(in srgb, var(--surface) 55%, transparent)' }}>
      <PlaceLink to={{ kind: 'start' }} className="flex items-center gap-3 px-5 pt-5 pb-3 min-w-0" aria-label={season.world.bundle.config.name}>
        <TournamentLogo kind="organizer" height={34} className="rounded-full shrink-0" />
        <TournamentLogo kind="inline" height={22} className="min-w-0" />
      </PlaceLink>
      <div className="px-5 pt-3 pb-3 min-w-0">
        <h1 data-screen-title tabIndex={-1} key={pathOf(nav.place)} className="nav-in"><FitText text={title} max={30} min={15} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} /></h1>
      </div>
      {/* The place's own lane or jungle (or the day's matches): what the arrows walk through. */}
      <nav aria-label={tt('along')} className="flex-1 min-h-0 overflow-y-auto nav-scroll px-3" style={{ borderTop: '1px solid var(--line)' }}>
        <ol className="py-1">
          {list.map((n) => {
            const on = n.id === current;
            return (
              <li key={n.id}>
                <PlaceLink to={n.place} onMouseEnter={() => setHot(n.id)} onMouseLeave={() => setHot(null)} className="flex items-center gap-2.5 min-h-[36px] px-2 text-[13px] leading-tight hover:bg-[var(--wash)]"
                  style={on ? { background: 'var(--accent-wash)', boxShadow: 'inset 3px 0 0 var(--accent)', color: 'var(--ink-heading)' } : { color: 'var(--ink)' }}>
                  {n.team ? <TeamCrest team={n.team} size={20} /> : <span aria-hidden className="w-5 text-center" style={{ color: n.live ? 'var(--live)' : n.fallen ? 'var(--ink-muted)' : 'var(--mark)' }}>{n.kind === 'camp' ? '▲' : n.kind === 'rune' ? '◆' : '■'}</span>}
                  <span className={cn('flex-1 min-w-0 truncate', on && 'font-bold')}>{n.label}</span>
                  {n.kind !== 'camp' && n.line && <span className="shrink-0 text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{n.line}</span>}
                </PlaceLink>
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="px-5 pt-2" style={{ borderTop: '1px solid var(--line)' }}><Call /></div>
      <div className="px-5 pb-2"><You /></div>
      <div className="px-3 pb-3">
        <p className="h-9 px-2 flex flex-col justify-end text-[12px] leading-tight min-w-0" aria-hidden>
          {pointed && <><b className="truncate uppercase tracking-wide font-logik-extended-bold" style={{ color: 'var(--ink-heading)' }}>{pointed.label}</b>{pointed.line && <span className="truncate" style={{ color: 'var(--ink-muted)' }}>{pointed.line}</span>}</>}
        </p>
        <div className="relative aspect-square w-full overflow-hidden" style={{ boxShadow: '0 0 0 1px var(--line-strong)' }}>
          <MapArt nodes={nodes} lanes={lanes} mode="mini" hot={hot} setHot={setHot} current={current} camera={cam} trail={trail} />
          <button type="button" onClick={openMap} aria-label={`${tt('openMap')} (M)`} title={`${tt('openMap')} (M)`} className="absolute right-1.5 top-1.5 w-9 h-9 grid place-items-center rounded-full" style={{ background: 'color-mix(in srgb, var(--surface) 80%, transparent)', color: 'var(--ink)' }}><MapIcon className="w-4 h-4" aria-hidden /></button>
        </div>
      </div>
    </aside>
  );
}

function StartWide({ map }: { map: React.ReactNode }) {
  const { tournament } = useTournament();
  const season = useSeason();
  const d = words(season.now, season.zone);
  return (
    <div className="mm-start h-full grid grid-cols-[minmax(0,1fr)_auto] gap-[clamp(16px,2.5vw,56px)] pl-[clamp(20px,3vw,72px)] pr-3 py-3">
      <section className="min-w-0 min-h-0 flex flex-col gap-5 py-4">
        <div className="flex items-center gap-3 text-[13px]" style={{ color: 'var(--ink-muted)' }}><TournamentLogo kind="organizer" height={30} className="rounded-full" /><span className="first-letter:uppercase">{d.weekdayLong}, {d.dateLong}</span></div>
        <Pane className="flex-1 min-h-[160px]"><HeroMedia mediaOnly className="h-full" /></Pane>
        <div className="min-w-0">
          <h2 className="font-logik-extended-bold uppercase text-[clamp(18px,1.7vw,34px)] leading-tight mb-2 [overflow-wrap:anywhere]" style={{ color: 'var(--ink-heading)' }}>{tournament?.heroTitle || tournament?.name}</h2>
          <p className="text-[clamp(14px,0.95vw,18px)] leading-relaxed max-w-[62ch]" style={{ color: 'var(--ink-muted)' }}>{tournament?.description?.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>
        </div>
        <HeroButtons />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2"><SocialLinks size={22} /><Sponsors height={32} /></div>
      </section>
      <div className="relative self-center" style={{ height: 'min(calc(100dvh - 24px), 64vw)', aspectRatio: '1' }}>{map}</div>
    </div>
  );
}

function StartPhone({ map }: { map: React.ReactNode }) {
  const { tournament } = useTournament();
  return (
    <div className="mm-start h-full overflow-y-auto nav-scroll">
      <div className="w-full aspect-square">{map}</div>
      <Runes />
      <section className="px-4 py-6 flex flex-col gap-5">
        <Pane><HeroMedia /></Pane>
        <div>
          <h2 className="font-logik-extended-bold uppercase text-xl mb-2" style={{ color: 'var(--ink-heading)' }}>{tournament?.heroTitle || tournament?.name}</h2>
          <p className="text-[15px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>{tournament?.description?.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>
        </div>
        <HeroButtons />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2"><SocialLinks size={22} /><Sponsors height={32} /></div>
      </section>
    </div>
  );
}

/** The day's matches under the phone's map: the runes, readable. */
function Runes() {
  const season = useSeason();
  const { list, label } = runeMatches(season);
  if (!list.length) return null;
  return (
    <section className="px-4 pt-4">
      <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] mb-1" style={{ color: 'var(--mm-rune)' }}>{label}</h2>
      {list.map((m) => <MatchRow key={m.id} match={m} showDay={false} />)}
    </section>
  );
}

/** The phone: a round minimap under the thumb; tapped, the map rises from the bottom. It steps aside while the screen scrolls down. */
function PhoneMap({ cam, nodes, lanes, open, setOpen, map }: { cam: { at: Pt; size: number }; nodes: MapNode[]; lanes: ReturnType<typeof buildMap>['lanes']; open: boolean; setOpen: (o: boolean) => void; map: React.ReactNode }) {
  const tt = useTranslations('v5');
  const nav = useNav();
  const season = useSeason();
  const [away, setAway] = useState(false);
  useEffect(() => {
    let lastY = new Map<EventTarget, number>();
    const onScroll = (e: Event) => {
      const el = e.target as HTMLElement;
      if (!(el instanceof HTMLElement) || el.clientHeight < window.innerHeight * 0.4) return;
      const y = el.scrollTop;
      const before = lastY.get(el) ?? 0;
      if (Math.abs(y - before) > 6) setAway(y > before && y > 40);
      lastY.set(el, y);
    };
    document.addEventListener('scroll', onScroll, true);
    return () => { document.removeEventListener('scroll', onScroll, true); lastY = new Map(); };
  }, []);
  const v = 340;
  const view: [number, number, number, number] = [Math.max(0, Math.min(1000 - v, cam.at[0] - v / 2)), Math.max(0, Math.min(1000 - v, cam.at[1] - v / 2)), v, v];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={tt('openMap')} data-away={away && !open} className="mm-round fixed left-3 z-[6] w-[68px] h-[68px] rounded-full overflow-hidden"
        style={{ bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))', boxShadow: '0 0 0 2px var(--line-strong), 0 6px 18px rgba(0,0,0,.35)' }}>
        <span className="pointer-events-none absolute inset-0"><MapArt nodes={nodes} lanes={lanes} mode="mini" camera={cam} view={view} /></span>
      </button>
      <div className="mm-round fixed left-[88px] right-[64px] z-[6] flex items-center" data-away={away && !open} style={{ bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}>
        <Call className="max-w-full px-4 min-h-[44px] rounded-full !py-0" pill />
      </div>
      <div className="mm-sheet fixed inset-x-0 bottom-0 z-[9] flex flex-col" data-open={open} style={{ background: 'var(--surface)', borderTop: '1px solid var(--line-strong)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <div className="flex items-center gap-2 px-4 h-14">
          <h2 className="min-w-0 flex-1"><FitText text={titleOf(season, nav.place)} max={20} min={13} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} /></h2>
          <button type="button" onClick={() => setOpen(false)} aria-label={tt('closeMap')} className="w-11 h-11 grid place-items-center rounded-full" style={{ color: 'var(--ink)' }}><X className="w-5 h-5" aria-hidden /></button>
        </div>
        <div className="w-full aspect-square max-h-[calc(100dvh-140px)] mx-auto" style={{ maxWidth: 'calc(100dvh - 140px)' }}>{open && map}</div>
        <div className="px-4 py-2"><Call /></div>
      </div>
    </>
  );
}
