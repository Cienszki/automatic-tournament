'use client';

// A panel that opens under its button, over everything, and closes by Escape, a press beside it or its own
// choice. A panel opened from a panel leaves the first one open.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { vars } from '@/features/stats/view';

const open: HTMLElement[] = [];
const EDGE = 12;

function place(panel: HTMLElement, button: HTMLElement): void {
  const at = button.getBoundingClientRect();
  // The panel is as large as the page it came from, which is zoomed on a large window.
  const zoom = parseFloat(getComputedStyle(button.closest('.stat, .pp-pop') ?? panel).zoom) || 1;
  panel.style.zoom = String(zoom);
  panel.style.maxHeight = `${(window.innerHeight - 2 * EDGE) / zoom}px`;
  panel.style.maxWidth = `${(window.innerWidth - 2 * EDGE) / zoom}px`;
  const box = panel.getBoundingClientRect();
  const under = at.bottom + 8 + box.height < window.innerHeight - 8;
  const over = at.top - 8 - box.height;
  panel.style.left = `${Math.max(EDGE, Math.min(window.innerWidth - box.width - EDGE, at.left)) / zoom}px`;
  panel.style.top = `${(under ? at.bottom + 8 : over > 8 ? over : Math.max(EDGE, window.innerHeight - box.height - EDGE)) / zoom}px`;
  panel.style.visibility = 'visible';
}

function usePanel(on: boolean, button: RefObject<HTMLButtonElement>, close: (back: boolean) => void): RefObject<HTMLDivElement> {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = panel.current;
    const from = button.current;
    if (!on || !el || !from) return;
    const put = () => place(el, from);
    put();
    // A hidden panel cannot take the focus, so its field gets it only now.
    el.querySelector<HTMLElement>('input')?.focus({ preventScroll: true });
    const watcher = new ResizeObserver(put);
    watcher.observe(el);
    window.addEventListener('resize', put);
    return () => { watcher.disconnect(); window.removeEventListener('resize', put); };
  }, [on, button]);
  useEffect(() => {
    const el = panel.current;
    if (!on || !el) return;
    open.push(el);
    const mine = open.indexOf(el);
    const press = (e: PointerEvent) => { const at = e.target as Node; if (!button.current?.contains(at) && !open.slice(mine).some((p) => p.contains(at))) close(false); };
    const key = (e: KeyboardEvent) => { if (e.key !== 'Escape' || open[open.length - 1] !== el) return; e.preventDefault(); e.stopImmediatePropagation(); close(true); };
    document.addEventListener('pointerdown', press, true);
    window.addEventListener('keydown', key, true);
    return () => { open.splice(open.indexOf(el), 1); document.removeEventListener('pointerdown', press, true); window.removeEventListener('keydown', key, true); };
  }, [on, button, close]);
  return panel;
}

interface PopProps { button: ReactNode; children: (close: () => void) => ReactNode; width?: number; title?: string; label?: string; className?: string; style?: CSSProperties; data?: Record<`data-${string}`, string | undefined> }

export function Pop({ button, children, width = 340, title, label, className, style, data }: PopProps) {
  const [on, setOn] = useState(false);
  const from = useRef<HTMLButtonElement>(null);
  const close = useCallback((back: boolean) => { setOn(false); if (back) from.current?.focus({ preventScroll: true }); }, []);
  const panel = usePanel(on, from, close);
  return (
    <>
      <button ref={from} type="button" title={title} aria-label={label} aria-expanded={on} className={className} style={style} {...data} onClick={() => setOn((x) => !x)}>{button}</button>
      {on && createPortal(<div ref={panel} role="dialog" aria-label={title ?? label} className="stat-colors pp-colors pp-pop" style={{ ...vars({ '--width': `${width}px` }), visibility: 'hidden' }}>{children(() => close(true))}</div>, from.current?.closest('.site') ?? document.body)}
    </>
  );
}
