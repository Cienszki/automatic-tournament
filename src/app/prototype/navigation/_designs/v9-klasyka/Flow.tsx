'use client';

// "Jedna pod drugą": every place of the frame one under another, scrolled through without snapping.
// The address and the marked word follow the place in view; a word scrolls smoothly to its place;
// an address opens at its place. Each place is drawn when it comes near and stays drawn. Inside a
// place everything moves as before (a round, a team, a stats page), and a match or a player opens
// over the flow.

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { useNav } from '../../_shared/nav';
import { pathOf, type Place } from '../../_shared/places';
import { Content, type Layout } from './Frame';
import { isBoxed, wordOf, type Word } from './model';
import type { NavigationModel } from './navigation';
import { useSecondRow } from './Rows';

/** The part of the window under the header where a place counts as the one in view. */
const LINE = 0.35;

function Section({ word, place, near, layout, register }: { word: Word; place: Place; near: boolean; layout: Layout; register: (word: Word, el: HTMLElement | null) => void }) {
  const season = useSeason();
  const row = useSecondRow(place, layout);
  const boxed = isBoxed(place, season);
  return (
    <section ref={(el) => register(word, el)} data-flow={word} className={cn('v9-flow-place relative', row && 'v9-flow-row')} aria-label={word}>
      {near ? (
        <>
          {row && <div className="v9-second v9-flow-second"><div className="v9-gutter-row h-full">{row}</div></div>}
          <div className={boxed ? 'v9-boxed' : 'v9-flow'}><Content here={place} layout={layout} /></div>
        </>
      ) : <div className="v9-flow-wait" />}
    </section>
  );
}

export function Flow({ model, here, layout }: { model: NavigationModel; here: Place; layout: Layout }) {
  const nav = useNav();
  const words: Word[] = [...(model.home.logo ? ['start' as const] : []), ...model.places.map((p) => p.id)];
  const placeOf = (w: Word): Place => (w === 'start' ? model.home.place : model.places.find((p) => p.id === w)!.place);
  const current = wordOf(here);
  const els = useRef(new Map<Word, HTMLElement>());
  // The places above the one an address opens are drawn at once, so it starts exactly at its place.
  const [near, setNear] = useState<ReadonlySet<Word>>(() => new Set(current ? words.slice(0, words.indexOf(current) + 1) : ['start']));

  // Drawn once near the window, and kept.
  const observer = useRef<IntersectionObserver | null>(null);
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      const add = entries.filter((e) => e.isIntersecting).map((e) => (e.target as HTMLElement).dataset.flow as Word);
      if (add.length) setNear((s) => (add.every((w) => s.has(w)) ? s : new Set([...s, ...add])));
    }, { rootMargin: '120% 0px 120% 0px' });
    observer.current = io;
    els.current.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  const register = (word: Word, el: HTMLElement | null) => {
    const old = els.current.get(word);
    if (old === el) return;
    if (old) observer.current?.unobserve(old);
    if (el) { els.current.set(word, el); observer.current?.observe(el); } else els.current.delete(word);
  };

  // The place in view moves the address (without a history entry) and the marked word.
  const fromScroll = useRef(false);
  const latest = useRef({ current, words, placeOf, nav });
  latest.current = { current, words, placeOf, nav };
  useEffect(() => {
    let frame = 0;
    const on = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const { current: now, words: list, placeOf: of, nav: n } = latest.current;
        if (scrolling.current) return;
        const line = window.innerHeight * LINE;
        let inView: Word | null = null;
        for (const w of list) { const el = els.current.get(w); if (el && el.getBoundingClientRect().top <= line) inView = w; }
        inView ??= list[0];
        if (inView && inView !== now && n.place.kind !== 'match' && n.place.kind !== 'player') {
          fromScroll.current = true;
          n.go(of(inView), { replace: true, keepQuery: true });
        }
      });
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(frame); };
  }, []);

  // A move to another place (a word, a key, a link, an address) scrolls to it: at once the first
  // time, smoothly after. A move inside the place in view does not scroll.
  const first = useRef(true);
  const scrolling = useRef(false);
  const shownWord = useRef<Word | null>(current);
  const key = current ? `${current}:${pathOf(here)}` : '';
  useLayoutEffect(() => {
    const was = shownWord.current;
    shownWord.current = current;
    if (fromScroll.current) { fromScroll.current = false; return; }
    if (!current) return;
    const el = els.current.get(current);
    if (!el) return;
    setNear((s) => (s.has(current) ? s : new Set([...s, current])));
    if (!first.current && was === current) return;
    const topOf = () => el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
    const top = topOf();
    if (first.current) {
      first.current = false;
      window.scrollTo(0, top);
      // What is above may still grow (pictures, the stats): stay at the place until the visitor moves.
      const list = el.parentElement;
      if (!list) return;
      const hold = new ResizeObserver(() => { scrolling.current = true; window.scrollTo(0, topOf()); requestAnimationFrame(() => { scrolling.current = false; }); });
      hold.observe(list);
      const stop = () => { hold.disconnect(); window.clearTimeout(timer); ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((e) => window.removeEventListener(e, stop)); };
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((e) => window.addEventListener(e, stop, { passive: true }));
      const timer = window.setTimeout(stop, 4000);
      return;
    }
    scrolling.current = true;
    window.scrollTo({ top, behavior: 'smooth' });
    let timer = 0;
    const done = () => { scrolling.current = false; window.removeEventListener('scrollend', done); window.clearTimeout(timer); };
    window.addEventListener('scrollend', done);
    timer = window.setTimeout(done, 1200);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs per move; the rest is read when it runs
  }, [key]);

  return (
    <div className="v9-flow-list">
      {words.map((w) => (
        <Section key={w} word={w} place={w === current ? here : placeOf(w)} near={near.has(w)} layout={layout} register={register} />
      ))}
    </div>
  );
}
