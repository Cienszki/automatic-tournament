// What the budgets say about the site as a browser sees it: a cold view and a visit's moves, on a
// running production build with the seed. Counts and bytes are the same in every run, so one run is
// enough and pages are measured side by side; only the paint on a slow phone is repeated, alone.

import type { Browser } from 'playwright';
import { coldView, slowView, visit, type Cost, type Device, type Timing } from './browser-views';
import { median, medianOf, missingWords, table, type Measured } from './budget-check';
import { FIRST_SHEET, LAYOUT_SHIFT, MOVES, PAGES, TOURNAMENT, type PageBudget } from './budget-table';
import { cacheVerdict, round, timedFetch } from './lib';

export interface BrowserFindings { rows: Measured[]; faults: string[]; tables: string }

const MORE_RUNS = 4;
const DEVICES: readonly Device[] = ['phone', 'computer'];
const addressOf = (path: string) => `/${TOURNAMENT}${path}`;
const label = (p: PageBudget) => `${p.name} (${addressOf(p.path)})`;
/** Pictures come from Steam through the image optimizer, so their bytes are not ours to hold steady. */
const withoutPictures = (c: Cost) => ({ requests: c.requests - (c.byKind.image?.requests ?? 0), kB: round(c.kB - (c.byKind.image?.kB ?? 0)) });
const pictures = (c: Cost) => c.byKind.image?.requests ?? 0;
/** An answer that did not end has no bytes yet, so its page would look lighter than it is. */
const unfinishedText = (what: string, c: Cost) => `Not measured whole: ${what} still waited for ${c.unfinished.slice(0, 3).join(', ')}`;
const kinds = (c: Cost) => Object.entries(c.byKind).map(([kind, v]) => `${kind} ${v.requests}`).join(', ');

/** The first HTML has the page's words, and the second answer comes from the store: no render, no database. */
async function checkAnswers(base: string): Promise<string[]> {
  const faults: string[] = [];
  for (const page of PAGES) {
    const url = `${base}${addressOf(page.path)}`;
    const html = await (await fetch(url)).text();
    const missing = missingWords(html, page.html);
    if (missing.length) faults.push(`Content in the first HTML: ${label(page)} does not have "${missing.join('", "')}"`);
    const second = await timedFetch(url);
    if (cacheOf(second.headers) !== 'HIT' || !/s-maxage=\d+/.test(second.headers['cache-control'] ?? '')) {
      faults.push(`Work on a cached view: ${label(page)} answers its second visitor from ${cacheVerdict(second)}, Cache-Control "${second.headers['cache-control'] ?? ''}"`);
    }
  }
  return faults;
}
const cacheOf = (headers: Record<string, string>) => headers['x-nextjs-cache'] ?? headers['x-vercel-cache'] ?? '';

