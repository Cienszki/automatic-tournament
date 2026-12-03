// What a visitor sees while a page loads for the first time (WP-09a): a filmstrip on a throttled
// phone, and the numbers behind it (first paint, layout shifts with what moved, when each font and
// image arrived, preload warnings).
//
//   npx tsx scripts/measure/filmstrip.ts --base http://localhost:3210 --path /pdl-s2/teams [--path ...]
//       --out <folder> [--label before] [--runs 3] [--duration 7000] [--first 250] [--step 250] [--last 5000]
//       [--channel msedge] [--kbps 1600] [--rtt 150] [--cpu 4] [--keep-frames]
//
// Each run is a cold view: a fresh browser context, an empty HTTP cache, a 390 x 844 phone at device
// scale 2, the CPU slowed 4x and Lighthouse's "slow 4G" (1.6 Mbps down, 750 kbps up, 150 ms added to
// each request). The limit is set on the page's network through CDP, so it covers every request of
// the page, other hosts' images too; the run checks that (`throttle check`, the fastest request's
// duration must be at least the latency). A request over an existing local connection pays no real
// handshakes, so absolute times are a little better than a real phone's; compare runs of one machine.
// Per path it writes `<name>-<label>.webp` (a contact sheet of the run with the median FCP) and
// `<name>-<label>.json` (every run's numbers).

import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Browser, type CDPSession, type Page } from 'playwright';
import { contactSheet, frameAt, visibleChanges, type Frame } from './filmstrip-sheet';
import { baseUrl, numberOption, option, parseOptions, percentile, round, run, type Options } from './lib';

const PHONE = { width: 390, height: 844, scale: 2 };
/** Files whose arrival is reported one by one. */
const FONT_FILE = /\.(woff2?|ttf|otf)(\?|$)/i;

interface Shift { t: number; value: number; sources: string[] }
interface Loaded { url: string; kB: number; startMs: number; endMs: number; priority: string }
interface RunResult {
  fcpMs: number; lcpMs: number; lcpElement: string; cls: number; shifts: Shift[];
  /** When text stopped changing font: the last `loadingdone` of document.fonts. */
  fontsDoneMs: number; fontFaces: { t: number; faces: string[] }[];
  fonts: Loaded[]; images: Loaded[];
  /** When the background image was loaded (a preview, then the sharp one); null: not while recording. */
  backgroundMs: (number | null)[]; backgroundUrls: string[];
  preloadWarnings: string[]; visible: { t: number; changedPct: number }[];
  requests: number; transferKB: number; minRequestMs: number;
}

/** Runs in the page before its own scripts; tsx must not rename anything inside (no named functions). */
const PROBE = `(() => {
  const w = window; w.__fp = { shifts: [], lcp: [0, ''], faces: [] };
  const name = (n) => !n || !n.tagName ? String(n && n.nodeName || '?') : n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\\s+/).slice(0, 3).join('.') : '');
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) w.__fp.shifts.push({ t: e.startTime, value: e.value, sources: e.sources.map((s) => name(s.node) + ' ' + [s.previousRect, s.currentRect].map((r) => Math.round(r.x) + ',' + Math.round(r.y) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)).join(' -> ')) }); }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__fp.lcp = [e.startTime, name(e.element) + (e.url ? ' ' + e.url.slice(0, 80) : '')]; }).observe({ type: 'largest-contentful-paint', buffered: true });
  document.fonts.addEventListener('loadingdone', (e) => w.__fp.faces.push({ t: performance.now(), faces: e.fontfaces.map((f) => f.family + ' ' + f.weight) }));
})()`;

async function throttle(cdp: CDPSession, o: Options): Promise<void> {
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: numberOption(o, 'rtt', 150),
    downloadThroughput: (numberOption(o, 'kbps', 1600) * 1000) / 8, uploadThroughput: (750 * 1000) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: numberOption(o, 'cpu', 4) });
}

