// A phone on a slow line, as the filmstrip and the budgets measure a page: 390 x 844 at device scale 2,
// Lighthouse's "slow 4G" and a CPU slowed four times, and what the browser reports about its first paint.

import type { CDPSession } from 'playwright';

export const PHONE = { width: 390, height: 844, scale: 2 };

export const PHONE_CONTEXT = {
  viewport: { width: PHONE.width, height: PHONE.height }, deviceScaleFactor: PHONE.scale, isMobile: true, hasTouch: true, locale: 'pl-PL',
  serviceWorkers: 'block',
} as const;

export interface Shift { t: number; value: number; sources: string[] }

/** What `PROBE` leaves on the page as `window.__fp`. */
export interface Probed { shifts: Shift[]; lcp: [number, string]; faces: { t: number; faces: string[] }[] }

/** Runs in the page before its own scripts; tsx must not rename anything inside (no named functions). */
export const PROBE = `(() => {
  const w = window; w.__fp = { shifts: [], lcp: [0, ''], faces: [] };
  const name = (n) => !n || !n.tagName ? String(n && n.nodeName || '?') : n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\\s+/).slice(0, 3).join('.') : '');
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) w.__fp.shifts.push({ t: e.startTime, value: e.value, sources: e.sources.map((s) => name(s.node) + ' ' + [s.previousRect, s.currentRect].map((r) => Math.round(r.x) + ',' + Math.round(r.y) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)).join(' -> ')) }); }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__fp.lcp = [e.startTime, name(e.element) + (e.url ? ' ' + e.url.slice(0, 80) : '')]; }).observe({ type: 'largest-contentful-paint', buffered: true });
  document.fonts.addEventListener('loadingdone', (e) => w.__fp.faces.push({ t: performance.now(), faces: e.fontfaces.map((f) => f.family + ' ' + f.weight) }));
})()`;

export interface Line { rttMs: number; kbps: number; cpu: number }
export const SLOW_4G: Line = { rttMs: 150, kbps: 1600, cpu: 4 };

export async function throttle(cdp: CDPSession, { rttMs, kbps, cpu }: Line): Promise<void> {
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: rttMs, downloadThroughput: (kbps * 1000) / 8, uploadThroughput: (750 * 1000) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
}
