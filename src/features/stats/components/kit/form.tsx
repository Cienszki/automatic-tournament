'use client';

// The page under the tabs, and its two forms. On a computer a page of Statystyki fills the window; on a
// phone it flows. What only changes size does so in the style sheet; where the two forms are built of
// different things, both are in the server's HTML, the style sheet shows the right one from the first
// paint, and the other one goes once the page's script knows the width.

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useBrowserLayoutEffect } from '@/features/site/frame';
import '../stats.css';

/** From this width of the page's own column on, the computer's form (stats.css has the same number). */
const WIDE = 1024;

type Form = 'both' | 'wide' | 'slim';
const FormContext = createContext<{ form: Form; h: number | null }>({ form: 'both', h: null });

/**
 * The page's form and its height in its own pixels, once measured: for what the style sheet cannot decide,
 * how many rows fit. Before that a list is given too long and its box cuts it.
 */
export function useFormOf(): { phone: boolean; h: number | null } {
  const { form, h } = useContext(FormContext);
  return { phone: form === 'slim', h };
}

export function StatsPage({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const pane = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<{ form: Form; h: number | null }>({ form: 'both', h: null });
  useBrowserLayoutEffect(() => {
    const el = pane.current;
    if (!el || !inner.current) return;
    const set = () => {
      const [form, h] = [el.clientWidth >= WIDE ? 'wide' : 'slim', inner.current?.clientHeight ?? 0] as const;
      setNow((v) => (v.form === form && (v.h === h || form === 'slim') ? v : { form, h }));
    };
    set();
    const watcher = new ResizeObserver(set);
    watcher.observe(el);
    watcher.observe(inner.current);
    return () => watcher.disconnect();
  }, []);
  return (
    <div ref={pane} className="st-pane">
      <FormContext.Provider value={now}><div ref={inner} className={`st ${className}`} style={style}>{children}</div></FormContext.Provider>
    </div>
  );
}

/** Only in the computer's form. */
export function Wide({ children }: { children: ReactNode }) {
  return useContext(FormContext).form === 'slim' ? null : <div className="st-wide">{children}</div>;
}
/** Only on a phone. */
export function Slim({ children }: { children: ReactNode }) {
  return useContext(FormContext).form === 'wide' ? null : <div className="st-slim">{children}</div>;
}

/** The size of a box, measured after the page is shown and again whenever it changes; null before. */
export function useRoom<T extends HTMLElement>(): [React.RefObject<T | null>, { w: number; h: number } | null] {
  const ref = useRef<T | null>(null);
  const [room, setRoom] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setRoom((r) => (r && r.w === el.clientWidth && r.h === el.clientHeight ? r : { w: el.clientWidth, h: el.clientHeight }));
    set();
    const watcher = new ResizeObserver(set);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  return [ref, room];
}
