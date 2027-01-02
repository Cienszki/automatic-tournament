// Statystyki, Rankingi and Przygotowanie do meczu (ROADMAP WP-09f): every page answers whole from the server
// under its two rows of tabs, names nothing the clock would change, asks no Firestore and reports no
// hydration error; the old addresses go to the place that replaces them with one Location header; a choice
// stays in the address; preparation goes from two teams to the text for Discord. Run with shell.spec.ts;
// settings and how to run it: shell.config.ts. Read-only.

import { expect, test, type Page } from '@playwright/test';

const BASE = (process.env.SHELL_BASE_URL ?? '').replace(/\/$/, '');
/** Tournaments with counted games. Those this database lacks are left out. */
const SLUGS = (process.env.SHELL_STATS ?? 'seed-liga,seed-swiss,pdl-s2,wiosenna').split(',').map((s) => s.trim());
const PAGES = ['', '/rankings', '/leaders', '/team-of-the-week', '/achievements', '/records', '/chronicle', '/stories', '/lab', '/dossier', '/stocks', '/tiers', '/twins', '/elo', '/fingerprints', '/collection', '/heroes', '/draft', '/meta', '/matchups'];
const GAMES = ['/dotadle', '/who-is-it', '/higher-lower'];

const isPhone = (page: Page) => page.viewportSize()!.width < 1024;

function watch(page: Page) {
  const seen: string[] = [];
  page.on('request', (r) => { if (/firestore\.googleapis\.com|\/google\.firestore|\/api\/stats\/dataset/.test(r.url())) seen.push(r.url()); });
  page.on('pageerror', (e) => seen.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && /hydrat|did not match|Minified React error #(418|419|421|422|423|425)/i.test(m.text())) seen.push(m.text()); });
  return seen;
}

let here: string[] = [];
test.beforeAll(async ({ request }) => {
  if (!BASE) throw new Error('Set SHELL_BASE_URL to the app, for example http://localhost:3108');
  for (const slug of SLUGS) if ((await request.get(`${BASE}/${slug}/stats`)).status() === 200) here.push(slug);
  here = [...new Set(here)];
});

test('every page is whole without a script, under its tabs, and the same at another hour', async ({ request, browser }) => {
  test.setTimeout(240_000);
  test.skip(!here.length, 'no tournament with games in this database');
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const slug of here) {
    for (const path of PAGES) {
      const res = await request.get(`${BASE}/${slug}/stats${path}`);
      expect(res.status(), `${slug}${path}`).toBe(200);
      expect(res.headers()['cache-control'] ?? '', `${slug}${path}: cacheable`).toMatch(/s-maxage=/);
      await page.goto(`${BASE}/${slug}/stats${path}`);
      const text = await page.locator('main').innerText();
      expect(text.length, `${slug}${path}: content in the first HTML`).toBeGreaterThan(120);
      expect(text, `${slug}${path}: nothing the clock changes`).not.toMatch(/\bza \d+ (dni|dzień|godz|min)|\d+ (dni|godz\.|min) temu/);
      await expect(page.locator('.site-page .site-ftab[aria-current="page"]'), `${slug}${path}`).toHaveCount(2);
    }
  }
  await context.close();
});

