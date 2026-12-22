'use client';

// Phone 3, "Pokrętło": the places are pages side by side. A dial of their words runs along the bottom
// edge under the thumb, the current word in the middle; turning the dial, tapping a word or swiping the
// page sideways moves to the next place. On a match day the live match is a line just above the dial.
// The top bar keeps the logo, search and the account. Nothing floats; the folder tabs stay. On Drużyny
// a sideways swipe keeps changing the team (the page's own swipe), so there only the dial moves places.

import { useTranslations } from 'next-intl';
import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { PlaceLink, useNav } from '../../../_shared/nav';
import type { PhoneBarProps, PhoneVariant } from '../../v9-klasyka';
import { neighbourWord } from './model';
import { LiveTarget, TopBar, useBarSize, usePhonePlaces, type PhonePlace } from './parts';

function Top({ model }: PhoneBarProps) {
  return <TopBar model={model} live={false} />;
}

/** Whether a touch began on something that scrolls sideways itself, or that has a swipe of its own. */
function ownsSwipe(target: EventTarget | null): boolean {
  let el = target instanceof Element ? target : null;
  if (!el || el.closest('[role="dialog"], input, textarea, select, .v9p3-dial, [data-v9-pasy-phone]')) return true;
  while (el && el !== document.body) {
    if (el instanceof HTMLElement && el.scrollWidth > el.clientWidth + 2) {
      const x = getComputedStyle(el).overflowX;
      if (x === 'auto' || x === 'scroll') return true;
    }
    el = el.parentElement;
  }
  return false;
}

/** A sideways swipe on the page goes to the neighbouring place; the page follows the finger a little. */
function usePageSwipe(places: PhonePlace[], enabled: boolean) {
  const nav = useNav();
  const latest = useRef({ places, nav, enabled });
  latest.current = { places, nav, enabled };
  useEffect(() => {
    let s: { x: number; y: number; axis: 'x' | 'y' | null; dx: number } | null = null;
    const scene = () => document.querySelector<HTMLElement>('.v9-scene');
    const reset = () => { const el = scene(); if (el) { el.style.transform = ''; el.style.transition = ''; } };
    const start = (e: TouchEvent) => {
      s = null;
      if (!latest.current.enabled || e.touches.length !== 1 || document.documentElement.classList.contains('v9-locked')) return;
      // Never on the computer's frame, also on a touch screen of 1024 px or more.
      if (!window.matchMedia('(max-width: 1023px)').matches) return;
      if (!(e.target instanceof Element) || !e.target.closest('.v9-scene') || ownsSwipe(e.target)) return;
      s = { x: e.touches[0].clientX, y: e.touches[0].clientY, axis: null, dx: 0 };
    };
    const move = (e: TouchEvent) => {
      if (!s) return;
      const dx = e.touches[0].clientX - s.x;
      const dy = e.touches[0].clientY - s.y;
      if (!s.axis) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        s.axis = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y';
      }
      if (s.axis !== 'x') return;
      e.preventDefault();
      s.dx = dx;
      const el = scene();
      if (el) { el.style.transition = 'none'; el.style.transform = `translateX(${dx * 0.35}px)`; }
    };
    const end = () => {
      const d = s;
      s = null;
      if (!d || d.axis !== 'x') return;
      const el = scene();
      if (el) { el.style.transition = 'transform 180ms cubic-bezier(.2,.8,.2,1)'; el.style.transform = ''; window.setTimeout(reset, 200); }
      if (Math.abs(d.dx) < 70) return;
      const { places: list, nav: n } = latest.current;
      const current = list.find((p) => p.current)?.id ?? null;
      const to = neighbourWord(list.map((p) => p.id), current, d.dx < 0 ? 1 : -1);
      const place = list.find((p) => p.id === to)?.place;
      if (place) n.go(place);
    };
    document.addEventListener('touchstart', start, { passive: true });
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('touchend', end);
    document.addEventListener('touchcancel', end);
    return () => {
      document.removeEventListener('touchstart', start);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
      document.removeEventListener('touchcancel', end);
      reset();
    };
  }, []);
}

