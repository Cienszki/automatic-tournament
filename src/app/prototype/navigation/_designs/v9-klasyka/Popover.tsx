'use client';

// A small menu that opens under its button: closes on a click outside, on Escape (the focus goes
// back to the button) and on every move.

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useNav } from '../../_shared/nav';

export function usePopover() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  /** A panel drawn elsewhere (a portal) still counts as inside. */
  const panel = useRef<HTMLDivElement>(null);
  const { moves } = useNav();
  useEffect(() => { setOpen(false); }, [moves]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { const target = e.target as Node; if (!box.current?.contains(target) && !panel.current?.contains(target)) setOpen(false); };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', down);
    window.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('pointerdown', down); window.removeEventListener('keydown', key, true); };
  }, [open]);
  return { open, setOpen, box, trigger, panel, toggle: () => setOpen((o) => !o) };
}

/** Where a menu opens: under its button (left edge, right edge, centred), or beside it, rising from its bottom (a side column). */
export type PanelAlign = 'left' | 'right' | 'center' | 'beside';
const ALIGN: Record<PanelAlign, string> = { left: 'top-full mt-2 left-0', right: 'top-full mt-2 right-0', center: 'top-full mt-2 left-1/2 -translate-x-1/2', beside: 'bottom-0 left-full ml-3' };

/** The panel of a menu: the theme's surface, one hairline, a soft shadow. */
export const Panel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { align?: PanelAlign }>(function Panel({ className, style, children, align = 'left', ...rest }, ref) {
  return (
    <div ref={ref} role="dialog" {...rest}
      className={cn('v9-pop absolute z-50 text-left', ALIGN[align], className)}
      style={{ background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line-strong)', boxShadow: '0 24px 60px -12px rgba(0,0,0,.45)', ...style }}>
      {children}
    </div>
  );
});

/** A row of a menu: a link or a button with the same look. */
export const menuRow = 'v9-row-link flex items-center gap-3 w-full min-h-[40px] px-4 py-2 text-[14px] text-left transition-colors hover:bg-[var(--wash)] focus-visible:bg-[var(--wash)] outline-none';