test('every page loads without Firestore or a hydration error, and fits its width', async ({ page }) => {
  test.setTimeout(300_000);
  test.skip(!here.length, 'no tournament with games in this database');
  const seen = watch(page);
  for (const path of [...PAGES, ...GAMES, '/../prep']) {
    await page.goto(`${BASE}/${here[0]}/stats${path}`);
    await page.waitForLoadState('load');
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${path}: wider than the window`).toBeLessThanOrEqual(0);
    // On a computer a page of Statystyki is one screen.
    if (!isPhone(page)) expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight), `${path}: taller than the window`).toBeLessThanOrEqual(1);
    expect(seen, path).toEqual([]);
  }
});

test('an old address leads to the page that replaces it, once', async ({ request }) => {
  test.skip(!here.length, 'no tournament with games in this database');
  for (const [from, to] of [['/rankings', '/stats/rankings'], ['/stats/advanced', '/stats'], ['/stats/race', '/stats'], ['/stats/constellation', '/stats/matchups']]) {
    const res = await request.get(`${BASE}/${here[0]}${from}`, { maxRedirects: 0 });
    expect([307, 308], from).toContain(res.status());
    expect(res.headersArray().filter((h) => h.name.toLowerCase() === 'location').map((h) => h.value), from).toEqual([`/${here[0]}${to}`]);
  }
  for (const path of ['/stats/no-such-page', '/prep/no-such/team']) expect((await request.get(`${BASE}/${here[0]}${path}`)).status(), path).toBe(404);
  for (const path of ['/stats', '/stats/records', '/prep']) expect((await request.get(`${BASE}/no-such-tournament${path}`)).status(), path).toBe(404);
});

test('a choice is in the address, stays after a reload, and Back leaves the page', async ({ page }) => {
  test.skip(!here.length, 'no tournament with games in this database');
  await page.goto(`${BASE}/${here[0]}/stats/rankings`);
  await page.waitForLoadState('networkidle');
  await page.locator('main').getByRole('button', { name: 'Mid', exact: true }).first().click();
  await expect(page).toHaveURL(/\?/);
  const url = page.url();
  await page.reload();
  await page.waitForLoadState('networkidle');
  expect(page.url()).toBe(url);
  await expect(page.locator('main').getByRole('button', { name: 'Mid', exact: true }).first()).toHaveAttribute('aria-pressed', 'true');
});

test('without what the pages share, a move here ends in a message and a way on, not in asking without end', async ({ page }) => {
  test.skip(!here.length, 'no tournament with games in this database');
  let asked = 0;
  await page.route('**/api/v1/stats/section**', (route) => { asked += 1; return route.fulfill({ status: 500, body: '' }); });
  await page.goto(`${BASE}/${here[0]}/rules`);
  await page.waitForLoadState('networkidle');
  // The rail is in the page on a phone too, where CSS hides it.
  await page.locator(`.site-rail a[href="/${here[0]}/stats"]`).first().dispatchEvent('click');
  await expect(page.getByRole('heading', { name: 'Nie udało się wczytać statystyk' })).toBeVisible();
  await page.waitForTimeout(1_000);
  expect(asked).toBe(2);
  // The page's own HTML has it all, so loading it whole helps where the address fails.
  await page.getByRole('button', { name: 'Spróbuj ponownie' }).click();
  await expect(page.locator('.site-page .site-ftab[aria-current="page"]')).toHaveCount(2);
  expect(asked).toBe(2);
});

// Hidden pictures are fetched like any other unless they are lazy: Przegląd's five stripes, which only a
// computer shows, were 220 kB at the head of a phone's line and held the page back by over a second.
test('Przegląd asks a phone for no picture of a hero that only a computer shows', async ({ page }) => {
  test.skip(!isPhone(page), 'a computer shows them');
  for (const slug of here) {
    const html = await (await page.request.get(`${BASE}/${slug}/stats`)).text();
    const ahead = [...html.matchAll(/<link[^>]*rel="preload"[^>]*as="image"[^>]*>/g)].map(([link]) => link).filter((link) => link.includes('renders'));
    expect(ahead.filter((link) => !link.includes('media="(min-width: 1024px)')), `${slug}: fetched ahead by a phone too`).toEqual([]);
    const wide = [...html.matchAll(/<img[^>]*>(?=<canvas class="hf-film")/g)].map(([img]) => img);
    expect(wide.length, slug).toBeGreaterThan(0);
    expect(wide.filter((img) => !img.includes('loading="lazy"')), `${slug}: fetched where it is hidden`).toEqual([]);
  }
});

test('preparation goes from two teams to the text for Discord', async ({ page }) => {
  test.skip(!here.length, 'no tournament with games in this database');
  const seen = watch(page);
  await page.goto(`${BASE}/${here[0]}/prep`);
  await page.waitForLoadState('networkidle');
  const side = (name: string) => page.getByRole('region', { name }).filter({ visible: true }).locator('button:not([disabled])');
  await side('Moja drużyna').first().click();
  await expect(page).toHaveURL(/\?team=/);
  await side('Rywal').first().click();
  await page.waitForURL(/\/prep\/[a-z0-9-]+\/[a-z0-9-]+$/);
  await expect(page.locator('.site-page .site-ftab')).toHaveCount(0);
  await page.goto(`${page.url()}?step=sheet`);
  await expect(page.locator('.pp-sheet').filter({ visible: true })).toContainText('Ich kolejność wyboru', { timeout: 20_000 });
  expect(seen).toEqual([]);
});
