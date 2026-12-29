'use client';

// The sheet a match is shown in, over the page it was opened from (the frame draws that page under
// it and cannot be used meanwhile). It stays while the visitor moves from match to match; its
// content is the server's (MatchContent.tsx). Closed by the cross, a click beside it, Escape, Back,
// and on a phone by pulling it down (the frame's `useSheetDrag`); ← and → follow the links to the neighbouring matches.
// Opened from a link it stands there from the first paint; only one opened from a page comes up.

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { useBrowserLayoutEffect, useFrame, usePageLock, useSheetDrag } from '@/features/site/frame';
import { TournamentBackground, type ChromeImages } from '@/features/tournaments';
import './sheet.css';

/** Closing, and where to when no page was under the match: the content tells the sheet its step. */
const SheetContext = createContext<{ close: () => void; home: MutableRefObject<string>; missing: () => void } | null>(null);
/** The site's own ending of every tab's title (" | dota2inhouse.pl"). */
const SITE = / \| [^|]*$/;

/** The browser tab names the open match, and the page under it again once it is closed. */
function useTitle(title: string) {
  useEffect(() => {
    const under = document.title;
    const mine = `${title}${SITE.exec(under)?.[0] ?? ''}`;
    document.title = mine;
    return () => { if (document.title === mine) document.title = under; };
  }, [title]);
}

/** The cross. `home`: the match's step of Terminarz. */
export function CloseMatch({ home, title }: { home: string; title: string }) {
  useTitle(title);
  const sheet = useContext(SheetContext);
  const t = useTranslations('match');
  useBrowserLayoutEffect(() => { if (sheet) sheet.home.current = home; }, [sheet, home]);
  return <button type="button" onClick={sheet?.close} aria-label={t('close')} className="msheet-close"><X aria-hidden /></button>;
}

/** In place of the content, for a match the tournament does not have: the sheet goes, and the page says so. */
export function NoMatch() {
  const sheet = useContext(SheetContext);
  useBrowserLayoutEffect(() => sheet?.missing(), [sheet]);
  return null;
}

/** The page under the sheet: nothing in it can be reached while a match is open. */
const UNDER = '.site-scene, .site-rail, .site-bar';
/** How long the sheet takes to go (sheet.css). */
const LEAVE_MS = 200;

/** Takes the keyboard to the match and back to the link it was opened from. */
function useFocusIn(sheet: RefObject<HTMLElement>, match: string) {
  useBrowserLayoutEffect(() => {
    if (!sheet.current?.querySelector('.msheet-head')) return;
    const opener = document.activeElement as HTMLElement | null;
    const under = [...document.querySelectorAll(UNDER)];
    under.forEach((el) => el.setAttribute('inert', ''));
    return () => {
      under.forEach((el) => el.removeAttribute('inert'));
      if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
    };
  }, [sheet]);
  useEffect(() => { sheet.current?.querySelector<HTMLElement>('[data-sheet-title]')?.focus({ preventScroll: true }); }, [sheet, match]);
}

function useSheetKeys(sheet: RefObject<HTMLElement>, close: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      const way = e.key === 'ArrowLeft' ? 'prev' : e.key === 'ArrowRight' ? 'next' : null;
      const link = way && sheet.current?.querySelector<HTMLAnchorElement>(`a[data-way="${way}"]`);
      if (link) { e.preventDefault(); link.click(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheet, close]);
}

interface OpenProps { match: string; missing: () => void; background: ChromeImages['background']; children: ReactNode }

function OpenSheet({ match, missing, background, children }: OpenProps) {
  const { openedHere, closeMatch, href, moving } = useFrame();
  const { theme } = useTournament();
  const t = useTranslations('match');
  const sheet = useRef<HTMLDivElement>(null);
  const home = useRef(href({ kind: 'start' }));
  const [enters] = useState(() => openedHere(match));
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) closeMatch(home.current);
    else setClosing(true);
  }, [closeMatch]);
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => closeMatch(home.current), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [closing, closeMatch]);
  usePageLock(() => !!sheet.current?.querySelector('.msheet-head'));
  useFocusIn(sheet, match);
  useSheetKeys(sheet, close);
  useSheetDrag(sheet, '.msheet-head', close);
  const context = useMemo(() => ({ close, home, missing }), [close, missing]);
  return (
    <SheetContext.Provider value={context}>
      <div className="msheet" data-enters={enters ? '' : undefined} data-closing={closing ? '' : undefined} data-moving={moving && !closing ? '' : undefined}>
        <button type="button" tabIndex={-1} aria-label={t('close')} onClick={close} className="msheet-scrim" />
        <div ref={sheet} role="dialog" aria-modal="true" aria-labelledby="match-title" data-state="open" className="msheet-box">
          <div aria-hidden className="msheet-face">
            {theme.themeStyle === 'light' && <><TournamentBackground theme={theme} image={background} /><span className="msheet-veil" /></>}
          </div>
          {children}
        </div>
      </div>
    </SheetContext.Provider>
  );
}

/**
 * The slot holds the last match also after the visitor left it: the sheet stands only while the
 * address names one, and one the tournament has (else its content is `NoMatch`).
 */
export function MatchSheet({ background, children }: { background: ChromeImages['background']; children: ReactNode }) {
  const { match } = useFrame();
  const [unknown, setUnknown] = useState<string | null>(null);
  const missing = useCallback(() => setUnknown(match), [match]);
  return match === null || match === unknown ? null : <OpenSheet match={match} missing={missing} background={background}>{children}</OpenSheet>;
}
