'use client';

// v1 Wydanie: the site as a sports paper. Start is today's front page, set by what is going on; every
// story is a door that grows into its page and shrinks back into its slot. Inside a page a running
// head names where you are, and its foot offers three more stories. "Spis", the index, lies under
// everything and comes up from below.

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useTournament } from '@/context/TournamentContext';
import { useSeason } from '../../_shared/context';
import { DesignMessages } from '../../_shared/DesignMessages';
import { PlaceLink, useFocusOnMove, useNav, useReducedMotion, useShortcuts } from '../../_shared/nav';
import { usePickerCorner } from '../../_shared/picker';
import { pathOf, samePlace, sectionOf, type Place } from '../../_shared/places';
import { LiveDot, TeamCrest } from '../../_shared/pieces/basics';
import { TournamentLogo } from '../../_shared/pieces/links';
import { useLiveGame } from '../../_shared/pieces/matches';
import { neighbours, titleOf } from '../../_shared/season/resolve';
import { tablesName } from '../../_shared/season/search';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { t as shared } from '../../_shared/text';
import { Front } from './Front';
import { grow, rise, shrink, slide, type LayerEls } from './motion';
import { pl } from './pl';
import { Related } from './Related';
import { Spis } from './Spis';
import { RegisterLink, SpisButton, SpisContext, SpisMark, You, useSpis } from './you';
import './wydanie.css';

const FIT = new Set(['stats', 'stats-advanced', 'swiss', 'bracket', 'lan']);
const isFit = (p: Place) => FIT.has(p.kind) || (p.kind === 'stats-page' && p.id !== 'rankingi');
const OWN_FRAME = new Set(['card-game', 'caster']);

export default function Wydanie() {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open, setOpen }), [open]);
  return (
    <DesignMessages ns="v1" messages={pl}>
      <SpisContext.Provider value={value}><Paper /></SpisContext.Provider>
    </DesignMessages>
  );
}

// ---------------------------------------------------------------- the running head

function sectionTitle(season: ReturnType<typeof useSeason>, place: Place): string {
  const s = sectionOf(place);
  if (s === 'tables') return season.has.lan ? shared('places.swiss') : tablesName(season);
  if (s === 'unknown' || s === 'start') return '';
  return shared(`places.${s}`);
}

function RunningHead() {
  const t = useTranslations('v1');
  const nav = useNav();
  const season = useSeason();
  const { tournament } = useTournament();
  const { prev, next } = neighbours(season, nav.place);
  const section = sectionTitle(season, nav.place);
  const title = titleOf(season, nav.place);
  const sectionPlace: Place | null = ({ tables: { kind: 'tables' }, schedule: { kind: 'schedule' }, teams: { kind: 'teams' }, stats: { kind: 'stats' }, cards: { kind: 'cards' }, account: { kind: 'account', tab: 'profile' } } as Record<string, Place>)[sectionOf(nav.place)] ?? null;
  const arrow = 'v1-focus grid place-items-center w-9 h-10 text-[22px] leading-none transition-transform hover:scale-110';
  return (
    <header className="v1-head fixed inset-x-0 top-0 z-[30] h-12 sm:h-14 flex items-center gap-2 sm:gap-4 v1-gutter !pr-2 sm:!pr-4"
      style={{ background: 'color-mix(in srgb, var(--surface) 94%, transparent)', borderBottom: '1px solid var(--ink-title)', color: 'var(--ink)' }}>
      <PlaceLink to={{ kind: 'start' }} title={t('home')} className="v1-focus flex items-center gap-2.5 shrink-0 min-w-0">
        <TournamentLogo kind="organizer" height={30} className="rounded-full" />
        <span className="hidden lg:block font-logik-extended-bold text-[15px] truncate max-w-[22vw]" style={{ color: 'var(--ink-title)' }}>{tournament?.name}</span>
      </PlaceLink>
      <span aria-hidden className="hidden lg:block w-px h-6" style={{ background: 'var(--line-strong)' }} />
      <p className="flex-1 min-w-0 flex items-baseline gap-2 truncate text-[14px] sm:text-[15px]">
        {section && section !== title && (sectionPlace && !samePlace(sectionPlace, nav.place)
          ? <PlaceLink to={sectionPlace} className="v1-focus shrink-0 font-semibold hover:underline underline-offset-4" style={{ color: 'var(--mark)' }}>{section}</PlaceLink>
          : <span className="shrink-0 font-semibold" style={{ color: 'var(--mark)' }}>{section}</span>)}
        <span className="truncate font-logik-extended-bold" style={{ color: 'var(--ink-title)' }}>{title}</span>
      </p>
      {(prev || next) && (
        <span className="hidden sm:flex items-center">
          {prev ? <PlaceLink to={prev} aria-label={t('prev', { name: titleOf(season, prev) })} title={titleOf(season, prev)} className={arrow} style={{ color: 'var(--ink-heading)' }}>‹</PlaceLink> : <span className="w-9" />}
          {next ? <PlaceLink to={next} aria-label={t('next', { name: titleOf(season, next) })} title={titleOf(season, next)} className={arrow} style={{ color: 'var(--ink-heading)' }}>›</PlaceLink> : <span className="w-9" />}
        </span>
      )}
      <RegisterLink className="hidden sm:inline-flex shrink-0" />
      <You className="shrink-0" />
      <SpisButton className="hidden sm:inline-flex shrink-0" />
    </header>
  );
}

