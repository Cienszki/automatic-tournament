'use client';

// The whole frame of Klasyka as v10 draws it: the navigation (a side column on a computer; the
// phone's bars), the page's folder tabs, the page under them, and what opens over the page (a match's
// sheet, a player's panel, search). One place at a time ("jedna pod drugą" is gone since WP-80).
//
// The folder tabs (Terminarz's rounds, Tabela's stages, Statystyki's categories and pages) are one
// selector that the frame draws, not the pages: always at the same place, at the top left of the page
// column, so moving between pages and tabs moves it by 0 px. Those pages stand in that column too,
// so the tabs and the page under them read as one sheet.

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useIsLight, useMyTeam, useSeason } from '../../_shared/context';
import { NavScope, useFocusOnMove, useNav, useReducedMotion, useShortcuts, type Nav } from '../../_shared/nav';
import { usePickerCorner } from '../../_shared/picker';
import { parentOf, pathOf, type Place } from '../../_shared/places';
import { BracketScreen, LanScreen } from '../../_shared/screens/BracketScreens';
import { CasterScreen } from '../../_shared/screens/OtherScreens';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { StatsScreen } from '../../_shared/screens/StatsScreens';
import { GroupScreen, SwissScreen, TablesScreen } from '../../_shared/screens/TablesScreens';
import { neighbours } from '../../_shared/season/resolve';
import { MatchSheet } from './MatchSheet';
import { isBoxed, isSheet, MY_TEAM, same, scheduleOf, statsOrder, tableItems, wordOf, type Word } from './model';
import { arrivedInTransition, cascade, useClickMemory, useMotionGo, type MoveInfo } from './motion';
import { MyTeamPage } from './MyTeam';
import { teamShown, useNavigation, type NavigationModel } from './navigation';
import { PhoneTop, TabBar } from './Phone';
import { useStatsCategories } from './Rows';
import { SchedulePage } from './Schedule';
import { SearchDialog } from './Search';
import { useWarmPictures } from './warm';
import { HeroMotionPicker } from '../../_shared/screens/overview/heroMotion';
import { useWarmPages } from '../../_shared/late';
import { byPages, schedSteps, stepAt } from './scheduleCut';
import { PageTabs, usePageTabs, type TabRow } from './Selectors';
import { Start } from './Start';
import { StatsPage } from './Stats';
import { TeamsPage } from './Teams';

/** The side navigation: the column's width and the component that draws it from the navigation model. */
export interface SideVariant {
  /** The column's width (px, before the large-window zoom). */
  width: number;
  Component: React.ComponentType<{ model: NavigationModel }>;
}

/** What a phone's navigation draws from: the model, the page's folder tabs, the page under everything and the place. */
export interface PhoneBarProps { model: NavigationModel; tabs: TabRow[] | null; here: Place; place: Place }

/**
 * A version of the phone's navigation (WP-89, the picker's "Telefon", `&phone=N`). It replaces the
 * frame's own bars under 1024 px: `Top` stands in the sticky head (none: no top bar), `Bottom` after the
 * page. `tabs: 'own'` hides the frame's folder tabs on a phone, because the version draws the selector
 * itself. Its bars set `--v9-head` and `--v9-bottom` (phone.css), so pages and sheets leave them room.
 */
export interface PhoneVariant {
  name: string;
  tabs: 'keep' | 'own';
  /** How far above the bottom edge the picker stands on a phone (px). */
  picker: number;
  Top?: React.ComponentType<PhoneBarProps>;
  Bottom: React.ComponentType<PhoneBarProps>;
}

