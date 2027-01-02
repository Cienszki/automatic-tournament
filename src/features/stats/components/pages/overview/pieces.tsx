'use client';

// What the stages of Przegląd share: a head with the way to the page, a small muted line, and the clock
// that turns a stage through what it shows.

import { ChevronRight } from 'lucide-react';
import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { metric, type MetricKey } from '../../../domain/metrics';
import type { OverviewView } from '../../../domain/views/overview';
import { useNumbers, vars } from '../../stats-context';
import { Fit, To, usePlaces } from '../../kit/parts';
import { fetchFigures, type FigureWidth } from '@/ui/hero-figure';

export interface StageProps { view: OverviewView; /** Somebody points at the stage: it stands still. */ held: boolean; slim?: boolean }

export const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const TURN_MS = 5000;

/** Text as large as its box and its style's own font size allow. */
export const Big = ({ text, min = 12, lines, className = '' }: { text: string; min?: number; lines?: 1 | 2; className?: string }) => <Fit text={text} max="1em" min={min} lines={lines} className={className} />;
export const Kicker = ({ children }: { children: ReactNode }) => <p className="sc-kicker">{children}</p>;

/** What a stage shows (left) and the way to its page (right); on a phone the topic's own title leads there. */
export function StageHead({ children, page, link, slim }: { children?: ReactNode; page: string; link: string; slim?: boolean }) {
  const at = usePlaces();
  return (
    <div className="sc-head">
      <div className="flex-1 min-w-0">{children}</div>
      {!slim && <To to={at.page(page)} className="sc-more group">{link}<ChevronRight aria-hidden className="transition-transform group-hover:translate-x-0.5" /></To>}
    </div>
  );
}

/** Where each stage stopped: one that comes back goes on from the next thing instead of the first. */
const places = new Map<string, number>();

/** Which of `n` things a stage shows; it turns by itself unless held, or motion is not wanted. */
export function useTurn(key: string, n: number, held: boolean): [number, (i: number) => void] {
  const [i, setI] = useState(() => (places.get(key) ?? 0) % Math.max(1, n));
  useEffect(() => { places.set(key, i + 1); }, [key, i]);
  useEffect(() => {
    if (held || n < 2 || still()) return;
    const timer = window.setTimeout(() => setI((x) => (x + 1) % n), TURN_MS);
    return () => window.clearTimeout(timer);
  }, [i, n, held]);
  return [Math.min(i, Math.max(0, n - 1)), setI];
}

/**
 * For a mouse that is about to go through a stage's list: all its heroes, fetched as it gets there. A stage
 * that turns by itself fetches only the next one (`Stand`'s `next`), and a finger shows one at a time.
 */
export const reaching = (heroes: readonly number[], width: FigureWidth) => (e: PointerEvent) => { if (e.pointerType === 'mouse') fetchFigures(heroes, width); };

/** What a stage shows after `i`. */
export const after = <T,>(list: readonly T[], i: number): T => list[(i + 1) % list.length];

/** Everything a stage turns through; pointing at one shows it. */
export function Turns({ items, on, pick, reach }: { items: { key: string; label: string; value?: string }[]; on: number; pick: (i: number) => void; reach: (e: PointerEvent) => void }) {
  return (
    <div className="sc-turns" onPointerEnter={reach}>
      {items.map((x, i) => (
        <button key={x.key} type="button" aria-pressed={i === on} onClick={() => pick(i)} onMouseEnter={() => pick(i)}>
          {x.value && <b className="font-logik-extended-bold">{x.value}</b>}<span>{x.label}</span>
        </button>
      ))}
    </div>
  );
}

/** A per-game average: small numbers keep one decimal place. */
export function useAverage(): (key: MetricKey, value: number) => string {
  const { one } = useNumbers();
  return (key, value) => (metric(key).avgDigits > 0 && value < 100 ? one(value) : metric(key).fmt(value));
}

export const at = (i: number) => vars({ '--i': i });
