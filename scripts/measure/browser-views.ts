// What one page view and one move between two places cost, seen from the browser (WP-11): every request
// to the site by kind, with the bytes on the line, and on a slow phone when the largest thing was painted
// and how much the page moved. budgets.ts compares it with the budgets.

import type { Browser, BrowserContext, CDPSession, Page } from 'playwright';
import { round } from './lib';
import { PHONE_CONTEXT, PROBE, SLOW_4G, throttle, type Probed } from './phone';

export type Device = 'phone' | 'computer';
/** `page`: a page's payload for a move, and one fetched in advance of a move. */
export type Kind = 'document' | 'page' | 'prefetch' | 'script' | 'style' | 'font' | 'image' | 'data' | 'other';

export interface Seen { url: string; kind: Kind; kB: number }
export interface Cost { requests: number; kB: number; byKind: Partial<Record<Kind, { requests: number; kB: number }>>; seen: Seen[]; /** Requests to other hosts: pictures of heroes and players. */ elsewhere: number; /** The site's answers that had not ended when the wait did. */ unfinished: string[] }

const COMPUTER_CONTEXT = { viewport: { width: 1366, height: 900 }, locale: 'pl-PL', serviceWorkers: 'block' } as const;

export const openContext = (browser: Browser, device: Device): Promise<BrowserContext> =>
  browser.newContext(device === 'phone' ? PHONE_CONTEXT : COMPUTER_CONTEXT);

function kindOf(type: string, headers: Record<string, string>): Kind {
  const names = new Set(Object.keys(headers).map((h) => h.toLowerCase()));
  if (names.has('next-router-prefetch') || names.has('next-router-segment-prefetch')) return 'prefetch';
  if (names.has('rsc')) return 'page';
  const kinds: Record<string, Kind> = { Document: 'document', Script: 'script', Stylesheet: 'style', Font: 'font', Image: 'image', Fetch: 'data', XHR: 'data' };
  return kinds[type] ?? 'other';
}

/** Listens to every request of a page. Answers from the browser's own cache cost nothing and are left out. */
export class Requests {
  private readonly all = new Map<string, { url: string; kind: Kind; bytes: number; done: boolean; cached: boolean }>();
  private last = Date.now();

  private constructor(private readonly origin: string) {}

  static async listen(cdp: CDPSession, origin: string): Promise<Requests> {
    const self = new Requests(origin);
    const touch = (id: string, change: Partial<{ bytes: number; done: boolean; cached: boolean }>) => {
      const r = self.all.get(id);
      if (r) Object.assign(r, change);
      self.last = Date.now();
    };
    cdp.on('Network.requestWillBeSent', (e) => {
      self.all.set(e.requestId, { url: e.request.url, kind: kindOf(e.type ?? 'Other', e.request.headers), bytes: 0, done: false, cached: false });
      self.last = Date.now();
    });
    cdp.on('Network.requestServedFromCache', (e) => touch(e.requestId, { cached: true }));
    cdp.on('Network.responseReceived', (e) => { if (e.response.fromDiskCache) touch(e.requestId, { cached: true }); });
    cdp.on('Network.loadingFinished', (e) => touch(e.requestId, { bytes: e.encodedDataLength, done: true }));
    cdp.on('Network.loadingFailed', (e) => touch(e.requestId, { done: true }));
    await cdp.send('Network.enable');
    return self;
  }

