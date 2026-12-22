'use client';

// The list of a league's season rounds above the matchday.

import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import styles from './schedule.module.css';

export function RoundSelect({ labels, current, onSelect }: { labels: string[]; current: number; onSelect: (index: number) => void }) {
  const t = useTranslations('schedulePage');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative z-30 mx-auto mb-4 w-fit" ref={box}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`${t('chooseRound')}: ${labels[current]}`}
        className="flex min-w-[160px] items-center justify-between gap-3 rounded-full border border-white/10 bg-black/80 px-6 py-2.5 font-logik-extended-bold text-xs uppercase tracking-widest text-[var(--tournament-primary)] backdrop-blur-md transition-all duration-300 hover:bg-black hover:shadow-[0_0_15px_rgba(255,215,0,0.1)] aria-expanded:border-pdl-gold/50 aria-expanded:bg-black sm:min-w-[200px] sm:px-8 sm:py-3 sm:text-sm"
      >
        {labels[current]}
        <ChevronRight className={`h-4 w-4 transition-transform duration-300 ${open ? 'rotate-90' : ''}`} />
      </button>
      {open && (
        <div className={`absolute left-0 right-0 top-full mt-2 max-h-[300px] overflow-y-auto rounded-2xl border border-white/10 bg-black/95 py-2 shadow-2xl backdrop-blur-xl ${styles.drop}`}>
          {labels.map((label, i) => (
            <button
              key={i}
              type="button"
              aria-current={i === current}
              onClick={() => { onSelect(i); setOpen(false); }}
              className={`flex w-full items-center justify-between px-6 py-2.5 text-left text-xs uppercase tracking-wider transition-colors duration-200 hover:bg-white/5 ${i === current ? 'bg-pdl-gold/5 font-logik-extended-bold text-[var(--tournament-primary)]' : 'font-logik text-[var(--tournament-secondary-text)]'}`}
            >
              {label}
              {i === current && <span className="h-1.5 w-1.5 rounded-full bg-[var(--tournament-primary)]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
