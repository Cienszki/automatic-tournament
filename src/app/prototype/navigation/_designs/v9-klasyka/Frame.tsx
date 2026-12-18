'use client';

// The whole frame of v9 Klasyka (and of v10, its side-navigation twin): the navigation (a header
// with its second row, a side column, or the phone's bars), the page under it, and what opens over
// the page (a match's sheet, a player's panel, search, hover cards). With "jedna pod drugą" in the
// picker the places stand one under another (Flow.tsx).

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../../_shared/context';
import { NavScope, useFocusOnMove, useNav, useReducedMotion, useShortcuts, type Nav } from '../../_shared/nav';
import { usePickerCorner, usePickerOptions, type PickerOption } from '../../_shared/picker';
import { parentOf, pathOf, type Place } from '../../_shared/places';
import { BracketScreen, LanScreen } from '../../_shared/screens/BracketScreens';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { StatsAdvancedScreen, StatsScreen } from '../../_shared/screens/StatsScreens';
import { GroupScreen, SwissScreen, TablesScreen } from '../../_shared/screens/TablesScreens';
import { neighbours } from '../../_shared/season/resolve';
import { Flow } from './Flow';
import { Account, HomeLogo, LiveElement, SearchButton, Words } from './Header';
import { HoverCards } from './HoverCard';
import { useSharedKept } from './kept';
import { MatchSheet } from './MatchSheet';
import { isBoxed, isSheet, MY_TEAM, same, scheduleOf, statsOrder, tableItems, wordOf, type Word } from './model';
import { arrivedInTransition, useClickMemory, useMotionGo, type Move } from './motion';
import { MyTeamPage } from './MyTeam';
import { FoldProvider, teamShown, useNavigation, type NavigationModel } from './navigation';
import { LivePill, PhoneTop, TabBar } from './Phone';
import { useSecondRow, useStatsCategories } from './Rows';
import { SchedulePage } from './Schedule';
import { SearchDialog } from './Search';
import { StageFolder } from './Selectors';
import { Start } from './Start';
import { StatsPage } from './Stats';
import { TeamsPage } from './Teams';

/** A side navigation (v10): its widths and the component that draws it from the navigation model. */
export interface SideVariant {
  /** Its name in the picker. */
  name: string;
  /** The column's width, open and folded to icons (px, before the large-window zoom). */
  width: number;
  folded: number;
  Component: React.ComponentType<{ model: NavigationModel }>;
  /**
   * The page carries its own selectors (WP-74): Drużyny its teams, Tabela its stages, Statystyki its
   * row of categories; the column then lists none of them.
   */
  selectors?: boolean;
}

export type Layout = 'top' | 'side';

function useIsPhone(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(max-width: 1023px)');
    const set = () => setPhone(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, []);
  return phone;
}

/**
 * The page of a place, drawn without its own title where the frame names it. `selectors`: a side
 * layout whose page carries its own team and stage selectors (SideVariant.selectors).
 */
export function Content({ here, layout, selectors = false }: { here: Place; layout: Layout; selectors?: boolean }) {
  const own = layout === 'top' || selectors;
  // v10's own team selectors and Terminarz layouts (WP-76, &teams=N, &sched=N).
  const variants = layout === 'side' && selectors;
  // Tabela's stages on a computer, as folder tabs over the table (WP-76); a phone has them in its second row.
  const stages = (screen: React.ReactNode) => (selectors ? <StageFolder here={here}>{screen}</StageFolder> : screen);
  switch (here.kind) {
    case 'start': return <Start />;
    case 'teams': return <TeamsPage strip={own} variants={variants} />;
    case 'team': return <TeamsPage id={here.id} strip={own} variants={variants} />;
    case 'player': return <TeamsPage id={here.team} player={here.id} strip={own} variants={variants} />;
    case 'schedule': return <SchedulePage unit={here.unit} variants={layout === 'side'} />;
    case 'tables': return stages(<TablesScreen title={false} views={false} />);
    case 'group': return stages(<GroupScreen id={here.id} title={false} views={selectors ? null : undefined} />);
    case 'bracket': return stages(<BracketScreen title={false} views={false} />);
    case 'swiss': return stages(<SwissScreen title={false} views={false} />);
    case 'lan': return stages(<LanScreen title={false} views={false} />);
    case 'stats': return <StatsScreen title={false} />;
    case 'stats-advanced': return <StatsAdvancedScreen title={false} />;
    case 'stats-page': return <StatsPage id={here.id} arrows={layout === 'side' && !selectors ? 'always' : 'phone'} />;
    case 'account': return here.tab === 'team' ? <MyTeamPage /> : <PlaceScreen place={here} />;
    default: return <PlaceScreen place={here} />;
  }
}

