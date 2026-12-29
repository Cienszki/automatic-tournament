// On a phone the sheet follows a finger that pulls its head down, and closes when it was pulled far
// enough; else it springs back.

import { useRef, type PointerEvent, type RefObject } from 'react';

const FAR_ENOUGH = 110;
const PHONE = '(max-width: 1023px)';

export function useSheetDrag(sheet: RefObject<HTMLElement>, close: () => void) {
  const from = useRef<number | null>(null);
  const pulled = useRef(0);
  const onPointerDown = (e: PointerEvent) => {
    const at = e.target as Element;
    if (e.pointerType === 'mouse' || !at.closest('.msheet-head') || at.closest('a, button') || !window.matchMedia(PHONE).matches) return;
    from.current = e.clientY;
    pulled.current = 0;
    try { sheet.current?.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    sheet.current?.setAttribute('data-dragged', '');
  };
  const onPointerMove = (e: PointerEvent) => {
    if (from.current === null) return;
    pulled.current = Math.max(0, e.clientY - from.current);
    sheet.current?.style.setProperty('--pulled', `${pulled.current}px`);
  };
  const end = () => {
    if (from.current === null) return;
    from.current = null;
    sheet.current?.removeAttribute('data-dragged');
    // Closing goes on from where the finger left it.
    if (pulled.current > FAR_ENOUGH) close();
    else sheet.current?.style.removeProperty('--pulled');
  };
  return { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end };
}