  /** Until nothing has been asked for, or answered, for `quietMs`. */
  async settled(quietMs = 1200, limitMs = 20_000): Promise<void> {
    const start = Date.now();
    for (;;) {
      const open = [...this.all.values()].some((r) => !r.done && !r.cached);
      if (!open && Date.now() - this.last >= quietMs) return;
      if (Date.now() - start > limitMs) return;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }

  clear(): void { this.all.clear(); }

  /** What the site was asked for since the start, or the last `clear`. */
  cost(): Cost {
    const sent = [...this.all.values()].filter((r) => !r.cached && r.url.startsWith('http'));
    const own = sent.filter((r) => r.url.startsWith(`${this.origin}/`));
    const seen = own
      .map((r) => ({ url: r.url.slice(this.origin.length), kind: r.kind, kB: round(r.bytes / 1024) }));
    const byKind: Cost['byKind'] = {};
    for (const s of seen) {
      const k = (byKind[s.kind] ??= { requests: 0, kB: 0 });
      k.requests++;
      k.kB = round(k.kB + s.kB);
    }
    return { requests: seen.length, kB: round(seen.reduce((sum, s) => sum + s.kB, 0)), byKind, seen, elsewhere: sent.length - seen.length, unfinished: own.filter((r) => !r.done).map((r) => r.url) };
  }
}

/**
 * A new page's pointer may be taken to be in the corner, 0,0, where the link to Start is, and a link that is
 * pointed at fetches its page. Nobody put it there, so the page does not hear of it. Moving it away was not
 * enough: on a busy machine the move can come before the page is drawn, and the corner after it.
 */
export const NO_POINTER_IN_THE_CORNER = `for (const type of ['pointerover', 'pointerenter', 'pointermove', 'mouseover', 'mouseenter', 'mousemove'])
  window.addEventListener(type, (e) => { if (e.clientX === 0 && e.clientY === 0) e.stopImmediatePropagation(); }, true);`;

async function openPage(context: BrowserContext, base: string): Promise<{ page: Page; cdp: CDPSession; requests: Requests }> {
  const page = await context.newPage();
  await page.addInitScript(NO_POINTER_IN_THE_CORNER);
  const cdp = await context.newCDPSession(page);
  return { page, cdp, requests: await Requests.listen(cdp, new URL(base).origin) };
}

const open = (page: Page, address: string) => page.goto(address, { waitUntil: 'load', timeout: 60_000 });

/** A first view: nothing in the browser's cache, no throttling (counts and bytes do not depend on speed). */
export async function coldView(browser: Browser, base: string, path: string, device: Device): Promise<Cost> {
  const context = await openContext(browser, device);
  try {
    const { page, requests } = await openPage(context, base);
    await open(page, `${base}${path}`);
    await requests.settled();
    return requests.cost();
  } finally {
    await context.close();
  }
}

/** Goes to an address the way a visitor does: the rail or a tab on a computer; the sheet of places, or a tab, on a phone. */
async function moveTo(page: Page, path: string, device: Device): Promise<void> {
  if (device === 'phone') {
    const tab = page.locator(`.site-band a[href="${path}"]`);
    if (await tab.count() === 0) await page.locator('.site-bar-open').tap();
    await page.locator(`.site-band a[href="${path}"], .site-tiles a[href="${path}"]`).first().tap();
  } else {
    const link = page.locator(`.site-rail a[href="${path}"], .site-band a[href="${path}"]`).first();
    await link.hover();
    await page.waitForTimeout(120);
    await link.click();
  }
  await page.waitForFunction((to) => window.location.pathname === to, path, { timeout: 15_000 });
}

/** What a visit cost: each move, and on a phone the first opening of the sheet of places. */
export interface Visit { moves: Cost[]; sheet: Cost | null }

/**
 * The moves of one visit, one after another: for each, everything asked for from the moment the visitor
 * points at the link until the new page has all it wants. The phone's sheet is opened once before them,
 * because its first opening gets the sign-in ready, which is no part of a move.
 */
export async function visit(browser: Browser, base: string, paths: readonly string[], device: Device): Promise<Visit> {
  const context = await openContext(browser, device);
  try {
    const { page, requests } = await openPage(context, base);
    await open(page, `${base}${paths[0]}`);
    await requests.settled();
    const moves: Cost[] = [];
    let sheet: Cost | null = null;
    if (device === 'phone') {
      requests.clear();
      await page.locator('.site-bar-open').tap();
      await requests.settled();
      sheet = requests.cost();
      await page.keyboard.press('Escape');
      await page.locator('.site-tiles').waitFor({ state: 'detached', timeout: 15_000 });
    }
    for (const path of paths.slice(1)) {
      requests.clear();
      await moveTo(page, path, device);
      await requests.settled();
      moves.push(requests.cost());
    }
    return { moves, sheet };
  } finally {
    await context.close();
  }
}

/** `lcpMs` is 0 when the browser reported no paint. */
export interface Timing { lcpMs: number; lcpElement: string; cls: number; shifts: string[] }

/**
 * A first view on a phone on a slow line: when the largest thing was painted, and what moved. Other hosts
 * are not asked: how fast they send their pictures differs from run to run, and the line is shared.
 */
export async function slowView(browser: Browser, base: string, path: string): Promise<Timing> {
  const context = await openContext(browser, 'phone');
  try {
    const { page, cdp, requests } = await openPage(context, base);
    await page.addInitScript(PROBE);
    const { origin } = new URL(base);
    await page.route((url) => url.protocol.startsWith('http') && url.origin !== origin, (route) => route.abort());
    await throttle(cdp, SLOW_4G);
    await page.goto(`${base}${path}`, { waitUntil: 'load', timeout: 60_000 });
    // A large hero comes out of the mist up to a second after the line went quiet, and it is the largest paint.
    await requests.settled(1_500, 10_000);
    const seen = (await page.evaluate('window.__fp')) as Probed;
    return {
      lcpMs: round(seen.lcp[0], 0), lcpElement: seen.lcp[1], cls: round(seen.shifts.reduce((s, e) => s + e.value, 0), 4),
      shifts: seen.shifts.map((s) => `${round(s.value, 4)} at ${round(s.t, 0)} ms: ${s.sources.join(' | ')}`),
    };
  } finally {
    await context.close();
  }
}
