'use client';

// The schedule of a tournament whose matches are spread over the calendar: every dated match in
// order, five to a column, opened on the next match to come. How many columns fit and where the row
// starts are CSS (schedule.module.css), so the server's HTML is in place before any script runs.

import { useTranslations } from 'next-intl';
import { useRef, useState, type CSSProperties, type HTMLAttributes } from 'react';
import type { CalendarColumn } from '../domain/schedule';
import { calendarStart, firstFrom, firstUnfinished } from '../domain/select';
import { Arrow, useBrowserLayoutEffect } from './carousel-parts';
import { MatchCard } from './MatchCard';
import styles from './schedule.module.css';

/** Columns a 1080p screen shows; the browser's own number replaces it as soon as it is known. */
const COMMON_COLUMNS = 3;

/** Keeps the keyboard and screen readers out of the columns moved out of sight. React 18 has no `inert` property yet. */
const INERT = { inert: '' } as unknown as HTMLAttributes<HTMLElement>;

export function CalendarCarousel({ columns }: { columns: CalendarColumn[] }) {
  const t = useTranslations('schedulePage');
  const box = useRef<HTMLDivElement>(null);
  const [center, setCenter] = useState(() => firstUnfinished(columns.map((c) => c.cards)));
  /** How many columns fit; null until measured. */
  const [measured, setMeasured] = useState<number | null>(null);
  const visible = measured ?? COMMON_COLUMNS;
  const [moved, setMoved] = useState(false);
  useBrowserLayoutEffect(() => {
    const measure = () => setMeasured(Number(getComputedStyle(box.current!).getPropertyValue('--cols')) || COMMON_COLUMNS);
    measure();
    setCenter(firstFrom(columns.map((c) => c.cards), Date.now()));
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [columns]);

  const half = Math.floor(visible / 2);
  const start = calendarStart(center, visible, columns.length);
  const go = (toStart: number) => {
    setMoved(true);
    setCenter(calendarStart(toStart + half, visible, columns.length) + half);
  };
  return (
    <div ref={box} className={`relative w-full py-2 md:py-3 ${styles.calendar}`} style={{ '--center': center, '--total': columns.length } as CSSProperties}>
      <div className="relative mb-4 md:mb-6">
        <Arrow side="previous" kicker={t('earlier')} label={start > 0 ? columns[start - 1].label : null} onClick={() => go(start - 1)} />
        <Arrow side="next" kicker={t('later')} label={columns[start + visible]?.label ?? null} onClick={() => go(start + 1)} />
        <div className="flex flex-wrap items-center justify-center gap-3 px-12 pt-1 md:px-48">
          {columns.map((column, i) => {
            const active = i === start + half;
            return (
              <button
                key={i}
                type="button"
                aria-label={t('column', { number: i + 1 })}
                aria-current={active}
                title={column.label}
                onClick={() => go(i - half)}
                className={`h-2 w-2 rounded-full transition-all duration-300 ${active ? 'scale-150 bg-[var(--tournament-heading)] shadow-[0_0_8px_var(--tournament-heading)]' : 'bg-[var(--tournament-secondary-text)] hover:opacity-70'}`}
              />
            );
          })}
        </div>
      </div>
      <div className="relative overflow-hidden">
        <div className={`${styles.track} ${moved ? styles.moving : ''}`}>
          {columns.map((column, i) => (
            <section key={i} {...(measured !== null && (i < start || i >= start + visible) ? INERT : {})} className={`relative overflow-hidden rounded-2xl border border-white/5 bg-white/[0.02] transition-colors duration-500 hover:bg-white/[0.04] md:rounded-3xl ${styles.column}`}>
              <div className="flex min-w-0 items-center gap-3 border-b border-white/5 p-4 pb-3 md:gap-4 md:p-6 md:pb-4">
                <span className="h-7 w-1.5 shrink-0 rounded-full bg-[var(--tournament-primary)] shadow-[0_0_15px_color-mix(in_srgb,var(--tournament-primary)_31%,transparent)] md:h-8" />
                <h2 className="min-w-0 truncate font-logik-extended-bold text-sm uppercase tracking-wider text-[var(--tournament-primary)] md:text-base" title={column.label}>{column.label}</h2>
              </div>
              <div className="space-y-1.5 px-3 pb-3 sm:space-y-2 sm:px-4 sm:pb-4">
                {column.cards.map((card) => <MatchCard key={card.id} card={card} />)}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
