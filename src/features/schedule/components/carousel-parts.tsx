'use client';

// The parts the schedule's three layouts share: the arrow to the next round or day, the title, the
// position dots, the empty messages, and the box that shows one of several slides.

import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useLayoutEffect, type ReactNode } from 'react';
import styles from './schedule.module.css';

/** A layout effect in the browser; on the server, where React warns about one, an ordinary effect. */
export const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface ArrowProps {
  side: 'previous' | 'next';
  kicker: string;
  /** Where it leads; null hides the arrow. */
  label: string | null;
  onClick: () => void;
}

export function Arrow({ side, kicker, label, onClick }: ArrowProps) {
  const left = side === 'previous';
  const Chevron = left ? ChevronLeft : ChevronRight;
  return (
    <div className={`absolute top-1/2 z-20 -translate-y-1/2 ${left ? 'left-0' : 'right-0'}`}>
      <button
        type="button"
        onClick={onClick}
        disabled={label === null}
        aria-label={label === null ? kicker : `${kicker}: ${label}`}
        className={`flex items-center gap-2 rounded-2xl px-2 py-2 text-[var(--tournament-secondary-text)] transition-all duration-300 md:gap-4 md:px-6 md:py-4 ${left ? 'hover:-translate-x-1' : 'flex-row-reverse hover:translate-x-1'} ${label === null ? 'pointer-events-none opacity-0' : 'hover:scale-105'}`}
      >
        <Chevron className="h-6 w-6" />
        <span className={`hidden md:block ${left ? 'text-left' : 'text-right'}`}>
          <span className="block font-mono text-[10px] uppercase tracking-widest">{kicker}</span>
          <span className="block font-logik-extended-bold text-lg text-[var(--tournament-primary-text)]">{label}</span>
        </span>
      </button>
    </div>
  );
}

export function SlideTitle({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <div className="px-10 text-center md:px-0">
      <h2 className="font-logik-extended-bold text-3xl uppercase leading-none tracking-tight text-[var(--tournament-title)] sm:text-4xl md:text-5xl">
        {children}
      </h2>
      <div className="mx-auto mt-2 h-1 w-40 rounded-full bg-gradient-to-r from-transparent via-[color-mix(in_srgb,var(--tournament-primary)_50%,transparent)] to-transparent" />
      {note && <p className="mt-2 font-mono text-xs uppercase tracking-widest text-[var(--tournament-secondary-text)]">{note}</p>}
    </div>
  );
}

export function Dots({ labels, current, onSelect }: { labels: string[]; current: number; onSelect: (index: number) => void }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
      {labels.map((label, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onSelect(i)}
          aria-label={label}
          aria-current={i === current}
          title={label}
          className={`h-2 rounded-full transition-all duration-300 ${i === current
            ? 'w-8 bg-[var(--tournament-primary)] shadow-[0_0_10px_color-mix(in_srgb,var(--tournament-primary)_50%,transparent)]'
            : 'w-2 bg-white/20 hover:bg-white/40'}`}
        />
      ))}
    </div>
  );
}

export function NoMatches({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-32 text-center text-[var(--tournament-secondary-text)]">
      <Calendar className="mb-4 h-16 w-16 opacity-30" />
      <span className="font-logik-extended-bold text-xl uppercase tracking-widest">{text}</span>
    </div>
  );
}

export function EmptySet({ text }: { text: string }) {
  return (
    <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-white/5 px-3 text-center font-mono text-xs uppercase tracking-widest text-[var(--tournament-secondary-text)]">
      {text}
    </div>
  );
}

/** Every slide is in the page; only the current one shows. `direction` is the side it comes from (0: no motion). */
export function Slide({ current, direction, children }: { current: boolean; direction: number; children: ReactNode }) {
  return (
    <div hidden={!current} className={current && direction ? (direction > 0 ? styles.fromRight : styles.fromLeft) : undefined}>
      {children}
    </div>
  );
}