/** Whether the frame is in its phone layout (under 1024 px); null until the window has been measured. */
function useIsPhone(): boolean | null {
  const [phone, setPhone] = useState<boolean | null>(null);
  useEffect(() => {
    const q = window.matchMedia('(max-width: 1023px)');
    const set = () => setPhone(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, []);
  return phone;
}

/** The places whose pages carry the folder tabs and stand in the page column. */
const TABBED: readonly Word[] = ['schedule', 'tables', 'stats'];

/** The page of a place, drawn without its own title where the frame or its tabs name it. */
export function Content({ here }: { here: Place }) {
  switch (here.kind) {
    case 'start': return <Start />;
    case 'teams': return <TeamsPage />;
    case 'team': return <TeamsPage id={here.id} />;
    case 'player': return <TeamsPage id={here.team} player={here.id} />;
    case 'schedule': return <SchedulePage unit={here.unit} />;
    case 'tables': return <TablesScreen title={false} views={false} />;
    case 'group': return <GroupScreen id={here.id} title={false} views={null} />;
    case 'bracket': return <BracketScreen title={false} views={false} />;
    case 'swiss': return <SwissScreen title={false} views={false} />;
    case 'lan': return <LanScreen title={false} views={false} />;
    case 'stats': return <StatsScreen title={false} />;
    case 'stats-page': return <StatsPage id={here.id} />;
    case 'account': return here.tab === 'team' ? <MyTeamPage /> : <PlaceScreen place={here} />;
    case 'caster': return <CasterScreen />;
    default: return <PlaceScreen place={here} />;
  }
}

export function Frame({ side, phones }: { side: SideVariant; phones?: readonly PhoneVariant[] }) {
  const nav = useNav();
  const season = useSeason();
  const t = useTranslations('v9');
  const reducedMotion = useReducedMotion();
  const layout = useIsPhone();
  const phone = layout === true;
  const mine = useMyTeam();
  const light = useIsLight();
  const reduced = reducedMotion;
  const { place } = nav;
  const fx = nav.choice.fx;
  // The phone's navigation: the frame's own bars, or a version of WP-89 (`&phone=N`).
  const phoneNo = phones?.[nav.choice.phone - 1] ? nav.choice.phone : 0;
  const version = phoneNo ? phones![phoneNo - 1] : null;
  useClickMemory();
  usePickerCorner('bottom-right', 10, phone ? version?.picker ?? 74 : 10);
  // How a page change moves (motion.ts, klasyka.css).
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.v9Fx = fx;
    return () => { delete root.dataset.v9Fx; };
  }, [fx]);

  // A match opens over the page it was opened from; a shared link opens it over its round in Terminarz.
  const under = useRef<Place | null>(null);
  if (!isSheet(place)) under.current = place;
  const bg: Place = isSheet(place) ? under.current ?? scheduleOf(season, season.match(place.kind === 'match' ? place.id : '')) : place;
  // Drużyny stays one page while its team changes, so its stripes can move from one team to the next (TeamStripes.tsx).
  const bgKey = bg.kind === 'player' || bg.kind === 'team' || bg.kind === 'teams' ? pathOf({ kind: 'teams' }) : pathOf(bg);
  const word = wordOf(bg);

  // Motion: every link inside goes through a View Transition.
  const lastMove = useRef<MoveInfo>({ move: 'none', scope: 'none', dir: 'down' });
  const onMove = useCallback((m: MoveInfo) => { lastMove.current = m; }, []);
  const go = useMotionGo(nav, season, place, reduced, onMove);
  const isCurrent = useCallback((to: Place) => same(to, bg) || same(to, place), [bg, place]);
  // Another edition is the only move that waits for the server: a 2 px line along the header says so.
  const [loading, setLoading] = useState(false);
  const slug = season.world.slug;
  useEffect(() => { setLoading(false); }, [slug]);
  const choose = useCallback<Nav['choose']>((change, to) => { if (change.t && change.t !== slug) setLoading(true); nav.choose(change, to); }, [nav, slug]);
  const over = useMemo<Partial<Nav>>(() => ({ go, isCurrent, choose }), [go, isCurrent, choose]);
  // How the new page arrived: inside a View Transition (CSS on its snapshots), or by its own entrance
  // (no View Transitions, the browser's back and forward). "Kurtyna" and "Kaskada" also move the live page.
  const entrance = useRef<{ key: string; cls: string; info: MoveInfo | null }>({ key: '', cls: '', info: null });
  if (entrance.current.key !== bgKey) {
    const info = lastMove.current;
    lastMove.current = { move: 'none', scope: 'none', dir: 'down' };
    const m = info.scope === 'page' ? (info.dir === 'up' ? 'up' : 'deeper') : info.move;
    const by = nav.direction === 'back' ? 'left' : nav.direction === 'forward' ? 'right' : m;
    const inside = arrivedInTransition();
    entrance.current = {
      key: bgKey, info: inside && !reduced && info.scope !== 'none' ? info : null,
      cls: inside || nav.direction === 'first' ? '' : `v9-in v9-in-${by === 'sheet' || by === 'swap' || by === 'panel' || by === 'none' ? 'deeper' : by}`,
    };
  }
  const arrived = entrance.current.info;

  // Search.
  const [searching, setSearching] = useState(false);
  const openSearch = useCallback(() => setSearching(true), []);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching((s) => !s); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const model = useNavigation(bg, { openSearch });

  // The match's sheet: Escape, the ×, the scrim or a drag closes it, back to exactly where you were.
  const [closing, setClosing] = useState(false);
  useEffect(() => { setClosing(false); }, [place]);
  const closeSheet = useCallback(() => {
    const p = nav.previous;
    if (p && same(p, bg) && nav.direction !== 'back' && nav.direction !== 'forward') nav.back();
    else nav.go(bg);
  }, [nav, bg]);

  // ← and →: the neighbours of what is open (matches of a round, players, teams, rounds, stats pages, groups).
  const cats = useStatsCategories();
  const step = (dir: -1 | 1) => {
    const tab = nav.query('tab');
    const keep = tab ? { query: { tab } } : undefined;
    const pick = (list: Place[], here: Place, options?: Parameters<Nav['go']>[1]) => {
      const i = list.findIndex((p) => same(p, here));
      const to = i >= 0 ? list[i + dir] : null;
      if (to) go(to, options);
    };
    const shown = place.kind === 'teams' ? teamShown(season, place, mine) : null;
    const from = shown ? shown.place : place;
    if (from.kind === 'match' || from.kind === 'player' || from.kind === 'team' || (from.kind === 'rules' && from.section)) {
      const n = neighbours(season, from);
      const to = dir < 0 ? n.prev : n.next;
      if (to) go(to, from.kind === 'match' ? { replace: true } : keep);
      return;
    }
    if (word === 'schedule' && byPages(season)) {
      const steps = schedSteps(season);
      const to = steps[stepAt(season, steps, bg.kind === 'schedule' ? bg.unit : undefined) + dir];
      if (to) go(to.place, { replace: true });
      return;
    }
    if (word === 'schedule') {
      const units = season.units;
      const i = bg.kind === 'schedule' && bg.unit ? units.indexOf(season.unit(bg.unit)!) : season.unitIndex;
      const to = units[i + dir];
      if (to) go(to.place);
      return;
    }
    if (word === 'stats') pick(statsOrder(cats), bg);
    if (word === 'tables') pick(tableItems(season).map((x) => x.place), bg);
  };
  const escape = () => {
    if (place.kind === 'match') { if (reduced) closeSheet(); else setClosing(true); return; }
    if (place.kind === 'player') { const tab = nav.query('tab'); go({ kind: 'team', id: place.team }, tab ? { query: { tab } } : undefined); return; }
    if (wordOf(place) === 'myteam' && !same(place, MY_TEAM)) { go(MY_TEAM); return; }
    const up = parentOf(place);
    if (up) go(up);
  };
  useShortcuts([
    ...(model.home.logo ? [{ keys: '0', label: t('words.start'), run: () => go(model.home.place) }] : []),
    ...model.places.map((w) => ({ keys: w.key, label: w.label, run: () => go(w.place) })),
    { keys: '/', label: t('keys.search'), run: openSearch },
    { keys: 'ArrowLeft', label: t('keys.prev'), run: () => step(-1) },
    { keys: 'ArrowRight', label: t('keys.next'), run: () => step(1) },
    { keys: 'Escape', label: t('keys.close'), run: escape },
  ]);

  // Back restores the scroll of the page you come back to; a new page starts at its top.
  const memory = useRef(new Map<string, number>());
  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    let frame = 0;
    const on = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => memory.current.set(window.location.pathname + window.location.search, window.scrollY)); };
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(frame); };
  }, []);
  const lastKey = useRef(bgKey);
  useLayoutEffect(() => {
    if (lastKey.current === bgKey) return;
    lastKey.current = bgKey;
    if (nav.direction === 'back' || nav.direction === 'forward') {
      const y = memory.current.get(window.location.pathname + window.location.search) ?? 0;
      window.scrollTo(0, y);
      const frame = requestAnimationFrame(() => window.scrollTo(0, y));
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo(0, 0);
  }, [bgKey, nav.direction]);

  // The header shrinks a little once the page has moved.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  // The server cannot know the window, so its page has the wrong sizes: the scene appears once this
  // window is measured and the fonts are there (at most 1.2 s), whole and in its final place.
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    let frame = 0;
    const show = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => requestAnimationFrame(() => setBooting(false))); };
    void document.fonts?.ready.then(show);
    const late = window.setTimeout(show, 1200);
    return () => { cancelAnimationFrame(frame); window.clearTimeout(late); };
  }, []);
  useWarmPictures(season, mine, !booting);
  useWarmPages(!booting);
  // The page's colour for the scroll bar, which belongs to the document, outside the theme.
  useEffect(() => {
    const el = document.querySelector('.v9');
    if (el) document.documentElement.style.setProperty('--v9-page', getComputedStyle(el).getPropertyValue('--surface'));
  }, [season.world.slug]);

  const main = useFocusOnMove<HTMLElement>();
  const boxed = isBoxed(bg, season);
  const Side = side.Component;
  const tabs = usePageTabs(bg);
  const column = !!word && TABBED.includes(word) && bg.kind !== 'prep';
  // A phone version that draws the selector itself, or Pick'em and Fantasy as places of their own
  // (NAVIGATION.md 2), leave the folder tabs out on a phone.
  const tabsOff = !!version && !!tabs && (version.tabs === 'own' || bg.kind === 'pickem' || bg.kind === 'fantasy');
  const bars: PhoneBarProps = { model, tabs, here: bg, place };
  // A phone version's bars and gestures live only in the phone layout: drawn for the first paint
  // (hidden by CSS on a computer), then unmounted once the window measures as a computer, so a touch
  // screen of 1024 px or more keeps the computer's frame alone.
  const versionBars = version && layout !== false ? version : null;

  // "Kaskada": the new page's parts rise one after another (motion.ts).
  useLayoutEffect(() => {
    if (fx === 'kaskada' && arrived?.scope === 'page') cascade(main.current);
  }, [bgKey, fx, arrived, main]);

  return (
    <NavScope over={over}>
      <HeroMotionPicker />
      <div className={cn('v9 relative', scrolled && 'v9-scrolled')} data-booting={booting ? '' : undefined} data-layout="side" data-light={light ? '' : undefined}
        data-band={tabs ? tabs.length : undefined} data-phone={phoneNo || undefined} data-phone-tabs={tabsOff ? 'off' : undefined}
        style={{ ['--v9-side' as string]: `${side.width}px` }}>
        <aside className="v9-side max-lg:hidden"><Side model={model} /></aside>
        <div className="v9-head sticky z-30">
          {version ? versionBars?.Top && <div className="lg:hidden"><versionBars.Top {...bars} /></div> : <header className="v9-bar lg:hidden"><PhoneTop model={model} /></header>}
          {loading && <span aria-hidden className="v9-loading absolute left-0 right-0 bottom-0 h-[2px] overflow-hidden"><span /></span>}
        </div>

        {/* The scene: what a page change animates (its own View Transition group, motion.ts). The tabs
            are a group of their own inside it, so they never move with the page. */}
        <div className="v9-scene relative">
          {tabs && <div className={cn('v9-tabsband v9-col', tabsOff && 'max-lg:hidden')}><div className="v9-tabsband-in"><PageTabs rows={tabs} /></div></div>}
          <main ref={main} key={bgKey} className={cn('v9-main relative z-[1] [&_.nav-in]:animate-none', entrance.current.cls, boxed ? 'v9-boxed' : 'v9-flow', column && 'v9-col')}>
            <Content here={bg} />
          </main>
          {fx === 'kurtyna' && arrived && <span key={`wipe ${bgKey}`} aria-hidden className="v9-wipe" data-scope={arrived.scope} data-dir={arrived.dir}><span /></span>}
        </div>

        {place.kind === 'match' && <MatchSheet id={place.id} closing={closing} setClosing={setClosing} onClose={closeSheet} />}
        <div className="lg:hidden">{version ? versionBars && <versionBars.Bottom {...bars} /> : <TabBar model={model} />}</div>
        <SearchDialog open={searching} onClose={() => setSearching(false)} />
      </div>
    </NavScope>
  );
}
