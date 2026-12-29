'use client';

// A sheet from the bottom edge of a phone's screen, over the page (NAVIGATION.md section 7): the
// places, the account, the live matches. A finger drags it down to close it (use-sheet-drag.ts); the
// scrim, Escape and the phone's Back close it too (layers.ts), and so does a move: a link in it
// leads on in the frame. A native modal dialog, so the keyboard and a screen reader stay in it, what
// is under it cannot be reached, and the focus goes back to what opened it.

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useFrame } from './frame-context';
import { PHONE, useLayer } from './layers';
import { prefersReducedMotion } from './motion';
import { useBrowserLayoutEffect, usePageLock } from './use-page-lock';
import { useSheetDrag } from './use-sheet-drag';

/** The address of a plain click on a link of this site; null when the browser should have it. */
export function sheetLinkOf(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const a = (event.target as Element).closest('a');
  if (!a || (a.target && a.target !== '_self')) return null;
  const url = new URL(a.href, window.location.href);
  return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : null;
}

interface SheetProps {
  label: string;
  onClose: () => void;
  children: ReactNode;
  /** Drawn at its top, where a finger always drags it. */
  head?: ReactNode;
}

/** Stands for as long as it is rendered: opens as it appears, and `onClose` takes it away. */
export function PhoneSheet({ label, onClose, head, children }: SheetProps) {
  const t = useTranslations('site');
  const { go } = useFrame();
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => { if (prefersReducedMotion()) onClose(); else setClosing(true); }, [onClose]);
  useBrowserLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (!el.open) el.showModal();
    // The sheet itself, not its first link: a screen reader says what opened.
    el.focus({ preventScroll: true });
    return () => { if (el.open) el.close(); };
  }, []);
  usePageLock();
  useLayer(true, (moved) => (moved ? onClose() : close()));
  useSheetDrag(panel, '.site-sheet-grip', close);
  // The window became a computer's: the rail has it all.
  useEffect(() => {
    const phone = window.matchMedia(PHONE);
    const onChange = () => { if (!phone.matches) onClose(); };
    phone.addEventListener('change', onChange);
    return () => phone.removeEventListener('change', onChange);
  }, [onClose]);
  const onClick = (e: MouseEvent) => {
    const href = sheetLinkOf(e);
    if (href === null) return;
    e.preventDefault();
    e.stopPropagation();
    go(href);
  };
  return (
    // React's cancel and close bubble, unlike the browser's: those of a dialog drawn inside this one are its own.
    <dialog ref={dialog} tabIndex={-1} aria-label={label} data-closing={closing ? '' : undefined} className="site-sheet"
      onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); close(); }} onClose={(e) => { if (e.target === e.currentTarget && !e.currentTarget.open) onClose(); }} onClickCapture={onClick}>
      <button type="button" tabIndex={-1} aria-label={t('phone.close')} onClick={close} className="site-sheet-scrim" />
      <div ref={panel} className="site-sheet-box" onAnimationEnd={(e) => { if (closing && e.target === panel.current) onClose(); }}>
        <div className="site-sheet-grip"><span aria-hidden className="site-sheet-handle" />{head}</div>
        <div className="site-sheet-body">{children}</div>
      </div>
    </dialog>
  );
}