/** Frames as the browser presents them, with wall-clock times. */
async function record(cdp: CDPSession): Promise<{ frames: { at: number; data: Buffer }[]; stop: () => Promise<void> }> {
  const frames: { at: number; data: Buffer }[] = [];
  cdp.on('Page.screencastFrame', (f) => {
    frames.push({ at: (f.metadata.timestamp ?? Date.now() / 1000) * 1000, data: Buffer.from(f.data, 'base64') });
    void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => undefined);
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: PHONE.width, maxHeight: PHONE.height, everyNthFrame: 1 });
  return { frames, stop: async () => { await cdp.send('Page.stopScreencast'); } };
}

/** Download tokens of uploads stay out of the files this writes. */
const withoutToken = (url: string): string => url.replace(/(token(?:=|%3D))[0-9a-f-]+/gi, '$1…');

const priorities = (cdp: CDPSession): Map<string, string> => {
  const out = new Map<string, string>();
  cdp.on('Network.requestWillBeSent', (e) => out.set(e.request.url, e.request.initialPriority));
  return out;
};

async function collect(page: Page, priority: Map<string, string>) {
  // Passed as text: tsx would otherwise add helpers the page does not have.
  const raw = await page.evaluate(`(() => {
    const p = performance, res = p.getEntriesByType('resource');
    const bg = [];
    for (const el of document.querySelectorAll('*')) { const s = getComputedStyle(el); if (s.position !== 'fixed' || el.clientWidth < innerWidth || el.clientHeight < innerHeight) continue; const m = /url\\("(https?:[^"]+)"\\)/.exec(s.backgroundImage); if (m) bg.push(m[1]); for (const i of el.querySelectorAll('img')) if (i.clientHeight >= innerHeight) bg.push(i.currentSrc); }
    const fcp = p.getEntriesByName('first-contentful-paint')[0];
    return { origin: p.timeOrigin, fcp: fcp ? fcp.startTime : 0, fp: window.__fp, bg,
      res: res.map((r) => ({ url: r.name, kind: r.initiatorType, size: r.transferSize, start: r.startTime, end: r.responseEnd })) };
  })()`) as {
    origin: number; fcp: number; bg: string[];
    fp: { shifts: Shift[]; lcp: [number, string]; faces: { t: number; faces: string[] }[] };
    res: { url: string; kind: string; size: number; start: number; end: number }[];
  };
  const loaded = (r: (typeof raw.res)[number]): Loaded => ({
    url: withoutToken(r.url), kB: round(r.size / 1024), startMs: round(r.start, 0), endMs: round(r.end, 0), priority: priority.get(r.url) ?? '?',
  });
  return { raw, fonts: raw.res.filter((r) => FONT_FILE.test(r.url)).map(loaded), images: raw.res.filter((r) => /img|css/.test(r.kind) && !FONT_FILE.test(r.url) || raw.bg.includes(r.url)).map(loaded) };
}

async function oneRun(browser: Browser, url: string, o: Options): Promise<{ result: RunResult; frames: Frame[] }> {
  const context = await browser.newContext({
    viewport: { width: PHONE.width, height: PHONE.height }, deviceScaleFactor: PHONE.scale, isMobile: true, hasTouch: true, locale: 'pl-PL',
    serviceWorkers: 'block',
  });
  try {
    const page = await context.newPage();
    await page.addInitScript(PROBE);
    const warnings: string[] = [];
    page.on('console', (m) => { if (/preload/i.test(m.text())) warnings.push(m.text().slice(0, 300)); });
    const cdp = await context.newCDPSession(page);
    const priority = priorities(cdp);
    await throttle(cdp, o);
    const film = await record(cdp);
    await page.goto(url, { waitUntil: 'commit', timeout: 60_000 });
    await page.waitForTimeout(numberOption(o, 'duration', 7000));
    const { raw, fonts, images } = await collect(page, priority);
    await film.stop();
    const frames = film.frames.map((f) => ({ t: f.at - raw.origin, data: f.data })).filter((f) => f.t > -50).sort((a, b) => a.t - b.t);
    const arrival = (u: string) => raw.res.find((r) => r.url === u)?.end;
    return {
      frames,
      result: {
        fcpMs: round(raw.fcp, 0), lcpMs: round(raw.fp.lcp[0], 0), lcpElement: raw.fp.lcp[1],
        cls: round(raw.fp.shifts.reduce((s, e) => s + e.value, 0), 4), shifts: raw.fp.shifts.map((s) => ({ ...s, t: round(s.t, 0), value: round(s.value, 4) })),
        fontsDoneMs: round(Math.max(0, ...raw.fp.faces.map((f) => f.t)), 0), fontFaces: raw.fp.faces.map((f) => ({ ...f, t: round(f.t, 0) })),
        fonts, images, backgroundUrls: raw.bg.map(withoutToken),
        backgroundMs: raw.bg.map(arrival).map((t) => (t === undefined ? null : round(t, 0))),
        preloadWarnings: warnings, visible: await visibleChanges(frames),
        requests: raw.res.length, transferKB: round(raw.res.reduce((s, r) => s + r.size, 0) / 1024, 0),
        minRequestMs: round(Math.min(...raw.res.filter((r) => r.size > 0).map((r) => r.end - r.start)), 0),
      },
    };
  } finally {
    await context.close();
  }
}