/** The dial: the words in one row that scrolls, snapping a word to the middle; the current word in the middle. */
function Dial({ places }: { places: PhonePlace[] }) {
  const t = useTranslations('phone');
  const nav = useNav();
  const dial = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const first = useRef(true);
  const current = places.find((p) => p.current)?.id ?? null;
  const latest = useRef({ places, nav, current });
  latest.current = { places, nav, current };

  // The current word to the middle (at once the first time).
  useLayoutEffect(() => {
    const box = dial.current;
    const el = box?.querySelector<HTMLElement>(`[data-word="${current}"]`);
    if (!box || !el) return;
    box.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - box.clientWidth / 2, behavior: first.current ? 'auto' : 'smooth' });
    first.current = false;
  }, [current]);

  // A turn by the finger: the word that comes to rest in the middle opens, once the finger has let go
  // and the row has stopped.
  useEffect(() => {
    const box = dial.current;
    if (!box) return;
    let timer = 0;
    let holding = false;
    const settle = () => {
      window.clearTimeout(timer);
      if (holding || !touched.current) return;
      touched.current = false;
      const mid = box.scrollLeft + box.clientWidth / 2;
      let best: HTMLElement | null = null;
      let gap = Infinity;
      box.querySelectorAll<HTMLElement>('[data-word]').forEach((el) => {
        const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
        if (d < gap) { gap = d; best = el; }
      });
      const id = (best as HTMLElement | null)?.dataset.word;
      const { places: list, nav: n, current: here } = latest.current;
      const to = list.find((p) => p.id === id);
      if (to && to.id !== here) n.go(to.place);
    };
    const later = () => { window.clearTimeout(timer); timer = window.setTimeout(settle, 180); };
    const down = () => { touched.current = true; holding = true; };
    const up = () => { holding = false; later(); };
    const wheel = () => { touched.current = true; later(); };
    box.addEventListener('scroll', later, { passive: true });
    box.addEventListener('scrollend', settle);
    box.addEventListener('pointerdown', down);
    box.addEventListener('touchstart', down, { passive: true });
    box.addEventListener('touchend', up);
    box.addEventListener('touchcancel', up);
    box.addEventListener('pointerup', up);
    box.addEventListener('wheel', wheel, { passive: true });
    return () => {
      window.clearTimeout(timer);
      box.removeEventListener('scroll', later);
      box.removeEventListener('scrollend', settle);
      box.removeEventListener('pointerdown', down);
      box.removeEventListener('touchstart', down);
      box.removeEventListener('touchend', up);
      box.removeEventListener('touchcancel', up);
      box.removeEventListener('pointerup', up);
      box.removeEventListener('wheel', wheel);
    };
  }, []);

  return (
    <div ref={dial} className="v9p3-dial nav-noscroll">
      <nav aria-label={t('places')} className="v9p3-track">
        {places.map((p) => (
          <PlaceLink key={p.id} to={p.place} data-word={p.id} aria-current={p.current ? 'page' : undefined} className="v9p3-word"
            onClick={() => { touched.current = false; }}>
            {p.label}{p.dot && <span aria-hidden className="v9p3-dot" />}
          </PlaceLink>
        ))}
      </nav>
    </div>
  );
}

function Bottom({ model, here }: PhoneBarProps) {
  const { places } = usePhonePlaces(model);
  const bar = useRef<HTMLDivElement>(null);
  useBarSize(bar, '--v9-bottom');
  const teams = here.kind === 'teams' || here.kind === 'team' || here.kind === 'player';
  usePageSwipe(places, !teams);
  const live = model.live && (model.live.kind === 'live' || model.live.kind === 'lives') ? model.live : null;
  return (
    <div ref={bar} className="v9p-bottom">
      {live && <LiveTarget live={live} line className="v9p3-live" />}
      <Dial places={places} />
    </div>
  );
}

const pokretlo: PhoneVariant = { name: 'Pokrętło', tabs: 'keep', picker: 70, Top, Bottom };
export default pokretlo;
