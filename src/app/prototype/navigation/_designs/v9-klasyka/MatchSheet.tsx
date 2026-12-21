'use client';

// A match: a sheet over the page it was opened from, with its own address. On a computer it rises
// over the page; on a phone it is a bottom sheet you drag down to close.

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink, useReducedMotion } from '../../_shared/nav';
import { LiveDot } from '../../_shared/pieces/basics';
import type { Place } from '../../_shared/places';
import { useLiveGame } from '../../_shared/pieces/matches';
import { matchContext, MatchScreen } from '../../_shared/screens/MatchScreen';
import type { SeasonMatch } from '../../_shared/season/season';
import { t as shared } from '../../_shared/text';
import { neighbours } from '../../_shared/season/resolve';
import { arrivedInTransition } from './motion';

/** The sheet's head: where the match stands, its format, and whether it is on now ("Runda 2 · Bo3 · Na żywo, gra 2"). */
function SheetContext({ m }: { m: SeasonMatch }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const game = useLiveGame(m);
  const where = [matchContext(season, m), shared('common.bo', { n: m.bestOf })].filter(Boolean).join(' · ');
  return (
    <span className="min-w-0 flex items-center gap-x-4 text-[13px]">
      <span className="min-w-0 truncate" style={{ color: 'var(--ink-muted)' }}>{where}</span>
      {m.status === 'live' && <span className="shrink-0 inline-flex items-center gap-2 font-bold uppercase tracking-[0.14em] text-[12px]" style={{ color: 'var(--live)' }}><LiveDot />{shared('common.live')}{game && <span className="max-sm:hidden">{' · '}{t('plakat.game', { n: game.number })}</span>}</span>}
    </span>
  );
}

export function MatchSheet({ id, onClose, closing, setClosing }: { id: string; onClose: () => void; closing: boolean; setClosing: (on: boolean) => void }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const reduced = useReducedMotion();
  const m = season.match(id);
  const sheet = useRef<HTMLDivElement>(null);
  const enter = useRef(!arrivedInTransition());
  const drag = useRef<{ y: number; dy: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('v9-locked');
    return () => root.classList.remove('v9-locked');
  }, []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => sheet.current?.querySelector<HTMLElement>('[data-screen-title]')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [id]);

  const close = () => { if (reduced) onClose(); else setClosing(true); };
  const { prev, next } = m ? neighbours(season, m.place) : { prev: null, next: null };
  const arrow = (to: Place | null, side: 'left' | 'right') => {
    const Icon = side === 'left' ? ChevronLeft : ChevronRight;
    const cls = 'w-9 h-9 inline-flex items-center justify-center rounded-full transition-colors hover:bg-[var(--wash)]';
    return to ? <PlaceLink to={to} replace aria-label={t(side === 'left' ? 'match.prev' : 'match.next')} className={cls}><Icon className="w-4 h-4" aria-hidden /></PlaceLink> : <span className={cn(cls, 'opacity-25')} aria-hidden><Icon className="w-4 h-4" /></span>;
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' || window.innerWidth >= 1024) return;
    drag.current = { y: e.clientY, dy: 0 };
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !sheet.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y);
    sheet.current.style.transform = `translateY(${drag.current.dy}px)`;
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d || !sheet.current) return;
    if (d.dy > 110) { sheet.current.style.transform = ''; sheet.current.style.setProperty('--v9-from', `${d.dy}px`); close(); return; }
    sheet.current.style.transform = '';
  };

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" tabIndex={-1} aria-label={t('match.close')} onClick={close} className={cn('v9-scrim absolute inset-0 w-full cursor-default', closing && 'v9-scrim-out')} />
      <div ref={sheet} role="dialog" aria-modal="true" aria-label={m ? matchContext(season, m) : undefined}
        className={cn('v9-sheet absolute flex flex-col overflow-hidden', enter.current && 'v9-sheet-in', closing && 'v9-sheet-out', dragging && 'v9-dragging')}
        onAnimationEnd={(e) => { if (closing && e.target === sheet.current) onClose(); }}
        style={{ background: 'var(--surface)', color: 'var(--ink)' }}>
        <div className="v9-sheet-head shrink-0 relative flex items-center gap-3 h-12 pl-5 pr-2 touch-none" style={{ borderBottom: '1px solid var(--line)' }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span aria-hidden className="v9-handle lg:hidden absolute left-1/2 top-1.5 -translate-x-1/2 w-10 h-1 rounded-full" style={{ background: 'var(--line-strong)' }} />
          {m && <SheetContext m={m} />}
          <span className="ml-auto flex items-center shrink-0">
            {arrow(prev, 'left')}{arrow(next, 'right')}
            <button type="button" onClick={close} aria-label={t('match.close')} className="w-9 h-9 inline-flex items-center justify-center rounded-full transition-colors hover:bg-[var(--wash)]"><X className="w-[18px] h-[18px]" aria-hidden /></button>
          </span>
        </div>
        <div className="flex-1 min-h-0"><MatchScreen key={id} id={id} title={false} context={false} /></div>
      </div>
    </div>
  );
}
