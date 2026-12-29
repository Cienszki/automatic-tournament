'use client';

// A short note that explains a number: on hover, on keyboard focus and on a tap. It is drawn over the
// page (not inside the band or a scrolled list, which would cut it), beside what it explains.

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

interface Props {
  /** The note; nothing is drawn around the children without one. */
  tip: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** Only on hover: for a thing inside a link, which already takes the focus and the tap. */
  passive?: boolean;
}

export function Tip({ tip, children, className, style, passive }: Props) {
  const [at, setAt] = useState<DOMRect | null>(null);
  const ref = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const id = useId();
  const open = useCallback((delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { if (ref.current) setAt(ref.current.getBoundingClientRect()); }, delay);
  }, []);
  const close = useCallback(() => { window.clearTimeout(timer.current); setAt(null); }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!at) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    const out = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    window.addEventListener('keydown', key, true);
    window.addEventListener('scroll', close, true);
    window.addEventListener('pointerdown', out, true);
    return () => { window.removeEventListener('keydown', key, true); window.removeEventListener('scroll', close, true); window.removeEventListener('pointerdown', out, true); };
  }, [at, close]);
  // Under what it explains, or over it near the window's bottom; never past a side.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !at) return;
    const r = el.getBoundingClientRect();
    // The note is zoomed with the page on a large window, and so are its offsets.
    const z = parseFloat(getComputedStyle(el).zoom) || 1;
    const below = at.bottom + 8 + r.height < window.innerHeight - 8;
    el.style.left = `${Math.max(8, Math.min(window.innerWidth - r.width - 8, at.left + at.width / 2 - r.width / 2)) / z}px`;
    el.style.top = `${(below ? at.bottom + 8 : at.top - 8 - r.height) / z}px`;
    el.style.visibility = 'visible';
  }, [at, tip]);
  if (!tip) return <span className={className} style={style}>{children}</span>;
  const hover = {
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType !== 'touch') open(110); },
    onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType !== 'touch') close(); },
  };
  const layer = at && ref.current ? createPortal(
    <div ref={box} role="tooltip" id={id} className="v9-tip" style={{ visibility: 'hidden' }}>{tip}</div>,
    ref.current.closest('.v9') ?? document.body,
  ) : null;
  if (passive) return <span ref={ref} className={className} style={style} {...hover}>{children}{layer}</span>;
  return (
    <button ref={ref as React.RefObject<HTMLButtonElement>} type="button" className={cn('v9-tip-on text-left', className)} style={style} aria-describedby={at ? id : undefined} {...hover}
      onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) open(0); }} onBlur={close} onClick={() => (at ? undefined : open(0))}>
      {children}{layer}
    </button>
  );
}

/** A note with a name over it. */
export function TipText({ title, children }: { title?: string; children?: React.ReactNode }) {
  return <>{title && <span className="block font-bold" style={{ color: 'var(--ink-heading)' }}>{title}</span>}{children && <span className="block" style={{ color: 'var(--ink)' }}>{children}</span>}</>;
}
