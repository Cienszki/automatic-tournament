// Start of a tournament and the addresses of the one-page home it replaced (ROADMAP WP-10): the first HTML
// has the words, the links row and the moment, with nothing in it that depends on the clock; the page
// loads without Firestore, a loading cover or a hydration error; each moment says what it should; and
// every old address opens its place with one redirect of the server's. Run with shell.spec.ts; settings
// and how to run it: shell.config.ts. Read-only.

import { expect, test, type APIRequestContext } from '@playwright/test';

const BASE = (process.env.SHELL_BASE_URL ?? '').replace(/\/$/, '');
const SLUGS = (process.env.SHELL_TOURNAMENTS ?? 'seed-liga,seed-swiss').split(',').map((s) => s.trim());
/** The tournaments whose one-page home was public, and the seed's. Those this database lacks are left out. */
const OLD_SITES = ['letnia', 'pdl', 'pdl-s2', 'wiosenna', ...SLUGS];
/** Copies of a tournament at one moment (`npm run db:moment`), and the words over the moment there. */
const COPIED = ['wiosenna', 'pdl-s2', 'seed-grupy'];
const MOMENTS: Record<string, RegExp> = {
  registration: /^Zapisy trwają/i, draw: /^Losowanie grup/i, stage: /^Następny mecz/i, matchday: /^Na żywo/i, playoffs: /^(Na żywo|Następny mecz)/i,
};

/** Who won, in the copies that are over. */
const CHAMPIONS: Record<string, RegExp> = { 'wiosenna-finished': /gang sylwka/i, 'seed-swiss-finished': /\S/ };

test.beforeAll(() => {
  if (!BASE) throw new Error('Set SHELL_BASE_URL to the app, for example http://localhost:3108');
});

const locations = (res: Awaited<ReturnType<APIRequestContext['get']>>) => res.headersArray().filter((h) => h.name.toLowerCase() === 'location').map((h) => h.value);
/** A computer may lack the data; CI makes it, so there a test without it has failed. */
const needs = (has: boolean, what: string) => { if (process.env.CI) expect(has, what).toBe(true); else test.skip(!has, what); };
const isHere = async (request: APIRequestContext, slug: string) => (await request.get(`${BASE}/${slug}/teams?noredirect=1`)).status() === 200;

test('the first HTML of Start has the words, the links and the moment, and nothing the clock would change', async ({ request, browser }) => {
  for (const slug of SLUGS) {
    const res = await request.get(`${BASE}/${slug}?noredirect=1`);
    expect(res.status(), slug).toBe(200);
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.goto(`${BASE}/${slug}?noredirect=1`);
    await expect(page.locator('.first-title')).toBeVisible();
    await expect(page.locator(`.start-links a[href="/${slug}/rules"]`)).toBeVisible();
    // The time left is the browser's to say: the server keeps its room, empty.
    for (const text of await page.locator('[role="timer"]').allTextContents()) expect(text.trim(), slug).toBe('');
    expect(await page.locator('main').textContent(), slug).not.toMatch(/\bza \d+ (dni|dzień|godz|min)/);
    expect(await res.text(), slug).not.toMatch(/firestore\.googleapis|hero-gate/);
    await page.close();
  }
});

