'use client';

// v2 Tytuł: the title is the menu. On Start the titles of all screens stand as large words, each with
// its living fact, beside the hero. Choosing one moves that very word to the top as the page's title
// and folds the others into it; clicking the title unfolds them again. Deeper places add words to the
// title, each of which unfolds its own neighbours; arrows step to siblings. Typing anywhere turns the
// title into a search.

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePersona, useSeason } from '../../_shared/context';
import { DesignMessages } from '../../_shared/DesignMessages';
import { useEscapeUp, useFocusOnMove, useNav, useReducedMotion, useShortcuts } from '../../_shared/nav';
import { usePickerCorner } from '../../_shared/picker';
import { pathOf, samePlace, type Place } from '../../_shared/places';
import { neighbours } from '../../_shared/season/resolve';
import { Bar } from './bar';
import { Flip } from './flip';
import { Menu } from './menu';
import { useMedia } from './parts';
import { pl } from './pl';
import { SearchLayer } from './search';
import { Stage, type Arrow } from './stage';
import { crumbsOf, kidsAt, rootOf, useWords } from './words';
import './tytul.css';

export default function Tytul() {
  return <DesignMessages ns="v2" messages={pl}><Page /></DesignMessages>;
}

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

function useBarHeight(phone: boolean): number {
  const [h, setH] = useState(84);
  useLayoutEffect(() => {
    const set = () => setH(phone ? 56 : Math.round(Math.max(64, Math.min(136, window.innerHeight * 0.105, window.innerWidth * 0.07))));
    set();
    window.addEventListener('resize', set);
    return () => window.removeEventListener('resize', set);
  }, [phone]);
  return h;
}