function report(name: string, results: RunResult[]): void {
  const p50 = (f: (r: RunResult) => number) => percentile(results.map(f), 50);
  console.log(`\n${name} (${results.length} cold runs)`);
  console.log(`  FCP ${results.map((r) => r.fcpMs).join(', ')} ms (median ${p50((r) => r.fcpMs)}); LCP ${results.map((r) => r.lcpMs).join(', ')} ms: ${results[0].lcpElement}`);
  console.log(`  CLS ${results.map((r) => r.cls).join(', ')}; fonts done ${results.map((r) => r.fontsDoneMs).join(', ')} ms; background ${results.map((r) => r.backgroundMs.map((t) => t ?? 'never').join(' then ') || 'none').join(', ')} ms`);
  for (const s of results[0].shifts) console.log(`    shift ${s.t} ms ${s.value}: ${s.sources.join(' | ')}`);
  for (const f of results[0].fonts) console.log(`    font ${f.startMs}-${f.endMs} ms ${f.kB} kB ${f.priority} ${f.url}`);
  for (const e of results[0].fontFaces) console.log(`    faces ready ${e.t} ms: ${e.faces.join(', ')}`);
  console.log(`  visible changes (ms: % of the screen): ${results[0].visible.map((v) => `${v.t}:${v.changedPct}`).join(' ')}`);
  console.log(`  throttle check: fastest request ${results.map((r) => r.minRequestMs).join(', ')} ms; ${results[0].requests} requests, ${results[0].transferKB} kB`);
  const warnings = results.flatMap((r) => r.preloadWarnings);
  console.log(`  preload warnings: ${warnings.length ? `\n    ${[...new Set(warnings)].join('\n    ')}` : 'none'}`);
}

run(async () => {
  const o = parseOptions(process.argv.slice(2));
  const base = baseUrl(o);
  const out = option(o, 'out');
  const label = option(o, 'label', 'run');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: o.channel ? option(o, 'channel') : undefined, headless: true });
  try {
    for (const p of o.path ?? ['/']) {
      const name = `${p.replace(/^\/|\?.*$/g, '').replace(/\//g, '-') || 'home'}-${label}`;
      const runs: { result: RunResult; frames: Frame[] }[] = [];
      for (let i = 0; i < numberOption(o, 'runs', 3); i++) runs.push(await oneRun(browser, `${base}${p}`, o));
      const results = runs.map((r) => r.result);
      report(`${p} ${label}`, results);
      const median = percentile(results.map((r) => r.fcpMs), 50);
      const shown = runs.find((r) => r.result.fcpMs === median) ?? runs[0];
      const step = numberOption(o, 'step', 250);
      const first = numberOption(o, 'first', step);
      const times = Array.from({ length: Math.floor((numberOption(o, 'last', 5000) - first) / step) + 1 }, (_, i) => first + i * step);
      await contactSheet(shown.frames, times, path.join(out, `${name}.webp`));
      if (o['keep-frames']) for (const t of times) {
        const f = frameAt(shown.frames, t);
        if (f) fs.writeFileSync(path.join(out, `${name}-${String(t).padStart(5, '0')}.jpg`), f.data);
      }
      fs.writeFileSync(path.join(out, `${name}.json`), `${JSON.stringify({ path: p, label, at: new Date().toISOString(), results }, null, 1)}\n`);
    }
  } finally {
    await browser.close();
  }
});
