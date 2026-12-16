'use client';

// The whole frame of v9 Klasyka: header and second row (or the phone's bars), the page under them,
// the footer, and what opens over the page (a match's sheet, a player's panel, search, hover cards).

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { NavScope, useFocusOnMove, useNav, useReducedMotion, useShortcuts, type Nav } from '../../_shared/nav';
import { usePickerCorner } from '../../_shared/picker';
import { parentOf, pathOf, type Place } from '../../_shared/places';
import { BracketScreen, LanScreen } from '../../_shared/screens/BracketScreens';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { ScheduleScreen } from '../../_shared/screens/ScheduleScreen';
import { StatsAdvancedScreen, StatsScreen } from '../../_shared/screens/StatsScreens';
import { GroupScreen, SwissScreen, TablesScreen } from '../../_shared/screens/TablesScreens';
import { neighbours } from '../../_shared/season/resolve';
import { Footer } from './Footer';
import { Account, LiveElement, Mark, SearchButton, Words } from './Header';
import { HoverCards } from './HoverCard';
import { MatchSheet } from './MatchSheet';
import { isBoxed, isSheet, same, scheduleOf, statsOrder, tableItems, WORDS, wordOf, wordPlace } from './model';
import { arrivedInTransition, useClickMemory, useMotionGo, type Move } from './motion';
import { LivePill, PhoneTop, TabBar } from './Phone';
import { useSecondRow, useStatsCategories } from './Rows';
import { SearchDialog } from './Search';
import { Start } from './Start';
import { StatsPage } from './Stats';
import { TeamPage, TeamsIndex } from './Teams';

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

/** The page under everything: the five sections drawn without their own titles (the frame names them). */
function Content({ here }: { here: Place }) {
  switch (here.kind) {
    case 'start': return <Start />;
    case 'teams': return <TeamsIndex />;
    case 'team': return <TeamPage id={here.id} />;
    case 'player': return <TeamPage id={here.team} player={here.id} />;
    case 'schedule': return <ScheduleScreen unit={here.unit} title={false} live={false} strip={false} column={560} />;
    case 'tables': return <TablesScreen title={false} views={false} />;
    case 'group': return <GroupScreen id={here.id} title={false} />;
    case 'bracket': return <BracketScreen title={false} views={false} />;
    case 'swiss': return <SwissScreen title={false} views={false} />;
    case 'lan': return <LanScreen title={false} views={false} />;
    case 'stats': return <StatsScreen title={false} />;
    case 'stats-advanced': return <StatsAdvancedScreen title={false} />;
    case 'stats-page': return <StatsPage id={here.id} />;
    default: return <PlaceScreen place={here} />;
  }
}

const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

export function Frame() {
  const nav = useNav();
  const season = useSeason();
  const t = useTranslations('v9');
  const reduced = useReducedMotion();
  const phone = useIsPhone();
  const { place } = nav;
  useClickMemory();
  usePickerCorner('bottom-right', 10, phone ? 74 : 10);

  // A match opens over the page it was opened from; a shared link opens it over its day in Terminarz.
  const under = useRef<Place | null>(null);
  if (!isSheet(place)) under.current = place;
  const bg: Place = isSheet(place) ? under.current ?? scheduleOf(season, season.match(place.kind === 'match' ? place.id : '')) : place;
  const bgKey = bg.kind === 'player' ? pathOf({ kind: 'team', id: bg.team }) : pathOf(bg);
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
    entrance.current = { key: bgKey, cls: arrivedInTransition() || nav.direction === 'first' ? '' : `v9-in v9-in-${by === 'sheet' || by === 'swap' || by === 'panel' || by === 'none' ? 'deeper' : by}` };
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

  // The match's sheet: Escape, the ×, the scrim or a drag closes it, back to exactly where you were.
  const [closing, setClosing] = useState(false);
  useEffect(() => { setClosing(false); }, [place]);
  const closeSheet = useCallback(() => {
    const p = nav.previous;
    if (p && same(p, bg) && nav.direction !== 'back' && nav.direction !== 'forward') nav.back();
    else nav.go(bg);
  }, [nav, bg]);

  // ← and →: the neighbours of what is open (matches of a day, players, teams, days, stats pages, groups).
  const cats = useStatsCategories();
  const step = (dir: -1 | 1) => {
    const tab = nav.query('tab');
    const keep = tab ? { query: { tab } } : undefined;
    const pick = (list: Place[], here: Place, options?: Parameters<Nav['go']>[1]) => {
      const i = list.findIndex((p) => same(p, here));
      const to = i >= 0 ? list[i + dir] : null;
      if (to) go(to, options);
    };
    if (place.kind === 'match' || place.kind === 'player' || place.kind === 'team' || (place.kind === 'rules' && place.section)) {
      const n = neighbours(season, place);
      const to = dir < 0 ? n.prev : n.next;
      if (to) go(to, place.kind === 'match' ? { replace: true } : keep);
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
    const up = parentOf(place);
    if (up) go(up);
  };
  useShortcuts([
    ...WORDS.map((w, i) => ({ keys: String(i + 1), label: t(`keys.s${i + 1}`), run: () => go(wordPlace(season, w)) })),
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

  const row = useSecondRow(bg);
  const main = useFocusOnMove<HTMLElement>();
  const boxed = isBoxed(bg, season);

  return (
    <NavScope over={over}>
      <div className={cn('v9 relative', scrolled && 'v9-scrolled')} data-row={row ? (word === 'teams' ? 'tall' : '') : undefined}>
        <div className="v9-head sticky z-30">
          <header className="v9-bar max-lg:hidden">
            <div className="v9-gutter h-full flex items-center gap-4">
              <Mark className="shrink-0" />
              <Words here={bg} className="xl:ml-4" />
              <div className="ml-auto flex items-center gap-2.5 shrink-0">
                <LiveElement />
                <SearchButton onOpen={openSearch} />
                <Account />
              </div>
            </div>
          </header>
          <header className="v9-bar lg:hidden"><PhoneTop onSearch={openSearch} /></header>
          {loading && <span aria-hidden className="v9-loading absolute left-0 right-0 bottom-0 h-[2px] overflow-hidden"><span /></span>}
          {row && <div className="v9-second"><div key={word} className="v9-gutter-row h-full">{row}</div></div>}
        </div>

        <main ref={main} key={bgKey} className={cn('v9-main relative z-[1] [&_.nav-in]:animate-none', entrance.current.cls, boxed ? 'v9-boxed' : 'v9-flow')}>
          <Content here={bg} />
        </main>
        <Footer community={bg.kind !== 'start'} />

        {place.kind === 'match' && <MatchSheet id={place.id} closing={closing} setClosing={setClosing} onClose={closeSheet} />}
        <div className="lg:hidden"><TabBar here={bg} /><LivePill hidden={place.kind === 'match' || (bg.kind === 'start' && !phone)} /></div>
        <HoverCards />
        <SearchDialog open={searching} onClose={() => setSearching(false)} />
      </div>
    </NavScope>
  );
}