/** The folded state of a side column: by the window's width, unless the visitor folded or unfolded it. */
function useFold(): { folded: boolean; toggle: () => void } {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(max-width: 1439px)');
    const set = () => setNarrow(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, []);
  const [chosen, setChosen] = useSharedKept<boolean | null>('v10-folded', null);
  const folded = chosen ?? narrow;
  return useMemo(() => ({ folded, toggle: () => setChosen(folded === narrow ? !folded : null) }), [folded, narrow, setChosen]);
}

export function Frame({ layout = 'top', side }: { layout?: Layout; side?: SideVariant }) {
  const fold = useFold();
  return <FoldProvider value={fold}><FrameBody layout={layout} side={side} folded={fold.folded} /></FoldProvider>;
}

function FrameBody({ layout, side, folded }: { layout: Layout; side?: SideVariant; folded: boolean }) {
  const nav = useNav();
  const season = useSeason();
  const t = useTranslations('v9');
  const reducedMotion = useReducedMotion();
  const phone = useIsPhone();
  const mine = useMyTeam();
  const flow = nav.choice.flow;
  // One place at a time moves inside View Transitions; one under another they would freeze the scroll.
  const reduced = reducedMotion || flow;
  const { place } = nav;
  useClickMemory();
  usePickerCorner('bottom-right', 10, phone ? 74 : 10);
  const options = useMemo<PickerOption[]>(() => [{
    label: t('picker.pages'), value: flow ? '1' : '0',
    values: [{ value: '0', text: t('picker.apart') }, { value: '1', text: t('picker.flow') }],
    pick: (v) => nav.choose({ flow: v === '1' }),
  }], [flow, nav, t]);
  usePickerOptions(options);

  // A match opens over the page it was opened from; a shared link opens it over its round in Terminarz.
  const under = useRef<Place | null>(null);
  if (!isSheet(place)) under.current = place;
  const bg: Place = isSheet(place) ? under.current ?? scheduleOf(season, season.match(place.kind === 'match' ? place.id : '')) : place;
  const bgKey = bg.kind === 'player' ? pathOf({ kind: 'team', id: bg.team }) : bg.kind === 'teams' ? pathOf(teamShown(season, bg, mine)?.place ?? bg) : pathOf(bg);
  const word = wordOf(bg);

  // Motion: every link inside goes through a View Transition.
  const lastMove = useRef<Move>('none');
  const onMove = useCallback((m: Move) => { lastMove.current = m; }, []);
  const go = useMotionGo(nav, season, place, reduced, onMove);
  const isCurrent = useCallback((to: Place) => same(to, bg) || same(to, place), [bg, place]);
  // Another edition is the only move that waits for the server: a 2 px line along the header says so.
  const [loading, setLoading] = useState(false);
  const slug = season.world.slug;
  useEffect(() => { setLoading(false); }, [slug]);
  const choose = useCallback<Nav['choose']>((change, to) => { if (change.t && change.t !== slug) setLoading(true); nav.choose(change, to); }, [nav, slug]);
  const over = useMemo<Partial<Nav>>(() => ({ go, isCurrent, choose }), [go, isCurrent, choose]);
  const entrance = useRef<{ key: string; cls: string }>({ key: '', cls: '' });
  if (entrance.current.key !== bgKey) {
    const m = lastMove.current;
    const by = nav.direction === 'back' ? 'left' : nav.direction === 'forward' ? 'right' : m;
    entrance.current = { key: bgKey, cls: arrivedInTransition() || nav.direction === 'first' || flow ? '' : `v9-in v9-in-${by === 'sheet' || by === 'swap' || by === 'panel' || by === 'none' ? 'deeper' : by}` };
  }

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

  // One under another, each place keeps where the visitor left it; a word opens that.
  const kept = useRef(new Map<Word, Place>());
  if (flow && word) kept.current.set(word, bg);
  const placeOf = useCallback((w: Word) => (flow ? kept.current.get(w) ?? null : null), [flow]);
  const model = useNavigation(bg, { openSearch, placeOf });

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
    if (word === 'schedule') {
      const units = season.units;
      const i = bg.kind === 'schedule' && bg.unit ? units.findIndex((u) => u.key === bg.unit) : season.unitIndex;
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
    if (flow) return;
    if (nav.direction === 'back' || nav.direction === 'forward') {
      const y = memory.current.get(window.location.pathname + window.location.search) ?? 0;
      window.scrollTo(0, y);
      const frame = requestAnimationFrame(() => window.scrollTo(0, y));
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo(0, 0);
  }, [bgKey, nav.direction, flow]);

  // The header shrinks a little once the page has moved.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const selectors = layout === 'side' && !!side?.selectors;
  const row = useSecondRow(bg, layout, selectors);
  const main = useFocusOnMove<HTMLElement>();
  const boxed = isBoxed(bg, season);
  const Side = side?.Component;

  return (
    <NavScope over={over}>
      <div className={cn('v9 relative', scrolled && 'v9-scrolled', flow && 'v9-flowing')} data-layout={layout} data-folded={folded ? '' : undefined} data-row={row && !(flow && word) ? '' : undefined}
        style={side ? { ['--v9-side-open' as string]: `${side.width}px`, ['--v9-side-folded' as string]: `${side.folded}px` } : undefined}>
        {Side && <aside className="v9-side max-lg:hidden"><Side model={model} /></aside>}
        <div className="v9-head sticky z-30">
          {layout === 'top' && (
            <header className="v9-bar max-lg:hidden">
              <div className="v9-gutter h-full flex items-center gap-4">
                {model.home.logo && <HomeLogo className="shrink-0" />}
                <Words model={model} className={model.home.logo ? 'xl:ml-4' : '-ml-3'} />
                <div className="ml-auto flex items-center gap-2.5 shrink-0">
                  <LiveElement live={model.live} />
                  <SearchButton onOpen={openSearch} />
                  <Account />
                </div>
              </div>
            </header>
          )}
          <header className="v9-bar lg:hidden"><PhoneTop model={model} /></header>
          {loading && <span aria-hidden className="v9-loading absolute left-0 right-0 bottom-0 h-[2px] overflow-hidden"><span /></span>}
          {row && !(flow && word) && <div className="v9-second"><div key={word} className="v9-gutter-row h-full">{row}</div></div>}
        </div>

        {flow && word
          ? <main ref={main} className="v9-main relative z-[1]"><Flow model={model} here={bg} layout={layout} /></main>
          : (
            <main ref={main} key={bgKey} className={cn('v9-main relative z-[1] [&_.nav-in]:animate-none', entrance.current.cls, boxed ? 'v9-boxed' : 'v9-flow')}>
              <Content here={bg} layout={layout} selectors={selectors} />
            </main>
          )}

        {place.kind === 'match' && <MatchSheet id={place.id} closing={closing} setClosing={setClosing} onClose={closeSheet} />}
        <div className="lg:hidden"><TabBar model={model} /><LivePill live={model.live} hidden={place.kind === 'match'} /></div>
        <HoverCards />
        <SearchDialog open={searching} onClose={() => setSearching(false)} />
      </div>
    </NavScope>
  );
}
