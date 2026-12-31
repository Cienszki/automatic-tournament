'use client';

// A match: a sheet over the page it was opened from, with its own address. On a computer it rises
// over the page; on a phone it is a bottom sheet you drag down to close.

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { TournamentBackground } from '@/features/tournaments/components/TournamentBackground';
import { cn } from '@/lib/utils';
import { useChromeImages, useSeason } from '../../_shared/context';
import { PlaceLink, useReducedMotion } from '../../_shared/nav';
import type { Place } from '../../_shared/places';
import { useSideName } from '../../_shared/pieces/matches';
import { Tip } from '../../_shared/pieces/tip';
import { matchContext, MatchScreen } from '../../_shared/screens/MatchScreen';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';
import { neighbours } from '../../_shared/season/resolve';
import { arrivedInTransition } from './motion';

/**
 * The way to the match played before or after this one: the arrow, which never moves from its place,
 * and beside it (on a phone, under the match) who plays. The day and the hour are in its note.
 */
function Step({ m, side, foot }: { m: SeasonMatch | null; side: 'left' | 'right'; foot?: boolean }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  const arrow = 'w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-full transition-colors';
  if (!m) return foot ? <span /> : <><span className="v9-next max-lg:!w-auto" data-side={side} aria-hidden><span className={cn(arrow, 'opacity-25')}><Icon className="w-4 h-4" /></span></span></>;
  return <StepLink m={m} side={side} foot={foot} arrow={<span className={cn(arrow, 'group-hover:bg-[var(--wash)]')}><Icon className="w-4 h-4" aria-hidden /></span>} />;
}

function StepLink({ m, side, foot, arrow }: { m: SeasonMatch; side: 'left' | 'right'; foot?: boolean; arrow: React.ReactNode }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const a = useSideName(m, 'a').text;
  const b = useSideName(m, 'b').text;
  // Neither team known: the round says more than "Do ustalenia" twice.
  const teams = m.a || m.b ? `${a} – ${b}` : matchContext(season, m);
  const w = m.at === null ? null : words(m.at, season.zone);
  const when = w ? `${w.weekday} ${w.date}, ${w.time}` : shared('schedule.toBeSet');
  const link = (
    <PlaceLink to={m.place} replace aria-label={t(side === 'left' ? 'match.prev' : 'match.next', { teams })} className={cn('v9-next group outline-none focus-visible:ring-2 ring-inset ring-[var(--accent)] rounded', foot && 'v9-next-foot')} data-side={side}>
      {arrow}
      <span className="v9-next-text"><span className="block truncate">{foot && (m.a || m.b) ? <>{a}<br />{b}</> : teams}</span>{foot && <span className="block" style={{ color: 'var(--ink-muted)' }}>{when}</span>}</span>
    </PlaceLink>
  );
  return foot ? link : <Tip passive className="inline-flex" tip={<><span className="block font-bold">{teams}</span><span className="block" style={{ color: 'var(--ink-muted)' }}>{[m.a || m.b ? matchContext(season, m) : null, when].filter(Boolean).join(' · ')}</span></>}>{link}</Tip>;
}

export function MatchSheet({ id, onClose, closing, setClosing }: { id: string; onClose: () => void; closing: boolean; setClosing: (on: boolean) => void }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const { theme } = useTournament();
  const images = useChromeImages();
  const reduced = useReducedMotion();
  const m = season.match(id);
  const sheet = useRef<HTMLDivElement>(null);
  const enter = useRef(!arrivedInTransition());
  const drag = useRef<{ y: number; dy: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const held = root.scrollHeight > root.clientHeight;
    root.classList.toggle('v9-held', held || root.classList.contains('v9-held'));
    root.classList.add('v9-locked');
    return () => root.classList.remove('v9-locked', 'v9-held');
  }, []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => sheet.current?.querySelector<HTMLElement>('[data-screen-title]')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [id]);

  const close = () => { if (reduced) onClose(); else setClosing(true); };
  const { prev, next } = m ? neighbours(season, m.place) : { prev: null, next: null };
  const at = (to: Place | null) => (to?.kind === 'match' ? season.match(to.id) : null);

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
        style={{ color: 'var(--ink)' }}>
        <div aria-hidden className="v9-sheet-face">{theme.themeStyle === 'light' && <><TournamentBackground theme={theme} image={images.background} /><span className="v9-sheet-veil" /></>}</div>
        <div className="v9-sheet-head shrink-0 relative flex items-center gap-3 h-12 pl-5 pr-2 touch-none" style={{ borderBottom: '1px solid var(--line)' }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span aria-hidden className="v9-handle lg:hidden absolute left-1/2 top-1.5 -translate-x-1/2 w-10 h-1 rounded-full" style={{ background: 'var(--line-strong)' }} />
          {m && <span className="min-w-0 truncate text-[14px]" style={{ color: 'var(--ink-muted)' }}>{[matchContext(season, m), shared('common.bo', { n: m.bestOf })].filter(Boolean).join(' · ')}</span>}
          <span className="ml-auto flex items-center shrink-0">
            <Step m={at(prev)} side="left" /><Step m={at(next)} side="right" />
            <button type="button" onClick={close} aria-label={t('match.close')} className="w-9 h-9 inline-flex items-center justify-center rounded-full transition-colors hover:bg-[var(--wash)]"><X className="w-[18px] h-[18px]" aria-hidden /></button>
          </span>
        </div>
        <div key={id} className="flex-1 min-h-0 v9-mist"><MatchScreen id={id} foot={<div className="mx-foot"><Step m={at(prev)} side="left" foot /><Step m={at(next)} side="right" foot /></div>} /></div>
      </div>
    </div>
  );
}
