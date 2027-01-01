'use client';

// The notes that explain something on a page: on hover, on keyboard focus and on a tap. One listener
// serves the whole site (a page has hundreds of heroes): an element says its note in `data-tip-title`
// and `data-tip`. A note that explains a number belongs to a button, so that a keyboard reaches it too; a
// finger reaches any that is not in a link. A link that is only a picture (a crest) has
// `data-tip-tap`: a finger's first tap says its name, the second one follows it. It is drawn over the
// page, beside what it explains. A line of its own follows a line break, a number at its right a tab.

import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';

const TIP = '[data-tip], [data-tip-title]';
const DELAY_MS = 110;

const tipOf = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>(TIP) : null);

/** Which element's note is open, in the page `root`. */
function useTip(root: RefObject<HTMLElement>): HTMLElement | null {
  const [at, setAt] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let timer = 0;
    let shown: HTMLElement | null = null;
    /** The picture under a finger, and the one whose name was already open when it was touched. */
    let finger: HTMLElement | null = null;
    let known: HTMLElement | null = null;
    const show = (on: HTMLElement | null) => { shown = on; setAt(on); };
    const close = () => { window.clearTimeout(timer); show(null); };
    const open = (on: HTMLElement | null, delay: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => show(on), on ? delay : 0);
    };
    const over = (e: PointerEvent) => { if (e.pointerType !== 'touch') open(tipOf(e.target), DELAY_MS); };
    const focus = (e: FocusEvent) => { const on = tipOf(e.target); if (on?.matches(':focus-visible')) open(on, 0); };
    const press = (e: PointerEvent) => {
      const on = tipOf(e.target);
      known = null;
      if (e.pointerType === 'touch' && on?.hasAttribute('data-tip-tap')) { if (shown === on) known = on; else finger = on; return; }
      // A link's own words stay a link's under a finger; everything else says its note.
      open(e.pointerType === 'touch' && on && (on instanceof HTMLButtonElement || !on.closest('a')) ? on : null, 0);
    };
    const tap = (e: MouseEvent) => {
      const on = tipOf(e.target);
      if (on && on === finger && on !== known) { e.preventDefault(); e.stopPropagation(); open(on, 0); }
      finger = null;
    };
    // Escape closes the note and nothing else.
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && shown) { e.stopImmediatePropagation(); close(); } };
    el.addEventListener('pointerover', over);
    el.addEventListener('pointerleave', close);
    el.addEventListener('focusin', focus);
    el.addEventListener('focusout', close);
    window.addEventListener('pointerdown', press, true);
    window.addEventListener('click', tap, true);
    window.addEventListener('keydown', key, true);
    window.addEventListener('scroll', close, true);
    return () => {
      close();
      el.removeEventListener('pointerover', over);
      el.removeEventListener('pointerleave', close);
      el.removeEventListener('focusin', focus);
      el.removeEventListener('focusout', close);
      window.removeEventListener('pointerdown', press, true);
      window.removeEventListener('click', tap, true);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('scroll', close, true);
    };
  }, [root]);
  return at;
}

const EDGE = 8;

export function Tips({ root }: { root: RefObject<HTMLElement> }) {
  const at = useTip(root);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  // Under what it explains, or over it near the window's bottom; never past a side.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !at) return;
    const of = at.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // The note is zoomed with the page on a large window, and so are its offsets.
    const zoom = parseFloat(getComputedStyle(el).zoom) || 1;
    const below = of.bottom + EDGE + r.height < window.innerHeight - EDGE;
    el.style.left = `${Math.max(EDGE, Math.min(window.innerWidth - r.width - EDGE, of.left + of.width / 2 - r.width / 2)) / zoom}px`;
    el.style.top = `${(below ? of.bottom + EDGE : of.top - EDGE - r.height) / zoom}px`;
    el.style.visibility = 'visible';
    at.setAttribute('aria-describedby', id);
    return () => at.removeAttribute('aria-describedby');
  }, [at, id]);
  const home = at?.closest('.site');
  if (!at?.isConnected || !home) return null;
  const { tipTitle, tip } = at.dataset;
  return createPortal(
    <div ref={box} key={`${tipTitle}|${tip}`} role="tooltip" id={id} className="site-tip" style={{ visibility: 'hidden' }}>
      {tipTitle && <b>{tipTitle}</b>}
      {tip?.split('\n').map((line, i) => { const [text, number] = line.split('\t'); return <span key={i}>{text}{number && <b>{number}</b>}</span>; })}
    </div>,
    home,
  );
}