function Page() {
  const tt = useTranslations('v2');
  const nav = useNav();
  const season = useSeason();
  const persona = usePersona();
  const { place } = nav;
  const phone = useMedia('(max-width: 899px)');
  const hover = useMedia('(hover: hover) and (pointer: fine)');
  const reduced = useReducedMotion();
  const bar = useBarHeight(phone);
  const { words, small } = useWords();
  const home = place.kind === 'start';
  const ref = useFocusOnMove<HTMLDivElement>();
  usePickerCorner(phone ? 'top-right' : 'bottom-right', 10, 10);

  const [menu, setMenu] = useState<number | null>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [lit, setLit] = useState<string | null>(null);
  const [phoneKids, setPhoneKids] = useState<string | null>(null);
  const [preview, setPreview] = useState<Place | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const arrow = useRef<Arrow>(null);
  const open = home || menu !== null;

  const root = rootOf(season, place, words, small);
  const crumbs = useMemo(() => crumbsOf(season, place, root), [season, place, root]);
  const lead = words.find((w) => w.lead) ?? null;
  const { prev, next } = neighbours(season, place);

  const close = useCallback(() => { setMenu(null); setQuery(null); setLit(null); setPhoneKids(null); setPreview(null); }, []);
  // The browser's own buttons fold everything too.
  const moves = nav.moves;
  useLayoutEffect(() => { close(); }, [moves, close]);
  useEffect(() => { arrow.current = null; }, [moves]);

  // The word under the pointer shows its screen, faint, behind the list after a short look.
  const litWord = lit ? words.find((w) => w.key === lit) ?? small.find((w) => w.key === lit) ?? null : null;
  useEffect(() => {
    if (!hover || !open || !litWord || litWord.kids?.length) { setPreview(null); return; }
    const timer = window.setTimeout(() => React.startTransition(() => setPreview(litWord.place)), 160);
    return () => window.clearTimeout(timer);
  }, [hover, open, litWord]);

  // Typing anywhere: the title becomes the search; the key lands in the field because it gets the focus first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (e.key.length !== 1 || e.key === '?' || e.key === ' ') return;
      if (place.kind === 'card-game' || place.kind === 'caster') return;
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [place.kind]);

  // Escape folds what is open; otherwise it goes up (useEscapeUp).
  useEffect(() => {
    if (menu === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); setMenu(null); setPhoneKids(null); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);
  useEscapeUp(menu === null && query === null);
  useShortcuts([
    { keys: 'ArrowLeft', label: tt('keys.prev'), run: () => { if (prev) { arrow.current = 'prev'; nav.go(prev); } } },
    { keys: 'ArrowRight', label: tt('keys.next'), run: () => { if (next) { arrow.current = 'next'; nav.go(next); } } },
  ], [prev && pathOf(prev), next && pathOf(next), home]);

  const unfold = (level: number) => {
    if (menu !== null) { setMenu(null); setPhoneKids(null); return; }
    setMenu(level);
    if (phone && level >= 1 && root?.kids?.length) setPhoneKids(root.key);
    window.requestAnimationFrame(() => {
      const target = (level >= 2 ? document.querySelector<HTMLElement>('.tt-menu .tt-kid a[aria-current]') ?? document.querySelector<HTMLElement>('.tt-menu .tt-kid a') : null) ?? document.querySelector<HTMLElement>('.tt-menu [data-here]') ?? document.querySelector<HTMLElement>('.tt-menu .tt-row');
      target?.focus({ preventScroll: true });
    });
  };

  // Which children stand beside the list.
  const sideKey = phone ? phoneKids : lit ?? (home ? null : root?.key ?? null);
  const sideWord = sideKey ? words.find((w) => w.key === sideKey) ?? null : null;
  const deep = menu !== null && menu >= 2 && (!lit || lit === root?.key);
  const kids = deep ? kidsAt(season, root, crumbs, menu) : sideWord?.kids?.length ? sideWord.kids : null;
  const kidsCrests = !deep && !!sideWord?.crests;

  const token = `${pathOf(place)}|${open}|${query !== null}|${menu}`;
  const titleHidden = open || query !== null;
  const enter = nav.direction === 'deeper' || arrow.current === 'next' ? 'right' : nav.direction === 'up' || arrow.current === 'prev' ? 'left' : null;
  const special = place.kind === 'card-game' || place.kind === 'caster';
  // The live match (or registration) beside the title on a phone, unless the screen shows it itself.
  const strip = !!lead && (!!lead.live || (season.registrationOpen && !persona.team)) && !samePlace(lead.place, place) && place.kind !== 'schedule' && place.kind !== 'match' && !(lead.key === 'lead' && place.kind === 'account' && place.tab === 'register');

  return (
    <div ref={ref} className="tt relative h-dvh overflow-hidden" style={{ color: 'var(--ink)' }}>
      <Flip token={token} reduced={reduced}>
        {!home && !special && (
          <Bar root={root} crumbs={crumbs} hidden={titleHidden} phone={phone} height={bar} open={menu !== null} enter={enter} prev={prev} next={next} lead={lead}
            unfold={unfold} search={() => input.current?.focus()} arrow={arrow} choose={close} strip={strip} />
        )}
        <main className="tt-stage absolute inset-x-0" style={{ top: phone || special ? 0 : bar, bottom: phone && !special ? bar + (strip ? 36 : 0) : 0 }}>
          <Stage place={place} preview={preview} dim={menu !== null || query !== null} arrow={arrow} previewStrength={0.5} compact={phone} />
        </main>
        {!special && (
          <Menu words={words} small={small} open={open} home={home} phone={phone} here={root?.key ?? null} lit={lit} light={hover ? setLit : () => {}}
            kids={kids} previewing={!!preview} kidsCrests={kidsCrests} phoneKids={phoneKids} setPhoneKids={setPhoneKids} choose={close} barHeight={bar} search={() => input.current?.focus()} />
        )}
        {!special && <SearchLayer query={query} setQuery={setQuery} input={input} words={words} phone={phone} height={bar} choose={close} />}
      </Flip>
    </div>
  );
}