// ---------------------------------------------------------------- live line and thumb bar

function useLiveElsewhere() {
  const season = useSeason();
  const { place } = useNav();
  const m = season.liveMatch;
  return m && !(place.kind === 'match' && season.match(place.id)?.id === m.id) && place.kind !== 'start' ? m : null;
}

function LiveLine() {
  const t = useTranslations('v1');
  const season = useSeason();
  const m = useLiveElsewhere();
  const game = useLiveGame(m);
  if (!m) return null;
  const a = season.team(m.a);
  const b = season.team(m.b);
  const kills = game ? (game.radiantId === m.a ? `${game.radiantKills}:${game.direKills}` : `${game.direKills}:${game.radiantKills}`) : null;
  return (
    <PlaceLink to={m.place} className="v1-head v1-focus hidden sm:flex fixed inset-x-0 bottom-0 z-[30] h-11 items-center gap-4 v1-gutter text-[15px]"
      style={{ background: 'color-mix(in srgb, var(--surface) 96%, transparent)', borderTop: '1px solid var(--line-strong)', color: 'var(--ink)' }}>
      <span className="flex items-center gap-2 font-logik-extended-bold" style={{ color: 'var(--live)' }}><LiveDot />{t('live.line')}</span>
      <TeamCrest team={a} size={22} /><span className="font-semibold truncate">{a?.name}</span>
      <span className="font-logik-extended-bold tabular-nums" style={{ color: 'var(--ink-heading)' }}>{m.scoreA}:{m.scoreB}</span>
      <span className="font-semibold truncate">{b?.name}</span><TeamCrest team={b} size={22} />
      {game && <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>{shared('match.game', { n: game.number })} · {kills}</span>}
    </PlaceLink>
  );
}

/** The phone's bar for a thumb: the live match on the left, the index in the middle. */
function ThumbBar() {
  const t = useTranslations('v1');
  const season = useSeason();
  const { setOpen } = useSpis();
  const { place } = useNav();
  const m = season.liveMatch && !(place.kind === 'match' && season.match(place.id)?.id === season.liveMatch.id) ? season.liveMatch : null;
  return (
    <div className="sm:hidden fixed inset-x-0 bottom-0 z-[30] h-[68px] pb-[env(safe-area-inset-bottom)] flex items-center justify-center gap-2 px-3 pointer-events-none">
      {m && (
        <PlaceLink to={m.place} aria-label={t('live.open')} className="v1-focus pointer-events-auto order-last flex items-center gap-1.5 h-12 pl-2.5 pr-3 rounded-full" style={{ background: 'var(--surface)', boxShadow: '0 0 0 1px var(--line-strong)', color: 'var(--ink)' }}>
          <LiveDot /><TeamCrest team={season.team(m.a)} size={20} /><b className="tabular-nums text-[14px]">{m.scoreA}:{m.scoreB}</b><TeamCrest team={season.team(m.b)} size={20} />
        </PlaceLink>
      )}
      <RegisterLink className="pointer-events-auto !h-12 rounded-full !px-4" />
      <button type="button" onClick={() => setOpen(true)} className="v1-focus pointer-events-auto flex items-center gap-2.5 h-12 px-5 rounded-full font-logik-extended-bold text-[16px] text-white active:scale-95 transition-transform"
        style={{ background: 'var(--accent)', boxShadow: '0 8px 24px rgba(0,0,0,.35)' }}>
        <SpisMark />{t('contents')}
      </button>
    </div>
  );
}

