'use client';

// Loads a tournament's team logos in the background once the first page has everything it needs, so
// that they are there before the visitor opens a place that shows them. Not on a connection that
// asks to save data.

import { useEffect } from 'react';
import { warmLogos } from './logo-state';

const WAIT = 600;

export function WarmLogos({ logos }: { logos: readonly string[] }) {
  const list = logos.join('\n');
  useEffect(() => {
    if (!list || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let stopped = false;
    let timer = 0;
    const start = () => { timer = window.setTimeout(() => void warmLogos(list.split('\n'), () => stopped), WAIT); };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => { stopped = true; window.clearTimeout(timer); window.removeEventListener('load', start); };
  }, [list]);
  return null;
}
