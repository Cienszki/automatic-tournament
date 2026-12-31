'use client';

// How the page works, over the whole of it: at the first visit, and from the question mark after that.

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Fit } from '@/features/stats/view';
import { STEPS } from './Head';
import { usePrepWords } from './pieces';

/** The live tool's own mark, so that nobody who has read it there reads it again. */
const SEEN = 'draft-prep:intro-seen';

export function useHelp(): { open: boolean; show: () => void; hide: () => void } {
  const [open, setOpen] = useState(false);
  useEffect(() => { try { if (!localStorage.getItem(SEEN)) setOpen(true); } catch { /* A private window: only from the button. */ } }, []);
  const hide = useCallback(() => { setOpen(false); try { localStorage.setItem(SEEN, '1'); } catch { /* It opens again next time. */ } }, []);
  return { open, show: () => setOpen(true), hide };
}

const Point = ({ title, children }: { title: string; children: ReactNode }) => <div><dt>{title}</dt><dd>{children}</dd></div>;
const LEVELS = ['good', 'ok', 'low', 'none'] as const;

export function Help({ close }: { close: () => void }) {
  const t = usePrepWords();
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); close(); };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [close]);
  return (
    <div className="pp-intro" role="dialog" aria-modal="true" aria-label={t('help.title')} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="w-full max-w-[920px]">
        <Fit text={t('help.title')} max={40} min={20} />
        <dl>
          {STEPS.map((step) => <Point key={step} title={t(`steps.${step}`)}>{t(`help.${step}`)}</Point>)}
          <Point title={t('help.data')}>{t('help.dataText')}</Point>
          <Point title={t('help.know')}><span className="flex flex-wrap gap-x-5">{LEVELS.map((level) => <span key={level} className="pp-data"><i data-level={level} />{t(`help.level.${level}`)}</span>)}</span></Point>
        </dl>
        <button type="button" autoFocus className="stat-button mt-6" onClick={close}>{t('help.start')}</button>
      </div>
    </div>
  );
}