function usePhone(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(max-width: 639px)');
    const set = () => setPhone(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, []);
  return phone;
}

// ---------------------------------------------------------------- layers

interface LayerItem { key: string; place: Place; /** Mounted by a move: its screen comes a frame later. */ fresh: boolean; scroll: number }

const Layer = React.memo(React.forwardRef<HTMLDivElement, { place: Place; top: boolean; fresh: boolean; scroll: number; onSwipe: (sign: 1 | -1) => void }>(function Layer({ place, top, fresh, scroll, onSwipe }, ref) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const own = useRef<HTMLDivElement | null>(null);
  // The frame of the input shows the layer at once; the screen, which may be heavy, follows a frame later.
  const [ready, setReady] = useState(!fresh);
  useEffect(() => {
    if (ready) return;
    // After the next paint, not before it.
    let timer = 0;
    let g = 0;
    const f = requestAnimationFrame(() => { g = requestAnimationFrame(() => { timer = window.setTimeout(() => setReady(true), 0); }); });
    return () => { cancelAnimationFrame(f); cancelAnimationFrame(g); window.clearTimeout(timer); };
  }, [ready]);
  useLayoutEffect(() => { if (ready && scroll && own.current) own.current.scrollTop = scroll; }, [ready, scroll]);
  // A layer that is leaving cannot be reached by keys or clicks.
  useEffect(() => { if (own.current) own.current.inert = !top; }, [top]);
  const setRef = (el: HTMLDivElement | null) => { own.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; };
  const fit = isFit(place);
  const front = place.kind === 'start';
  return (
    <div ref={setRef} className="v1-layer" data-layer={pathOf(place) || '/'} style={{ zIndex: top ? 2 : 1 }} aria-hidden={top ? undefined : true}
      onPointerDown={(e) => { if (e.pointerType === 'touch') start.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s || front) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) onSwipe(dx < 0 ? 1 : -1);
      }}>
      <div className="v1-inner">
        <div className="v1-plate" data-plate />
        <div className="relative">
          {front ? (ready ? <Front /> : <div className="h-dvh" />) : (
            <>
              <div className="h-12 sm:h-14" />
              <section className="v1-screen" style={fit ? { height: 'calc(100dvh - 56px)' } : { minHeight: 'calc(100dvh - 56px)' }}>
                {ready && <PlaceScreen place={place} />}
              </section>
              {ready && <Related place={place} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}));

function Paper() {
  const nav = useNav();
  const season = useSeason();
  const { open, setOpen } = useSpis();
  const reduced = useReducedMotion();
  const focusRef = useFocusOnMove<HTMLDivElement>();
  const key = pathOf(nav.place) || '/';
  const scrolls = useRef(new Map<string, number>());

  // The current layer and, while it moves, the one before it.
  const [layers, setLayers] = useState<LayerItem[]>([{ key, place: nav.place, fresh: false, scroll: 0 }]);
  if (layers[layers.length - 1].key !== key) {
    const returning = nav.direction === 'back' || nav.direction === 'up' || nav.direction === 'forward';
    const item: LayerItem = { key, place: nav.place, fresh: true, scroll: returning ? scrolls.current.get(key) ?? 0 : 0 };
    setLayers((l) => [...l.filter((x) => x.key !== key).slice(-1), item]);
  } else if (layers[layers.length - 1].place !== nav.place && !samePlace(layers[layers.length - 1].place, nav.place)) setLayers((l) => [...l.slice(0, -1), { ...l[l.length - 1], place: nav.place }]);

  const els = useRef(new Map<string, HTMLDivElement>());
  const running = useRef<Animation[]>([]);
  const click = useRef<{ el: HTMLElement; rect: DOMRect; at: number } | null>(null);
  /** Where each page grew from, so that going back shrinks it there without measuring anything. */
  const slots = useRef(new Map<string, { from: string; rect: DOMRect }>());
  const slideSign = useRef<1 | -1 | null>(null);

  // Where the last click came from: the story that will grow. Measured in the input's own frame.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLElement | null;
      if (!a || a.closest('.v1-spis') || a.closest('header.v1-head')) { click.current = null; return; }
      const el = (a.closest('[data-story]') as HTMLElement | null) ?? a;
      click.current = { el, rect: el.getBoundingClientRect(), at: performance.now() };
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  // Every layer's scroll, kept by its address.
  const refs = useRef(new Map<string, (el: HTMLDivElement | null) => void>());
  const remember = useCallback((k: string) => {
    let f = refs.current.get(k);
    if (!f) {
      f = (el: HTMLDivElement | null) => {
        const map = els.current;
        if (el) { map.set(k, el); el.onscroll = () => { scrolls.current.set(k, el.scrollTop); }; } else { map.delete(k); refs.current.delete(k); }
      };
      refs.current.set(k, f);
    }
    return f;
  }, []);

  const moves = nav.moves;
  useLayoutEffect(() => {
    if (moves === 0) return;
    running.current.forEach((a) => a.cancel());
    running.current = [];
    const top = els.current.get(key);
    if (!top) return;
    const back = nav.direction === 'back' || nav.direction === 'up';
    if (!back) scrolls.current.set(key, 0);
    const prevItem = layers.length > 1 ? layers[layers.length - 2] : null;
    const under = prevItem ? els.current.get(prevItem.key) ?? null : null;
    const finish = () => setLayers((l) => (l.length > 1 && l[l.length - 1].key === key ? l.slice(-1) : l));
    if (reduced || !under || !prevItem) { finish(); click.current = null; return; }
    const parts = (el: HTMLDivElement): LayerEls => ({ outer: el, inner: el.firstElementChild as HTMLElement, plate: el.querySelector<HTMLElement>('[data-plate]') });
    const c = click.current;
    click.current = null;
    let anims: Animation[];
    const sign = slideSign.current;
    slideSign.current = null;
    const slot = slots.current.get(prevItem.key);
    if (sign) anims = slide(top, under, sign);
    else if (back) {
      // The page we leave goes back into the slot it grew from, if we return to where it came from.
      if (slot && slot.from === key) {
        under.style.zIndex = '3';
        anims = shrink(parts(under), slot.rect, top, scrolls.current.get(prevItem.key) ?? 0);
      } else anims = rise(top, under, true);
    } else if (c && performance.now() - c.at < 800 && c.rect.width > 4) {
      slots.current.set(key, { from: prevItem.key, rect: c.rect });
      anims = grow(parts(top), c.rect, c.el, under);
    } else anims = rise(top, under);
    running.current = anims;
    const main = anims[0];
    main.addEventListener('finish', finish);
    return () => main.removeEventListener('finish', finish);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one transition per move
  }, [moves]);

  // A fast second move: the transition before it ends at once.
  useEffect(() => () => { running.current.forEach((a) => a.cancel()); }, []);

  const go = useCallback((sign: 1 | -1) => {
    const n = neighbours(season, nav.place);
    const to = sign > 0 ? n.next : n.prev;
    if (!to) return;
    slideSign.current = sign;
    nav.go(to);
  }, [season, nav]);

  const goRef = useRef(go);
  goRef.current = go;
  const onSwipe = useCallback((sign: 1 | -1) => goRef.current(sign), []);

  const t = useTranslations('v1');
  useShortcuts([
    { keys: 's', label: t('contents'), run: () => setOpen(!open) },
    { keys: '/', label: t('find'), run: () => setOpen(true), hidden: true },
    { keys: 'ArrowLeft', label: shared('common.prev'), run: () => go(-1) },
    { keys: 'ArrowRight', label: shared('common.next'), run: () => go(1) },
    ...(season.liveMatch ? [{ keys: 'l', label: shared('start.live'), run: () => nav.go(season.liveMatch!.place) }] : []),
    { keys: 'h', label: t('home'), run: () => nav.go({ kind: 'start' }) },
    { keys: 'Escape', label: shared('shortcuts.up'), run: () => { nav.up(); } },
  ], [open, go, season.liveMatch?.id]);

  const live = !!useLiveElsewhere();
  const phone = usePhone();
  usePickerCorner(phone ? 'top-right' : 'bottom-right', 10, phone ? 58 : live ? 54 : 10);

  if (OWN_FRAME.has(nav.place.kind)) return <main><PlaceScreen place={nav.place} /></main>;
  const items = [...layers].reverse();
  return (
    <div className="v1-root" style={{ color: 'var(--ink)' }}>
      <div ref={focusRef}>
        {items.map((l, i) => <Layer key={l.key} ref={remember(l.key)} place={l.place} fresh={l.fresh} scroll={l.scroll} top={i === 0} onSwipe={onSwipe} />)}
      </div>
      {nav.place.kind !== 'start' && <RunningHead />}
      <LiveLine />
      <ThumbBar />
      <Spis />
      <span className={cn('sr-only')} aria-live="polite">{titleOf(season, nav.place)}</span>
    </div>
  );
}