export async function checkPages(browser: Browser, base: string, runs: number): Promise<BrowserFindings> {
  const rows: Measured[] = [];
  const faults = await checkAnswers(base);
  const tables: string[] = [];

  const views = await inGroups(3, PAGES.flatMap((page) => DEVICES.map((device) => ({ page, device }))), async ({ page, device }) =>
    ({ page, device, cost: await coldView(browser, base, addressOf(page.path), device) }));
  for (const { page, device, cost } of views) {
    const own = withoutPictures(cost);
    rows.push({ page: label(page), measure: `requests without pictures on a ${device}`, value: own.requests, budget: page.requests });
    rows.push({ page: label(page), measure: `kB without pictures on a ${device}`, value: own.kB, budget: page.kB, unit: 'kB' });
    rows.push({ page: label(page), measure: `pictures on a ${device}`, value: pictures(cost), budget: page.pictures, fixed: true, mayBeZero: true });
    rows.push({ page: label(page), measure: `requests to other hosts on a ${device}`, value: cost.elsewhere, budget: page.elsewhere, fixed: true, mayBeZero: true });
    const asked = cost.seen.filter((s) => ['data', 'page', 'prefetch'].includes(s.kind) || s.url.startsWith('/api/')).map((s) => s.url);
    if (cost.unfinished.length) faults.push(unfinishedText(`${label(page)} on a ${device}`, cost));
    if (asked.length) faults.push(`Nothing asked for it: ${label(page)} fetches ${asked.join(', ')} on a ${device}`);
  }
  tables.push('## A cold view', table(['Page', 'Device', 'All requests', 'Without pictures', 'Budget', 'kB without pictures', 'Budget', 'Pictures', 'Budget', 'Other hosts', 'Budget', 'Of them'],
    views.map(({ page, device, cost }) => {
      const own = withoutPictures(cost);
      return [page.name, device, cost.requests, own.requests, page.requests, own.kB, page.kB, pictures(cost), page.pictures, cost.elsewhere, page.elsewhere, kinds(cost)];
    })));

  const visits = await Promise.all(DEVICES.map((device) => visit(browser, base, ['', ...MOVES.map((m) => m.path)].map(addressOf), device)));
  const moved = MOVES.flatMap((move, i) => DEVICES.map((device, d) => ({ move, device, cost: visits[d].moves[i] })));
  for (const [d, { sheet }] of visits.entries()) if (sheet) moved.unshift({ move: FIRST_SHEET, device: DEVICES[d], cost: sheet });
  for (const { move, device, cost } of moved) {
    if (cost.unfinished.length) faults.push(unfinishedText(`the move ${move.name} on a ${device}`, cost));
    rows.push({ page: `Move: ${move.name}`, measure: `requests without pictures on a ${device}`, value: withoutPictures(cost).requests, budget: move.requests });
    rows.push({ page: `Move: ${move.name}`, measure: `kB without pictures on a ${device}`, value: withoutPictures(cost).kB, budget: move.kB, unit: 'kB' });
  }
  tables.push('## Moves of one visit', table(['Move', 'Device', 'All requests', 'Without pictures', 'Budget', 'kB without pictures', 'Budget', 'Of them'],
    moved.map(({ move, device, cost }) => [move.name, device, cost.requests, withoutPictures(cost).requests, move.requests, withoutPictures(cost).kB, move.kB, kinds(cost)])));

  const slow: (string | number)[][] = [];
  for (const page of PAGES) {
    if (page.lcpMs === undefined) continue;
    const seen: Timing[] = [];
    const look = async (times: number) => { for (let i = 0; i < times; i++) seen.push(await slowView(browser, base, addressOf(page.path))); };
    await look(runs);
    const paint = () => medianOf(seen.map((s) => s.lcpMs), runs);
    // One busy moment of the machine must not fail a build: over the budget, or without a paint, more runs decide.
    if (!(paint() <= page.lcpMs)) await look(MORE_RUNS);
    const lcp = paint();
    const shift = median(seen.map((s) => s.cls));
    rows.push({ page: label(page), measure: 'largest paint on a slow phone', value: lcp, budget: page.lcpMs, unit: 'ms', fixed: true });
    rows.push({ page: label(page), measure: 'layout shift on a slow phone', value: shift, budget: LAYOUT_SHIFT, fixed: true, mayBeZero: true });
    if (shift > LAYOUT_SHIFT) faults.push(`What moved on ${label(page)}: ${seen[0].shifts.join('; ')}`);
    slow.push([page.name, seen.map((s) => s.lcpMs).join(', '), lcp, page.lcpMs, seen.map((s) => s.cls).join(', '), seen[0].lcpElement.slice(0, 60)]);
  }
  tables.push(`## A slow phone, ${runs} runs`, table(['Page', 'Largest paint, ms', 'Median', 'Budget', `Layout shift (budget ${LAYOUT_SHIFT})`, 'The largest thing'], slow));
  return { rows, faults, tables: tables.join('\n\n') };
}

/** Runs `size` at a time, answers in order. */
async function inGroups<A, B>(size: number, items: readonly A[], one: (item: A) => Promise<B>): Promise<B[]> {
  const out: B[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...await Promise.all(items.slice(i, i + size).map(one)));
  return out;
}