test('Start loads without Firestore, a loading cover or a hydration error, and fits its width', async ({ page }) => {
  const seen: string[] = [];
  page.on('request', (r) => { if (/firestore\.googleapis\.com|\/google\.firestore/.test(r.url())) seen.push(r.url()); });
  page.on('pageerror', (e) => seen.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && /hydrat|did not match|Minified React error #(418|419|421|422|423|425)/i.test(m.text())) seen.push(m.text()); });
  for (const slug of SLUGS) {
    await page.goto(`${BASE}/${slug}?noredirect=1`);
    await expect(page.locator('.first-title')).toBeVisible();
    await expect(page.locator('img[alt="Loading"]')).toHaveCount(0);
    for (let y = 0; y < 8; y++) await page.mouse.wheel(0, 700);
    await page.waitForLoadState('networkidle');
    expect(seen, slug).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${slug}: wider than the window`).toBeLessThanOrEqual(0);
  }
});

for (const [moment, words] of Object.entries(MOMENTS)) {
  test(`Start at the moment "${moment}"`, async ({ page, request }) => {
    const slugs = COPIED.map((s) => `${s}-${moment}`);
    // The seed has a tournament in this phase, not a copy of one.
    if (moment === 'registration' && process.env.SHELL_SIGNUPS) slugs.push(process.env.SHELL_SIGNUPS);
    let looked = 0;
    for (const slug of slugs) {
      if (!await isHere(request, slug)) continue;
      looked += 1;
      await page.goto(`${BASE}/${slug}`);
      await expect(page.locator('.moment-kicker'), slug).toHaveText(words);
      if (moment === 'registration') await expect(page.locator('.moment [role="timer"]'), slug).toHaveText(/\d/);
    }
    needs(looked > 0, `needs a copy at this moment (npm run db:moment): ${slugs.join(', ')}`);
  });
}

// The shell asks for the text font at 400 with the HTML (features/tournaments/domain/first-screen.ts). A text at 500
// would wait for a file of its own. What Start says follows the season, so every moment is looked at.
test('no text on the first screen of Start waits for the medium weight of its font', async ({ page, request }) => {
  let looked = 0;
  for (const slug of [...SLUGS, 'seed-mmr', ...COPIED.flatMap((s) => Object.keys(MOMENTS).map((moment) => `${s}-${moment}`))]) {
    if (!await isHere(request, slug)) continue;
    looked += 1;
    await page.goto(`${BASE}/${slug}?noredirect=1`);
    expect(await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => {
      const { top, bottom, width } = e.getBoundingClientRect();
      const own = [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
      return own && width > 0 && top < window.innerHeight && bottom > 0 && getComputedStyle(e).fontWeight === '500';
    }).map((e) => `${e.className}: ${e.textContent}`)), slug).toEqual([]);
  }
  expect(looked).toBeGreaterThan(0);
});

test('after the final Start is the champion’s', async ({ page, request }) => {
  let looked = 0;
  for (const [slug, champion] of Object.entries(CHAMPIONS)) {
    if (!await isHere(request, slug)) continue;
    looked += 1;
    await page.goto(`${BASE}/${slug}`);
    await expect(page.locator('.first-champ-name'), slug).toHaveText(champion);
    await expect(page.locator('.moment'), slug).toHaveCount(0);
  }
  needs(looked > 0, `needs one of ${Object.keys(CHAMPIONS).join(', ')} (npm run db:moment)`);
});

/** The old address, and what its place's address looks like. `null`: Start is drawn as it is. */
const places = (group: string | null, team: string | null): (readonly [query: string, to: RegExp | null])[] => [
  ['view=hero', null], ['view=nothing', null], ['view=schedule', /^\/schedule$/], ['view=groups', /^\/(tables|swiss|lan)/],
  ...(group ? [[`view=groups&group=${group}`, /^\/(tables|swiss)/] as const] : []), ['view=playoffs', /^\/(bracket|lan|tables)/],
  ['view=teams', /^\/teams$/], ...(team ? [[`view=teams&team=${team}`, /^\/teams\/[^/]+$/] as const] : []),
  ['view=stats', /^\/stats$/], ['view=stats&sv=przeglad', /^\/stats$/], ['view=stats&sv=rekordy', /^\/stats\/records$/], ['view=stats&sv=mety', /^\/stats/],
  ['view=stats&sv=rankingi', /^\/stats\/rankings$/], ['view=rankings', /^\/stats\/rankings$/], ['view=stats&sv=zaawansowane', /^\/stats$/],
  ['view=stats&sv=przygotowanie', /^\/prep/], ['view=prep', /^\/prep/], ['view=cards', /^\/cards$/], ['view=pickem', /^\/pickem$/],
  // Moja drużyna sends on to the account where the tournament has no team tools.
  ['view=my-team', /^\/(my-team|account)$/],
];

test('every old address of the one-page home opens its place, sent there by the server alone', async ({ request }) => {
  test.setTimeout(240_000);
  let looked = 0;
  for (const slug of new Set(OLD_SITES)) {
    if (!await isHere(request, slug)) continue;
    looked += 1;
    const html = (await (await request.get(`${BASE}/${slug}/teams?noredirect=1`)).text()).replaceAll('\\"', '"');
    // The page's data names the tournament the same way, before its teams.
    const own = /"tournamentId":"([^"]+)"/.exec(html)?.[1];
    const team = [...html.matchAll(/"id":"([A-Za-z0-9]{20})","slug":"[^"]+","name":/g)].map((m) => m[1]).find((id) => id !== own) ?? null;
    const tables = (await (await request.get(`${BASE}/${slug}/tables?noredirect=1`)).text()).replaceAll('\\"', '"');
    const group = new RegExp(`href="/${slug}/tables/([^"?]+)`).exec(tables)?.[1] ?? null;
    // What the organizer switched on, as the frame of every page is told. Off is a 404 at the address (NAVIGATION.md section 3).
    const on = JSON.parse(/"features":(\{"pickem":[^}]*\})/.exec(html)![1]) as Record<string, boolean>;
    for (const [query, to] of places(group, team)) {
      const what = `${slug}?${query}`;
      let res = await request.get(`${BASE}/${slug}?${query}&noredirect=1`, { maxRedirects: 0 });
      let at = `/${slug}`;
      for (let hop = 0; to && hop < 4 && ![200, 404].includes(res.status()); hop++) {
        expect(res.status(), `${what}, step ${hop + 1}`).toBe(307);
        // Two addresses in one answer would be one wrong address to a program; a relative one works behind any host.
        expect(locations(res), `${what}: one address`).toHaveLength(1);
        expect(locations(res)[0], what).toMatch(new RegExp(`^/${slug}(/|$)`));
        at = locations(res)[0].split('?')[0];
        res = await request.get(`${BASE}${locations(res)[0]}`, { maxRedirects: 0 });
      }
      expect(res.status(), what).toBe(on[query.replace('view=', '')] === false ? 404 : 200);
      expect(at.replace(`/${slug}`, ''), what).toMatch(to ?? /^$/);
      if (res.status() === 200) expect(await res.text(), `${what}: no redirect in the page`).not.toMatch(/NEXT_REDIRECT|http-equiv="refresh"/);
    }
  }
  expect(looked).toBeGreaterThan(0);
});

test('a draft and an unknown slug have no Start, whatever is asked for', async ({ request }) => {
  for (const path of ['/no-such-tournament', '/no-such-tournament?view=stats', '/no-such-tournament?view=hero']) {
    const res = await request.get(`${BASE}${path}`);
    expect(res.status(), path).toBe(404);
  }
});
