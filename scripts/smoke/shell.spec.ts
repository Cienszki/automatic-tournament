// Flow 1 of the new platform (ROADMAP WP-08, WP-09a and WP-09b, TEST_STRATEGY.md): the teams page and
// the schedule of a tournament arrive complete from the server in the frame (the rail, the phone's
// bar and its sheet of places), each place's address opens it, the rail marks it and Back restores it, old home addresses and
// Tabela's old addresses go to the place that replaces them, the match window opens over the page and
// closes again, its address draws it over Terminarz, an old address by id leads there, a team and a
// player open at their own addresses and a team's id leads to its address, the keys move between teams,
// an unknown slug, team or match is a 404, moving between pages and tournaments shows no full-screen
// loading screen, no page asks Firestore or reports a hydration error, and the preview image answers.
// Read-only. Settings and how to run it: shell.config.ts.

import http from 'node:http';
import https from 'node:https';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const BASE = (process.env.SHELL_BASE_URL ?? '').replace(/\/$/, '');
const [FIRST, SECOND] = (process.env.SHELL_TOURNAMENTS ?? 'seed-liga,seed-swiss').split(',').map((s) => s.trim());

test.beforeAll(() => {
  if (!BASE) throw new Error('Set SHELL_BASE_URL to the app, for example http://localhost:3108');
});

/**
 * Records the full-screen loading screens that appear (their logo has the alt text "Loading"): the
 * shell's own (the home hero's gate, inside the element with its capped animation), and any an old
 * page draws itself while it reads Firestore (WP-09 and WP-10 remove those; reported, not failed).
 */
async function watchForLoaders(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { loaders: { shell: boolean; page: boolean } };
    w.loaders = { shell: false, page: false };
    const look = () => {
      for (const img of document.querySelectorAll('img[alt="Loading"]')) {
        if (img.closest('[style*="hero-gate-out"]')) w.loaders.shell = true;
        else w.loaders.page = true;
      }
    };
    look();
    new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
  });
}

async function expectNoShellLoader(page: Page) {
  await page.waitForTimeout(1500);
  const seen = await page.evaluate(() => (window as unknown as { loaders: { shell: boolean; page: boolean } }).loaders);
  if (seen.page) test.info().annotations.push({ type: 'old page loader', description: `${page.url()} drew its own loading screen` });
  expect(seen.shell, 'the shell showed its full-screen loading screen').toBe(false);
}

test('the first HTML of a teams page has the tournament, its theme, the frame and the teams', async ({ request }) => {
  for (const slug of [FIRST, SECOND]) {
    const res = await request.get(`${BASE}/${slug}/teams`);
    expect(res.status(), slug).toBe(200);
    const html = await res.text();
    const name = /<meta property="og:title" content="([^"]+)"/.exec(html)?.[1];
    expect(name, `${slug}: og:title`).toBeTruthy();
    expect(html, `${slug}: name in the page title`).toContain(`<title>`);
    expect(html.split(name!).length - 1, `${slug}: the name in the HTML`).toBeGreaterThanOrEqual(2);
    expect(html, `${slug}: theme variables`).toMatch(/:root\{--tournament-primary:[^;]+;/);
    expect(html, `${slug}: the rail`).toMatch(/<aside class="site-rail">/);
    expect(html, `${slug}: the phone's bar`).toMatch(/<div class="site-bar">/);
    expect(html, `${slug}: the old navbar is gone`).not.toMatch(/<header class="border-b shadow-sm sticky top-0 z-50"/);
    const teamLinks = html.match(new RegExp(`href="/${slug}/teams/[^"]+"`, 'g')) ?? [];
    expect(teamLinks.length, `${slug}: team names`).toBeGreaterThan(1);
    expect(res.headers()['cache-control'] ?? '', `${slug}: cacheable`).toMatch(/s-maxage=/);
  }
});

test('an unknown slug answers 404', async ({ request }) => {
  for (const path of ['/no-such-tournament/teams', '/no-such-tournament']) {
    expect((await request.get(`${BASE}${path}`)).status(), path).toBe(404);
  }
});

// A made-up address is counted where its 404 is made (platform/http/made-up.ts), so one that is asked for
// again must come from the store. The preview image's had no content, which Next refuses to store.
test('a 404 under a made-up tournament is made once, its preview image too', async ({ request }) => {
  const nobody = `nobody-${Date.now().toString(36)}`;
  for (const path of [`/${nobody}`, `/${nobody}/opengraph-image`]) {
    expect((await request.get(`${BASE}${path}`)).status(), path).toBe(404);
    const again = await request.get(`${BASE}${path}`);
    expect([again.status(), again.headers()['x-nextjs-cache']], path).toEqual([404, 'HIT']);
  }
});

test('an address spelled to look like another cannot put a 404 in its place', async ({ request }) => {
  // As it is on the line: a browser, fetch and Playwright work the segment out before they ask.
  const raw = (path: string) => new Promise<number>((resolve, reject) => {
    const { hostname, port, protocol } = new URL(BASE);
    (protocol === 'https:' ? https : http).get({ hostname, port, path }, (res) => { res.resume(); resolve(res.statusCode ?? 0); }).on('error', reject);
  });
  const odd = ['..', '%2e%2e', '...rsc', '%2e%2e.prefetch.rsc', '...rsc.prefetch.rsc', '..rsc', 'x%2f..', 'x%5c..%5c..'].map((end) => `/${FIRST}/teams/${end}`);
  for (const path of [...odd, `/${FIRST}/x/%2e%2e/teams`, '/icon%2Epng', '/robots%2Etxt']) expect([307, 308, 400], path).toContain(await raw(path));
  for (const path of [`/${FIRST}?noredirect=1`, `/${FIRST}/teams`, '/icon.png', '/robots.txt']) expect((await request.get(`${BASE}${path}`)).status(), path).toBe(200);
});

test('the preview image answers with a PNG', async ({ request }) => {
  for (const slug of [FIRST, SECOND]) {
    const res = await request.get(`${BASE}/${slug}/opengraph-image`);
    expect(res.status(), slug).toBe(200);
    expect(res.headers()['content-type'], slug).toBe('image/png');
  }
});

test('moving to another page shows no full-screen loading screen', async ({ page }) => {
  await page.goto(`${BASE}/${FIRST}/teams`);
  await watchForLoaders(page);
  // Start (the rail's logo, or a place in the phone's sheet) is a link to the tournament's home page.
  await page.waitForLoadState('networkidle');
  await (await places(page)).locator(`a[href="/${FIRST}"]`).first().click();
  await page.waitForURL(`${BASE}/${FIRST}`);
  await expectNoShellLoader(page);
});

test('moving to another tournament shows no full-screen loading screen', async ({ page }) => {
  await page.goto(`${BASE}/${FIRST}/teams`);
  await watchForLoaders(page);
  // No page links one tournament to another yet, so the move is the client-side router's own push
  // (the App Router exposes it as window.next.router in production builds too).
  await page.evaluate((path) => {
    const next = (window as unknown as { next?: { router?: { push: (href: string) => void } } }).next;
    if (!next?.router) throw new Error('window.next.router is missing');
    next.router.push(path);
  }, `/${SECOND}/teams`);
  await page.waitForURL(`${BASE}/${SECOND}/teams`);
  // A client-side move keeps the document: the watcher installed above is still there.
  expect(await page.evaluate(() => 'loaders' in window)).toBe(true);
  await expect(page.locator('.site-rail-nav:visible, .site-bar:visible').first()).toBeVisible();
  await expectNoShellLoader(page);
});

/** What a page must not do while it loads: ask Firestore, or report an error React calls a mismatch. */
function watchPage(page: Page) {
  const firestore: string[] = [];
  const errors: string[] = [];
  page.on('request', (r) => {
    if (/firestore\.googleapis\.com|\/google\.firestore/.test(r.url())) firestore.push(r.url());
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && /hydrat|did not match|Minified React error #(418|419|421|422|423|425)/i.test(m.text())) errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  return { firestore, errors };
}

/** The status of an address and every `Location` of its answer: two of them would be one wrong address to a program. */
async function answerOf(request: APIRequestContext, path: string) {
  const res = await request.get(`${BASE}${path}`, { maxRedirects: 0 });
  return [res.status(), ...res.headersArray().filter((h) => h.name.toLowerCase() === 'location').map((h) => h.value)];
}

test('Regulamin arrives whole from the server, and each section and rule has its address', async ({ page, request }) => {
  expect((await request.get(`${BASE}/${FIRST}/rules/no-such-section`)).status()).toBe(404);
  for (const slug of [FIRST, SECOND]) {
    const res = await request.get(`${BASE}/${slug}/rules`);
    expect(res.status(), slug).toBe(200);
    expect(res.headers()['cache-control'] ?? '', `${slug}: cacheable`).toMatch(/s-maxage=/);
    const html = await res.text();
    // The seed tournaments have no rulebook; run it against an imported one to check the rest.
    const section = [...html.matchAll(new RegExp(`href="/${slug}/rules/([^"]+)"`, 'g'))].at(-1)?.[1];
    if (!section) continue;
    // Kept pages: neither the first request nor the next is sent anywhere else.
    for (let i = 0; i < 2; i++) expect(await answerOf(request, `/${slug}/rules/${section}`)).toEqual([200]);
    await page.goto(`${BASE}/${slug}/rules/${section}`);
    await expect(page.locator(`section[id="${section}"] .rl-rules`)).toBeVisible();
    await expect(page.locator(`section[id="${section}"] h2`)).toBeInViewport();
    const rule = [...html.matchAll(/id="rule-([\d.]+)"/g)].at(-1)![1];
    await page.goto(`${BASE}/${slug}/rules?rule=${rule}`);
    await expect(page.locator(`[id="rule-${rule}"]`)).toHaveAttribute('data-lit', '');
    await expect(page.locator(`[id="rule-${rule}"]`)).toBeInViewport();
  }
});

test('Nagrody is a page only where the organizer switched it on', async ({ request }) => {
  for (const slug of [FIRST, SECOND]) {
    const listed = (await (await request.get(`${BASE}/sitemap.xml`)).text()).includes(`/${slug}/prizes<`);
    const res = await request.get(`${BASE}/${slug}/prizes`);
    expect(res.status(), slug).toBe(listed ? 200 : 404);
    // Its teams and players lead to their readable addresses at once, never through an id.
    const links = [...(listed ? await res.text() : '').matchAll(new RegExp(`<a[^>]* href="(/${slug}/teams/[^"]+)"`, 'g'))].map((m) => m[1]);
    const people = [...new Set(links)].filter((x) => x.includes('/players/') || links.indexOf(x) < 3);
    for (const link of people.slice(0, 8)) expect(await answerOf(request, link), link).toEqual([200]);
  }
});

/** The addresses of the matches a page lists, in its order. */
const matchLinks = (html: string, slug: string) => [...html.matchAll(new RegExp(`href="(/${slug}/matches/[^"]+)"`, 'g'))].map((m) => m[1]);

test('the first HTML of a schedule has the matches of its step, shown without a script, and every step answers', async ({ request, browser }) => {
  for (const slug of [FIRST, SECOND]) {
    const res = await request.get(`${BASE}/${slug}/schedule`);
    expect(res.status(), slug).toBe(200);
    expect(res.headers()['cache-control'] ?? '', `${slug}: cacheable`).toMatch(/s-maxage=/);
    const html = await res.text();
    const matches = matchLinks(html, slug);
    expect(matches.length, `${slug}: matches`).toBeGreaterThan(0);
    expect(new Set(matches).size, `${slug}: each match once`).toBe(matches.length);
    const steps = [...new Set([...html.matchAll(new RegExp(`href="(/${slug}/schedule/[^"]+)"`, 'g'))].map((m) => m[1]))];
    expect(steps.length, `${slug}: steps`).toBeGreaterThan(0);
    for (const step of steps) expect((await request.get(`${BASE}${step}`)).status(), step).toBe(200);

    const noScript = await browser.newContext({ javaScriptEnabled: false });
    const page = await noScript.newPage();
    await page.goto(`${BASE}/${slug}/schedule`);
    await expect(page.locator(`a[href="${matches[0]}"]`)).toBeVisible();
    await noScript.close();
  }
});

for (const path of ['teams', 'schedule', 'tables', 'rules', 'privacy']) {
  test(`the ${path} page loads without Firestore, hydration errors or a loading screen, and fits its width`, async ({ page }) => {
    for (const slug of [FIRST, SECOND]) {
      const seen = watchPage(page);
      await page.goto(`${BASE}/${slug}/${path}`);
      await page.waitForLoadState('load');
      await watchForLoaders(page);
      await expectNoShellLoader(page);
      expect(await page.evaluate(() => (window as unknown as { loaders: { page: boolean } }).loaders.page), `${slug}: the page's own loading screen`).toBe(false);
      expect(seen.firestore, slug).toEqual([]);
      expect(seen.errors, slug).toEqual([]);
      const overflow = await page.evaluate(() => [...document.querySelectorAll('main h1:not(.sr-only), main h2, main h3')]
        .filter((el) => {
          // The text itself against the card (or the box) it is in: a name may stand in the card's padding.
          const text = document.createRange();
          text.selectNodeContents(el);
          const box = el.closest('li, button') ?? el;
          return (el as HTMLElement).offsetParent !== null && text.getBoundingClientRect().right > box.getBoundingClientRect().right + 1;
        }).map((el) => el.textContent));
      expect(overflow, `${slug}: text wider than its box`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${slug}: the page is wider than the window`).toBeLessThanOrEqual(0);
    }
  });
}

/** The teams of a tournament in the order Drużyny has them, as the page itself carries them. */
async function teamsOf(request: APIRequestContext, slug: string) {
  const html = (await (await request.get(`${BASE}/${slug}/teams`)).text()).replaceAll('\\"', '"');
  const teams = [...html.matchAll(/"id":"([^"]+)","slug":"([^"]+)","name":"([^"]+)"/g)].map(([, id, own, name]) => ({ id, slug: own, name }))
    .filter((t) => t.slug !== slug);
  expect(teams.length, `${slug}: teams`).toBeGreaterThan(3);
  return teams;
}

test('a team is a page of its own: its address opens it, the keys move to the next one, Escape goes up', async ({ page, request }, info) => {
  const seen = watchPage(page);
  const [first, second] = await teamsOf(request, SECOND);
  await page.goto(`${BASE}/${SECOND}/teams/${first.slug}`);
  const title = page.locator('main h1:visible');
  await expect(title).toHaveText(first.name);
  await page.waitForLoadState('networkidle');
  await expectMarked(page, `/${SECOND}/teams`);
  // A closed series opens in its place, and the address stays. A phone shows one open at a time.
  const closed = page.locator('main .tm-series:not([data-open]) button:visible').first();
  if (info.project.name === 'phone' || (await closed.count())) {
    const series = page.locator('main .tm-series:not([data-open])').filter({ has: page.locator('button.tm-over-all:visible') }).first();
    const at = await series.evaluate((el) => [...el.parentElement!.children].indexOf(el));
    await closed.click();
    await expect(page.locator('main .tm-series').nth(at).locator('.tm-series-games')).toBeVisible();
    await expect(page.locator('main .tm-series[data-open]')).toHaveCount(1);
    expect(page.url()).toBe(`${BASE}/${SECOND}/teams/${first.slug}`);
  }
  await page.locator('main a[href*="/players/"]:visible').first().click();
  await page.waitForURL(`${BASE}/${SECOND}/teams/${first.slug}/players/*`);
  await expect(title).toHaveText(first.name);
  if (info.project.name !== 'phone') {
    await page.keyboard.press('Escape');
    await page.waitForURL(`${BASE}/${SECOND}/teams/${first.slug}`);
    await page.keyboard.press('ArrowRight');
    await page.waitForURL(`${BASE}/${SECOND}/teams/${second.slug}`);
    await expect(title).toHaveText(second.name);
  }
  expect(seen.firestore).toEqual([]);
  expect(seen.errors).toEqual([]);
});

test('a match opens over the page, moves to the next one, and Escape or Back closes it', async ({ page }, info) => {
  const seen = watchPage(page);
  // The second tournament is the finished one: its open step has results.
  const home = `${BASE}/${SECOND}/schedule`;
  await page.goto(home);
  const [first, second] = await page.locator(`main a[href^="/${SECOND}/matches/"]`).evaluateAll((all) => all.map((a) => a.getAttribute('href')!));
  const window_ = page.getByRole('dialog');
  const opener = page.locator(`main a[href="${first}"]`);
  // A click that comes before the page's scripts leaves for the match's own address, where the window is too.
  await page.waitForLoadState('networkidle');
  await opener.click();
  await page.waitForURL(`${BASE}${first}`);
  await expect(window_).toBeVisible();
  await expect(window_.locator('.mx-game').filter({ visible: true }).first()).toBeVisible();
  await expect(opener).toBeAttached();
  if (info.project.name === 'desktop' && second) {
    await page.keyboard.press('ArrowRight');
    await page.waitForURL((url) => url.pathname !== first && url.pathname.includes('/matches/'));
    await expect(window_).toHaveCount(1);
  }
  await page.keyboard.press('Escape');
  await page.waitForURL(home);
  await expect(window_).toHaveCount(0);
  await opener.click();
  await expect(window_).toBeVisible();
  await page.goBack();
  await page.waitForURL(home);
  await expect(window_).toHaveCount(0);
  expect(seen.firestore).toEqual([]);
  expect(seen.errors).toEqual([]);
});

test('nothing under a match moves when it opens or closes, and no page keeps room for a scrollbar it does not have', async ({ page }, info) => {
  const still = () => page.evaluate(() => {
    const at = (s: string) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b ? [b.x, b.y, b.width].map((n) => Math.round(n * 10) / 10) : null; };
    return [at('.site-page'), at('.site-ftabs-strip'), at('main a[href*="/matches/"]'), window.scrollY];
  });
  const room = () => page.evaluate(() => {
    const root = document.documentElement;
    return { scrolls: root.scrollHeight > root.clientHeight, room: window.innerWidth - root.clientWidth };
  });
  for (const height of [300, 6000]) {
    await page.setViewportSize({ width: page.viewportSize()!.width, height });
    await page.goto(`${BASE}/${SECOND}/schedule`);
    await page.waitForLoadState('networkidle');
    const before = await room();
    expect(before.scrolls, `${height}: the page scrolls`).toBe(height === 300);
    // A computer's bar takes its room from a page that scrolls; a page that does not has none.
    expect(before.room > 0, `${height}: room for the bar (${before.room} px)`).toBe(info.project.name === 'desktop' && before.scrolls);
    const places = await still();
    await page.locator(`main a[href^="/${SECOND}/matches/"]`).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await still(), `${height}: with the match open`).toEqual(places);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await still(), `${height}: after it`).toEqual(places);
    expect(await room()).toEqual(before);
  }
});

test("a match's address draws its window over its step, and an unknown match is a 404", async ({ page, request, browser }) => {
  const [first] = matchLinks(await (await request.get(`${BASE}/${FIRST}/schedule`)).text(), FIRST);
  const noScript = await browser.newContext({ javaScriptEnabled: false });
  const plain = await noScript.newPage();
  await plain.goto(`${BASE}${first}`);
  await expect(plain.getByRole('dialog')).toBeVisible();
  await noScript.close();
  await page.goto(`${BASE}${first}`);
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('Escape');
  await page.waitForURL((url) => url.pathname.startsWith(`/${FIRST}/schedule`));
  await expect(page.getByRole('dialog')).toHaveCount(0);
  for (const path of [`/${FIRST}/matches/no-such-match`, `/no-such-tournament/matches/${first.split('/').at(-1)}`]) expect((await request.get(`${BASE}${path}`)).status(), path).toBe(404);
  // On the 404 page no window stands in the way: the keys are the frame's, and Escape stays in the tournament.
  await page.goto(`${BASE}/${FIRST}/matches/no-such-match`);
  await expect(page.locator('.site-nothing')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(await page.locator('[role="dialog"][data-state="open"], [inert]').count()).toBe(0);
  await page.keyboard.press('Escape');
  await page.waitForURL(`${BASE}/${FIRST}/schedule`);
});

test('a day that is not the first of its page shows the page and goes on to its address, and only a whole day is one', async ({ page, request }) => {
  expect((await request.get(`${BASE}/${FIRST}/schedule/2026-06-22zzz`)).status()).toBe(404);
  // In the seed, seed-mmr is the tournament whose captains set the times: its pages are days.
  test.skip(!FIRST.startsWith('seed-'), 'needs a tournament with pages of days');
  const html = await (await request.get(`${BASE}/seed-mmr/schedule`)).text();
  const pages = [...html.matchAll(/href="\/seed-mmr\/schedule\/(\d{4}-\d{2}-\d{2})"/g)].map((m) => m[1]).sort();
  const after = (date: string) => new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10);
  const inside = pages.slice(0, -1).map(after).find((date) => !pages.includes(date))!;
  // No redirect a browser could keep, and none with two addresses in it: the page itself, out of the search engines.
  const res = await request.get(`${BASE}/seed-mmr/schedule/${inside}`, { maxRedirects: 0 });
  expect([res.status(), res.headers()['location']]).toEqual([200, undefined]);
  expect(await res.text()).toContain('<meta name="robots" content="noindex"/>');
  await page.goto(`${BASE}/seed-mmr/schedule/${inside}`);
  await page.waitForURL((url) => url.pathname === '/seed-mmr/schedule' || pages.some((date) => url.pathname === `/seed-mmr/schedule/${date}`));
  // Every answer is stored, so only the season's own days are addresses.
  for (const date of ['1000-01-01', '9999-12-31']) expect((await request.get(`${BASE}/seed-mmr/schedule/${date}`)).status(), date).toBe(404);
});

test("a match's id leads to its address, once", async ({ page, request }) => {
  const [own] = matchLinks(await (await request.get(`${BASE}/${FIRST}/schedule`)).text(), FIRST);
  const locations = (path: string) => answerOf(request, `/${FIRST}${path}`);
  const old = 'AbCdEfGhIjKlMnOpQr12';
  expect(await locations(`/matches/${old}`)).toEqual([307, `/${FIRST}/match/${old}`]);
  expect(await locations(`/match/${old}`)).toEqual([404]);
  // The page of the ids answers with the readable address, the same the first time and the next.
  for (let i = 0; i < 2; i++) expect(await locations(`/match/${own.split('/').at(-1)}`)).toEqual([308, own]);
  // An id that looks like a slug (the seed's) opens the match, and the browser goes on to its address.
  test.skip(FIRST !== 'seed-liga', 'needs an id that is not its slug');
  const id = 'seed-liga-elite-r1-m1';
  const [status, address] = await locations(`/match/${id}`);
  expect([status, await locations(`/matches/${id}`)]).toEqual([308, [200]]);
  await page.goto(`${BASE}/${FIRST}/matches/${id}`);
  await page.waitForURL(`${BASE}${address}`);
  await expect(page.getByRole('dialog')).toHaveCount(1);
  // Closed, it leaves the visitor in the tournament, on the match's step.
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('Escape');
  await page.waitForURL((url) => url.pathname.startsWith(`/${FIRST}/schedule`));
});

test("a match opens over a team's page and a player's panel: the arrows are its own, and Back, Escape and the scroll are the page's", async ({ page, request }, info) => {
  const seen = watchPage(page);
  const [, team] = await teamsOf(request, SECOND);
  const own = `${BASE}/${SECOND}/teams/${team.slug}`;
  const window_ = page.getByRole('dialog');
  const title = page.locator('main h1');
  const closed = async (at: string) => { await page.waitForURL(at); await expect(window_).toHaveCount(0); };
  // The chart of a player is on the page only when their panel is open. The panel's address is read apart: a second visit
  // to one page never gets quiet, because Edge asks for its kept prefetches again and leaves those answers open for 28 s.
  const player = new RegExp(`/${SECOND}/teams/${team.slug}/players/[a-z0-9-]+`).exec(await (await request.get(own)).text())![0];
  for (const [at, link] of [[own, `main .tm-series a[href*="/matches/"]`], [`${BASE}${player}`, 'main .tm-detail[href*="/matches/"]']]) {
    await page.goto(at);
    await page.waitForLoadState('networkidle');
    const opener = page.locator(link).filter({ visible: true }).first();
    await opener.scrollIntoViewIfNeeded();
    const scroll = await page.evaluate(() => window.scrollY);
    await opener.click();
    await page.waitForURL((url) => url.pathname.includes('/matches/'));
    await expect(window_).toBeVisible();
    await expect(title.first()).toHaveText(team.name);
    const first = page.url();
    if (info.project.name === 'desktop') {
      // Terminarz's order leads both ways from somewhere in the season; one of the two is there.
      const way = (await window_.locator('a[data-way="prev"]').count()) ? 'ArrowLeft' : 'ArrowRight';
      await page.keyboard.press(way);
      await page.waitForURL((url) => url.href !== first && url.pathname.includes('/matches/'));
      await expect(title.first()).toHaveText(team.name);
    }
    await page.goBack();
    await closed(at);
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
    await opener.click();
    await page.waitForURL((url) => url.pathname.includes('/matches/'));
    await expect(window_).toBeVisible();
    await page.keyboard.press('Escape');
    await closed(at);
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
    await expect(opener).toBeFocused();
    // The page has its keys again.
    if (info.project.name === 'desktop' && at === own) {
      await page.keyboard.press('ArrowLeft');
      await page.waitForURL((url) => url.pathname.includes('/teams/') && url.href !== own);
    }
  }
  expect(seen.firestore).toEqual([]);
  expect(seen.errors).toEqual([]);
});

test('the live endpoint answers from a cache, and 404 for an unknown tournament, which no cache keeps', async ({ request }) => {
  // The tournament's id is in the page's own data; the seed tournaments' ids are their slugs.
  const res = await request.get(`${BASE}/api/v1/live?tournamentId=no-such`);
  expect(res.status()).toBe(404);
  expect(res.headers()['cache-control']).toBe('no-store');
  if (!FIRST.startsWith('seed-')) return;
  const live = await request.get(`${BASE}/api/v1/live?tournamentId=${FIRST}`);
  expect(live.headers()['cache-control']).toContain('s-maxage=10');
  expect(await live.json()).toHaveProperty('matches');
});

test("a team's id leads to its address, an unknown team or player to 404", async ({ request, page }) => {
  const team = (await teamsOf(request, FIRST)).at(-1)!;
  const to = (path: string) => answerOf(request, `/${FIRST}${path}`);
  const own = `/${FIRST}/teams/${team.slug}`;
  expect(await to(`/teams/${team.slug}`)).toEqual([200]);
  // An id of the old site goes to the page that knows the names; relative, so it works behind any host
  // that forwards to us.
  const [oldTeam, oldPlayer] = ['AbCdEfGhIjKlMnOpQr12', 'ZyXwVuTsRqPoNmLkJi34'];
  expect(await to(`/teams/${oldTeam}`)).toEqual([307, `/${FIRST}/team/${oldTeam}`]);
  expect(await to(`/teams/${oldTeam}/players/${oldPlayer}`)).toEqual([307, `/${FIRST}/team/${oldTeam}/${oldPlayer}`]);
  expect(await to(`/teams?team=${team.id}`)).toEqual([307, `/${FIRST}/team/${team.id}`]);
  // That page answers with the readable address, the same the first time and the next.
  const player = new RegExp(`${own}/players/([a-z0-9-]+)`).exec(await (await request.get(`${BASE}${own}`)).text())![1];
  for (let i = 0; i < 2; i++) {
    expect(await to(`/team/${team.id}`)).toEqual([307, own]);
    expect(await to(`/team/${team.id}?noredirect=1`)).toEqual([307, `${own}?noredirect=1`]);
    expect(await to(`/team/${team.id}/${player}`)).toEqual([307, `${own}/players/${player}`]);
  }
  for (const nobody of [`/team/${oldTeam}`, `/team/${team.id}/${oldPlayer}`]) expect(await to(nobody), nobody).toEqual([404]);
  for (const path of [`/${FIRST}/teams/no-such-team`, `/${FIRST}/teams/${team.slug}/players/no-such-player`, `/${FIRST}/teams/no-such-team/players/x`, `/no-such-tournament/teams/${team.slug}`]) {
    expect((await request.get(`${BASE}${path}`, { maxRedirects: 0 })).status(), path).toBe(404);
  }
  // A client-side move lands there too, and so does an id that looks like a name (the seed's).
  for (const path of [`/teams/${team.id}`, `/teams?team=${team.id}`]) {
    await page.goto(`${BASE}/${FIRST}/schedule`);
    await page.evaluate((href) => (window as unknown as { next: { router: { push: (h: string) => void } } }).next.router.push(href), `/${FIRST}${path}`);
    await page.waitForURL(`${BASE}${own}`);
  }
  await page.goto(`${BASE}/${FIRST}/teams/${team.id}`);
  await page.waitForURL(`${BASE}${own}`);
});

const isPhone = (page: Page) => page.viewportSize()!.width < 1024;
const sheets = (page: Page) => page.locator('dialog.site-sheet[open]');
/** Of two sheets the one over the other: it has the focus. */
const upperSheet = (page: Page) => page.locator('dialog.site-sheet[open]:focus-within');

/** The places of this window: the rail on a computer; on a phone the sheet its bar opens. */
async function places(page: Page) {
  if (!isPhone(page)) return page.locator('.site-rail-nav');
  if ((await sheets(page).count()) === 0) await page.locator('.site-bar-open').click();
  await expect(sheets(page)).toHaveCount(1);
  return sheets(page);
}

/** The place marked as the current one. On a phone the sheet is closed again with Back. */
async function expectMarked(page: Page, href: string | RegExp) {
  await expect((await places(page)).locator('a[aria-current="page"]')).toHaveAttribute('href', href);
  if (!isPhone(page)) return;
  await page.goBack();
  await expect(sheets(page)).toHaveCount(0);
}

test('each place of the frame opens from its address and the rail, is marked, and Back restores it', async ({ page }) => {
  const seen = watchPage(page);
  await page.goto(`${BASE}/${FIRST}/teams`);
  await page.waitForLoadState('networkidle');
  await expectMarked(page, `/${FIRST}/teams`);
  await page.evaluate(() => window.scrollTo(0, 300));
  const before = await page.evaluate(() => window.scrollY);
  const requests: string[] = [];
  page.on('request', (r) => { if (r.resourceType() === 'fetch' || r.resourceType() === 'xhr') requests.push(r.url()); });
  const nav = await places(page);
  await page.waitForLoadState('networkidle');
  requests.length = 0;
  await nav.locator(`a[href="/${FIRST}/schedule"]`).click();
  await page.waitForURL(`${BASE}/${FIRST}/schedule`);
  // A warm move adds nothing of the frame's own: the page was prefetched, the frame asks nothing.
  expect(requests.filter((url) => !url.includes(`/${FIRST}/schedule`)), 'requests of the frame during a move').toEqual([]);
  await expectMarked(page, `/${FIRST}/schedule`);
  // One step back, also from a phone, where the sheet stood between the two pages.
  await page.goBack();
  await page.waitForURL(`${BASE}/${FIRST}/teams`);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before);
  await expectMarked(page, `/${FIRST}/teams`);
  expect(seen.errors).toEqual([]);
});

test('the keys move between the places and open search, which finds a team', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the keys are a computer’s');
  await page.goto(`${BASE}/${FIRST}/teams`);
  await page.waitForLoadState('networkidle');
  // Terminarz is 1 when the organizer's inline logo is Start's (key 0), else 2 (Start is 1).
  await page.keyboard.press((await page.locator('.site-rail .site-wide-logo').count()) ? '1' : '2');
  await page.waitForURL(`${BASE}/${FIRST}/schedule`);
  await page.goBack();
  await page.waitForURL(`${BASE}/${FIRST}/teams`);
  const name = (await page.locator('main h1:visible').first().textContent())?.trim() ?? '';
  await page.keyboard.press('/');
  const search = page.getByRole('dialog', { name: 'Szukaj w turnieju' });
  await expect(search).toBeVisible();
  await search.getByRole('combobox').fill(name.slice(0, 5));
  await expect(search.getByRole('option').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(search).toBeHidden();
});

/** The folder tabs of a page, as addresses. */
const tabsOf = (page: Page) => page.locator('.site-page .site-ftab').evaluateAll((all) => all.map((a) => a.getAttribute('href')).filter((h): h is string => h !== null));

/** Tabela's pages: the tables, its other tabs, and the first group's page. Leaves the page on the tables. */
async function tablesPages(page: Page, slug: string): Promise<string[]> {
  await page.goto(`${BASE}/${slug}/tables`);
  const groups = await page.locator(`main a[href^="/${slug}/tables/"]`).evaluateAll((all) => all.slice(0, 1).map((a) => a.getAttribute('href')!));
  return [...new Set([`/${slug}/tables`, ...await tabsOf(page), ...groups])];
}

test('the old addresses of the tables and the playoffs lead to Tabela, each with one Location header', async ({ request }) => {
  for (const slug of [FIRST, SECOND]) {
    const html = await (await request.get(`${BASE}/${slug}/tables`)).text();
    const group = new RegExp(`href="/${slug}/tables/([^"]+)"`).exec(html)?.[1];
    const to = async (path: string) => {
      const res = await request.get(`${BASE}/${slug}${path}`, { maxRedirects: 0 });
      expect(res.status(), path).toBe(307);
      const names = res.headersArray().filter((h) => h.name.toLowerCase() === 'location').map((h) => h.value);
      expect(names, `${slug}${path}: one address`).toHaveLength(1);
      expect(names[0], `${slug}${path}: relative, so it works behind any host`).toMatch(new RegExp(`^/${slug}/(tables|bracket|lan|swiss)(/|$)`));
      expect((await request.get(`${BASE}${names[0]}`)).status(), `${slug}${path}: ${names[0]}`).toBe(200);
      return names[0];
    };
    expect(await to('/groups')).toBe(`/${slug}/tables`);
    expect(await to('/divisions')).toBe(`/${slug}/tables`);
    await to('/playoffs');
    // A group's old address is by its id, which every page may still get by; its new one is a name.
    if (group) expect(await to(`/divisions/${group}`)).toBe(`/${slug}/tables/${group}`);
  }
  for (const path of ['/groups', '/divisions/x', '/playoffs', '/tables', '/bracket']) expect((await request.get(`${BASE}/no-such-tournament${path}`, { maxRedirects: 0 })).status(), path).toBe(404);
  expect((await request.get(`${BASE}/${FIRST}/tables/no-such-group`)).status()).toBe(404);
});

test("Tabela's pages are whole without a script, mark its place, and a match opens over them", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const noScript = await browser.newContext({ javaScriptEnabled: false });
  const plain = await noScript.newPage();
  for (const slug of [FIRST, SECOND]) {
    for (const path of await tablesPages(page, slug)) {
      const seen = watchPage(page);
      await page.goto(`${BASE}${path}`);
      await page.waitForLoadState('networkidle');
      await expectMarked(page, new RegExp(`^/${slug}/(tables|bracket|swiss|lan)$`));
      const window = page.viewportSize()!;
      // Also in a large window, which zooms the page: whatever reaches into its margin must not be zoomed with it.
      for (const size of [window, { width: 2300, height: 1300 }, { width: 2560, height: 1440 }, window]) {
        await page.setViewportSize(size);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path}: wider than a window of ${size.width}`).toBeLessThanOrEqual(0);
      }
      await plain.goto(`${BASE}${path}`);
      // The same boxes and rows, at the same places, as the server wrote them. A phone's bracket opens on the round being
      // played, by a script of a line: its places are those in the pane, wherever it stands.
      const drawn = (p: Page) => p.evaluate(() => [...document.querySelectorAll('.mb, .st-row')].map((el) => { const b = el.getBoundingClientRect(); return [b.x + (el.closest('.pg')?.scrollLeft ?? 0), b.y, b.width].map(Math.round).join(); }));
      await plain.setViewportSize(page.viewportSize()!);
      expect(await drawn(page), `${path}: a script moves nothing`).toEqual(await drawn(plain));
      const match = page.locator(`main a[href^="/${slug}/matches/"]`).filter({ visible: true }).first();
      if (await match.count()) {
        await match.click();
        await page.waitForURL(/\/matches\//);
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.goBack();
        await page.waitForURL(`${BASE}${path}`);
        await expect(page.getByRole('dialog')).toHaveCount(0);
      }
      expect([seen.firestore, seen.errors], path).toEqual([[], []]);
    }
  }
  await noScript.close();
});

/** Where the frame's fixed parts stand on a page: every rail icon (a computer) or the bar's parts (a phone), and the first folder tab where the page has tabs. */
const framePositions = (page: Page) => page.evaluate(() => {
  const at = (el: Element) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((n) => Math.round(n * 10) / 10).join(','); };
  const out: Record<string, string> = {};
  for (const el of document.querySelectorAll('.site-rail [data-rail-icon], .site-bar, .site-bar-open, .site-bar-icon, .site-bar-up')) {
    if (el.getBoundingClientRect().width > 0) out[el.getAttribute('data-rail-icon') ?? el.classList[0]] = at(el);
  }
  // The current tab stands a little higher than its neighbours: the row's left edge (a long row is scrolled to the current one), the current one's top.
  const [row, current] = ['.site-page .site-ftabs-strip', '.site-page .site-ftab[aria-current="page"]'].map((s) => document.querySelector(s));
  // The column is centred in what the scrollbar leaves, and only a page that scrolls has one: measured as if no page had.
  const bar = window.innerWidth - document.documentElement.clientWidth;
  const x = (el: Element) => Math.round((el.getBoundingClientRect().x + (window.innerWidth >= 1024 ? bar / 2 : 0)) * 10) / 10;
  return { parts: out, firstTab: row && current ? `${x(row)},${at(current).split(',')[1]}` : null };
});

/**
 * The measured places (WP-09b): the first folder tab at 173.4, 16.1 at 1920×1080 is the prototype's
 * place on a page without a scrollbar (it kept 15 px for one until 2026-12-29); the rail's slots are 48 px at 12 px from the left, under the large-window zoom (1.15 at
 * 1920, 1.45 at 3440, where Terminarz has the wide column of its three columns of days). The seed tournaments have no inline logo and no optional places.
 */
const PINNED: Record<number, Record<string, string>> = {
  1920: {
    firstTab: '173.4,16.1', start: '13.8,16.1', schedule: '13.8,95.4', tables: '13.8,157.5', teams: '13.8,219.6', stats: '13.8,281.7',
    search: '13.8,945.5', account: '13.8,1007.6',
  },
  3440: {
    firstTab: '246.8,20.3', start: '17.4,20.3', schedule: '17.4,120.3', tables: '17.4,198.6', teams: '17.4,276.9', stats: '17.4,355.2',
    search: '17.4,1270.4', account: '17.4,1348.7',
  },
  390: { firstTab: '16,10', 'site-bar': '0,784', 'site-bar-open': '0,785', 'site-bar-icon': '18,803.5' },
};

test('the rail and the folder tabs stand at the same pixel on every page of the frame', async ({ page }, info) => {
  const sizes = info.project.name === 'phone' ? [{ width: 390, height: 844 }] : [{ width: 1920, height: 1080 }, { width: 3440, height: 1440 }];
  for (const size of sizes) {
    await page.setViewportSize(size);
    // Every place of the frame, and every step of Terminarz: its tabs are the band the tabbed sections share.
    await page.goto(`${BASE}/${FIRST}/schedule`);
    const steps = await tabsOf(page);
    // Tabela with its own tabs, and a group's page, which keeps the tab of the tables.
    const tables = await tablesPages(page, FIRST);
    const seen: Awaited<ReturnType<typeof framePositions>>[] = [];
    // Statystyki has two rows of tabs: the upper one is the band.
    const stats = ['', '/records', '/elo', '/dotadle'].map((path) => `/${FIRST}/stats${path}`);
    for (const place of [`/${FIRST}/teams`, ...steps, ...tables, ...stats]) {
      await page.goto(`${BASE}${place}`);
      await page.waitForLoadState('load');
      await page.evaluate(() => document.fonts.ready);
      seen.push(await framePositions(page));
    }
    expect(Object.keys(seen[0].parts).length, `${size.width}: measured parts`).toBeGreaterThan(3);
    for (const { parts } of seen) expect(parts, `${size.width}×${size.height}`).toEqual(seen[0].parts);
    // And where they stand, so that the pages cannot move together unnoticed (x,y before the size).
    const { firstTab, ...pinned } = PINNED[size.width];
    for (const [part, at] of Object.entries(pinned)) expect(seen[0].parts[part]?.split(',').slice(0, 2).join(','), `${size.width}: ${part}`).toBe(at);
    expect(new Set(seen.map((s) => s.firstTab).filter(Boolean)), `${size.width}: the first tab`).toEqual(new Set([firstTab]));
  }
});

// -- The phone's navigation (WP-09h) ----------------------------------------------------------------

/** What a finger can press in the bar, the open sheet and a page's own parts, where it is smaller than 44 px. */
const smallTargets = (page: Page) => page.evaluate(() => {
  // The upper one of two sheets has the focus; their order in the page says nothing.
  const sheet = document.querySelector('dialog[open]:focus-within') ?? document.querySelector('dialog[open]');
  const all = [...(sheet ?? document).querySelectorAll('a, button')].filter((el) => {
    const b = el.getBoundingClientRect();
    return b.width > 1 && b.height > 1 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]');
  });
  return all.filter((el) => {
    // The box, grown by what the element draws around itself for the finger.
    const box = el.getBoundingClientRect();
    const grown = getComputedStyle(el, '::after');
    const more = (side: string) => (grown.content !== 'none' && grown.position === 'absolute' ? Math.max(0, -parseFloat(grown.getPropertyValue(side)) || 0) : 0);
    return box.width + more('left') + more('right') < 43.5 || box.height + more('top') + more('bottom') < 43.5;
  }).map((el) => `${el.className} ${el.textContent?.trim().slice(0, 20)}`);
});

/** A finger that goes down (or up) the screen from a point, or `aside`, as the browser's own touch events. */
async function pull(page: Page, from: { x: number; y: number }, by: number, aside = 0) {
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (let i = 1; i <= 10; i++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (aside * i) / 10, y: from.y + (by * i) / 10 }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await touch.detach();
}

test('on a phone the sheet has every place, on every page of the frame, and Back closes it first', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'phone', 'a computer has the rail');
  test.setTimeout(120_000);
  const seen = watchPage(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const [team] = await teamsOf(request, FIRST);
  const html = await (await request.get(`${BASE}/${FIRST}/teams/${team.slug}`)).text();
  const player = new RegExp(`/${FIRST}/teams/${team.slug}/players/[a-z0-9-]+`).exec(html)![0];
  const guest = [...new Set([...html.matchAll(/<a [^>]*data-rail-row="[^"]+"[^>]*>/g)].map(([a]) => /href="([^"]+)"/.exec(a)![1]))];
  expect(guest.length, 'the rail’s places').toBeGreaterThanOrEqual(5);
  const pages: [string, string | null][] = [['teams', 'teams'], [`teams/${team.slug}`, 'teams'], [player.slice(FIRST.length + 2), 'teams'], ['schedule', 'schedule'], ['rules', null], ['privacy', null]];
  for (const [path, mark] of pages) {
    const at = `${BASE}/${FIRST}/${path}`;
    await page.goto(at);
    await page.waitForLoadState('networkidle');
    expect(await smallTargets(page), `${path}: small targets on the page`).toEqual([]);
    const sheet = await places(page);
    expect([...new Set(await sheet.locator('a').evaluateAll((all) => all.map((a) => a.getAttribute('href')!)))].sort(), path).toEqual([...guest].sort());
    const current = sheet.locator('.site-tile[aria-current="page"]');
    if (mark) await expect(current).toHaveAttribute('href', `/${FIRST}/${mark}`);
    else await expect(current).toHaveCount(0);
    expect(await smallTargets(page), `${path}: small targets in the sheet`).toEqual([]);
    // Everything is on the screen: nothing to scroll at this size.
    expect(await sheet.locator('.site-sheet-body').evaluate((el) => el.scrollHeight - el.clientHeight), path).toBeLessThanOrEqual(0);
    // The account stands over it; Back takes one after the other, and then leaves the page.
    await sheet.locator('.site-sheet-account').click();
    await expect(sheets(page)).toHaveCount(2);
    expect(await smallTargets(page), `${path}: small targets in the account`).toEqual([]);
    await page.goBack();
    await expect(sheets(page)).toHaveCount(1);
    await page.goBack();
    await expect(sheets(page)).toHaveCount(0);
    expect(page.url()).toBe(at);
  }
  expect(seen.errors).toEqual([]);
});

test('a finger has 44 px on a phone held upright and on its side, on Nagrody too', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger');
  test.setTimeout(120_000);
  const [team] = await teamsOf(request, FIRST);
  // Any tournament whose organizer switched the prizes on.
  const prizes = /<loc>[^<]*?(\/[^/<]+\/prizes)<\/loc>/.exec(await (await request.get(`${BASE}/sitemap.xml`)).text())?.[1];
  if (FIRST.startsWith('seed-')) expect(prizes, 'the seed has prizes').toBeTruthy();
  const [match] = matchLinks(await (await request.get(`${BASE}/${FIRST}/schedule`)).text(), FIRST);
  const pages = [...['schedule', 'teams', `teams/${team.slug}`, 'rules', 'privacy'].map((path) => `/${FIRST}/${path}`), match, ...(prizes ? [prizes] : [])];
  for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    for (const path of pages) {
      const at = `${path} at ${size.width}`;
      await page.goto(`${BASE}${path}`);
      await page.waitForLoadState('networkidle');
      expect(await smallTargets(page), `${at}: small targets`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${at}: wider than the window`).toBeLessThanOrEqual(0);
    }
    await (await places(page)).locator('.site-sheet-account').click();
    await expect(sheets(page)).toHaveCount(2);
    expect(await smallTargets(page), `the account at ${size.width}`).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(sheets(page)).toHaveCount(1);
    expect(await smallTargets(page), `the sheet of places at ${size.width}`).toEqual([]);
  }
});

test("on a phone Tabela's pages end above the bar, which names them, their targets are a finger wide, and a wide table scrolls alone", async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone');
  test.setTimeout(150_000);
  for (const slug of [FIRST, SECOND]) {
    const pages = await tablesPages(page, slug);
    for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) for (const path of pages) {
      const at = `${path} at ${size.width}`;
      const seen = watchPage(page);
      await page.setViewportSize(size);
      await page.goto(`${BASE}${path}`);
      await page.waitForLoadState('networkidle');
      // The crests of the teams that can still come are smaller in a tree, whose cards have no room for more; a list has it.
      const tree = size.width >= 640;
      expect((await smallTargets(page)).filter((x) => !(tree && x.startsWith('mb-cand'))), `${at}: small targets`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${at}: wider than the window`).toBeLessThanOrEqual(0);
      const [tab, group] = [page.locator('.site-page .site-ftab[aria-current="page"]'), path.split('/').length > 3];
      const word = await page.locator('.site-bar-words').innerText();
      expect(word, `${at}: the bar`).toMatch(/^(Tabela|Drabinka)/);
      if (!group && await tab.count()) expect(word.toLowerCase(), `${at}: the bar`).toContain((await tab.innerText()).trim().toLowerCase());
      // Scrolled to its end, the last row or box stands above the bar; what scrolls in a pane of its own is cut by the pane.
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const under = await page.evaluate(() => {
        const bar = document.querySelector('.site-bar')!.getBoundingClientRect().top;
        // A bracket's pane, or the rounds side by side (a longer round beside the one shown is out of the window).
        const cut = (el: Element) => { const pane = el.closest('.bk, .pg'); return pane && getComputedStyle(pane).overflowY !== 'visible' ? pane.getBoundingClientRect().bottom : Infinity; };
        return Math.max(...[...document.querySelectorAll('.mb, .st-row, .xb')].map((el) => Math.min(el.getBoundingClientRect().bottom, cut(el)) - bar));
      });
      const hidden = await page.evaluate(() => [...document.querySelectorAll('.pg .mb')].filter((el) => {
        const [b, pane] = [el.getBoundingClientRect(), el.closest('.pg')!.getBoundingClientRect()];
        return b.right > pane.left + 1 && b.left < pane.right - 1 && b.bottom > pane.bottom + 1;
      }).length);
      expect(hidden, `${at}: boxes of the round shown that its pane cuts off`).toBe(0);
      expect(under, `${at}: its end under the bar`).toBeLessThanOrEqual(0);
      // "Kto z kim" scrolls under a finger that moves sideways; the page, the bar and the address stay.
      const wide = page.locator('.xb-scroll');
      if (await wide.count() && await wide.evaluate((el) => el.scrollWidth - el.clientWidth) > 40) {
        await wide.scrollIntoViewIfNeeded();
        const box = (await wide.boundingBox())!;
        await pull(page, { x: size.width - 60, y: box.y + Math.min(box.height, 120) / 2 }, 0, -150);
        await expect.poll(() => wide.evaluate((el) => el.scrollLeft), `${at}: the crossbox`).toBeGreaterThan(20);
        await expect(sheets(page)).toHaveCount(0);
      }
      expect(page.url(), at).toBe(`${BASE}${path}`);
      expect(seen.errors, at).toEqual([]);
    }
  }
});

test('on a phone search from the sheet leads to Tabela, one Back from the page it was opened on', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone’s sheet');
  await page.goto(`${BASE}/${SECOND}/schedule`);
  await page.waitForLoadState('networkidle');
  await (await places(page)).locator('.site-sheet-search').click();
  const search = page.getByRole('dialog', { name: 'Szukaj w turnieju' });
  await search.getByRole('combobox').fill('tabela');
  await search.getByRole('option').first().click();
  await page.waitForURL(`${BASE}/${SECOND}/tables`);
  await expect(sheets(page)).toHaveCount(0);
  await page.goBack();
  await page.waitForURL(`${BASE}/${SECOND}/schedule`);
});

test('on a phone the account over the places is closed alone, by Escape and by a finger, and its list scrolls', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone’s sheets');
  const home = `${BASE}/${FIRST}/teams`;
  await page.goto(home);
  await page.waitForLoadState('networkidle');
  const account = page.locator('.site-sheet-account');
  const openAccount = async () => { await account.click(); await expect(sheets(page)).toHaveCount(2); await page.waitForTimeout(400); };
  await places(page);
  await openAccount();
  await page.keyboard.press('Escape');
  await expect(sheets(page)).toHaveCount(1);
  await expect(account).toBeFocused();
  // A list longer than the screen, as many notifications are.
  await openAccount();
  const upper = upperSheet(page).locator('.site-sheet-body');
  await upper.evaluate((el) => { const long = document.createElement('div'); long.style.height = '2000px'; el.append(long); el.scrollTop = 300; });
  const { width, height } = page.viewportSize()!;
  await pull(page, { x: width / 2, y: height / 2 }, 200);
  await page.waitForTimeout(400);
  await expect(sheets(page)).toHaveCount(2);
  expect(await upper.evaluate((el) => el.scrollTop), 'the list scrolled under the finger').toBeLessThan(200);
  await upper.evaluate((el) => { el.scrollTop = 0; });
  await pull(page, { x: width / 2, y: height / 2 }, 200);
  await expect(sheets(page)).toHaveCount(1);
  await expect(account).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sheets(page)).toHaveCount(0);
  await expect(page.locator('.site-bar-open')).toBeFocused();
  expect(page.url()).toBe(home);
});

test('on a phone nothing moves when the browser adds how long the sign-ups last', async ({ page }, info) => {
  const slug = process.env.SHELL_SIGNUPS;
  test.skip(info.project.name !== 'phone', 'a phone');
  if (process.env.CI) expect(slug, 'CI seeds a tournament whose sign-ups are open and names it').toBeTruthy();
  test.skip(!slug, 'needs SHELL_SIGNUPS, a tournament whose sign-ups are open');
  await page.addInitScript(() => {
    const w = window as unknown as { shift: number };
    w.shift = 0;
    new PerformanceObserver((list) => { for (const e of list.getEntries()) w.shift += (e as unknown as { value: number }).value; }).observe({ type: 'layout-shift', buffered: true });
  });
  // The page is painted well before its scripts have run.
  await page.route(/\.js(\?|$)/, async (route) => { await new Promise((r) => { setTimeout(r, 600); }); await route.continue(); });
  for (const width of [360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${BASE}/${slug}/teams`);
    await expect(page.locator('.tm-signups-left')).toHaveText(/^· (za \d+ |\d+:)/);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as unknown as { shift: number }).shift), `at ${width}`).toBe(0);
  }
});

test('on a phone the sheet opens with a swipe up, is dragged down to close, and leaves no step in the history', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger');
  await page.goto(`${BASE}/${FIRST}/schedule`);
  await page.waitForLoadState('networkidle');
  await page.goto(`${BASE}/${FIRST}/teams`);
  await page.waitForLoadState('networkidle');
  const { width, height } = page.viewportSize()!;
  const foot = { x: width / 2, y: height - 30 };
  await pull(page, foot, -120);
  await expect(sheets(page)).toHaveCount(1);
  const grip = async () => { const b = (await page.locator('.site-sheet-grip').last().boundingBox())!; return { x: width / 2, y: b.y + 12 }; };
  // Not far enough: it springs back.
  await page.waitForTimeout(400);
  await pull(page, await grip(), 20);
  await page.waitForTimeout(300);
  await expect(sheets(page)).toHaveCount(1);
  await pull(page, await grip(), 220);
  await expect(sheets(page)).toHaveCount(0);
  // Closed by the scrim and by Escape as well; then one Back is the page before.
  for (const close of [() => page.mouse.click(width / 2, 20), () => page.keyboard.press('Escape')]) {
    await places(page);
    await page.waitForTimeout(300);
    await close();
    await expect(sheets(page)).toHaveCount(0);
    await expect(page.locator('.site-bar-open')).toBeFocused();
  }
  await page.waitForTimeout(100);
  await page.goBack();
  await page.waitForURL(`${BASE}/${FIRST}/schedule`);
});

test('on a phone search opens from the sheet, and what it finds is one Back from the page it was opened on', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone’s sheet');
  const team = (await teamsOf(request, FIRST)).at(-1)!;
  await page.goto(`${BASE}/${FIRST}/schedule`);
  await page.waitForLoadState('networkidle');
  await (await places(page)).locator('.site-sheet-search').click();
  const search = page.getByRole('dialog', { name: 'Szukaj w turnieju' });
  await expect(search).toBeVisible();
  await page.goBack();
  await expect(search).toBeHidden();
  await expect(sheets(page)).toHaveCount(1);
  await sheets(page).locator('.site-sheet-search').click();
  await search.getByRole('combobox').fill(team.name);
  await search.getByRole('option').first().click();
  await page.waitForURL(`${BASE}/${FIRST}/teams/${team.slug}`);
  await expect(sheets(page)).toHaveCount(0);
  await page.goBack();
  await page.waitForURL(`${BASE}/${FIRST}/schedule`);
  await expect(sheets(page)).toHaveCount(0);
  // So is a page the account's sheet leads to, over the sheet of places.
  await (await places(page)).locator('.site-sheet-account').click();
  await upperSheet(page).getByRole('link', { name: 'Prywatność' }).click();
  await page.waitForURL(`${BASE}/${FIRST}/privacy`);
  await expect(sheets(page)).toHaveCount(0);
  await page.goBack();
  await page.waitForURL(`${BASE}/${FIRST}/schedule`);
});

test('on a phone the live match stands in the bar, opens its window, and the window is dragged down to close', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone' || !FIRST.startsWith('seed-'), 'a phone, and the seed’s match day');
  const home = `${BASE}/seed-mmr/teams`;
  await page.goto(home);
  await page.waitForLoadState('networkidle');
  const live = page.locator('.site-bar a.site-live');
  await expect(live).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
  const window_ = page.getByRole('dialog');
  await live.click();
  await page.waitForURL(`${BASE}/seed-mmr/matches/*`);
  await expect(window_).toBeVisible();
  expect(await smallTargets(page), 'in the match window').toEqual([]);
  await page.goBack();
  await page.waitForURL(home);
  await expect(window_).toHaveCount(0);
  await live.click();
  await expect(window_).toBeVisible();
  await page.waitForTimeout(400);
  const { width } = page.viewportSize()!;
  await pull(page, { x: width / 3, y: 70 }, 260);
  await page.waitForURL(home);
  await expect(window_).toHaveCount(0);
});

test('on a phone the bar has the next match, in the room the server’s page kept for it', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'phone' || !FIRST.startsWith('seed-'), 'a phone, and the seed’s matches to come');
  const home = `${BASE}/seed-liga/teams`;
  const stands = (of: Page) => of.evaluate(() => ['.site-bar-up', '.site-soon'].map((q) => { const b = document.querySelector(q)!.getBoundingClientRect(); return [b.x, b.width]; }));
  // The page as the server sent it: the room, and no word of the clock's.
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: page.viewportSize()! });
  await plain.goto(home);
  await expect(plain.locator('.site-soon')).toHaveText('');
  const kept = await stands(plain);
  await plain.close();
  await page.goto(home);
  const next = page.locator('.site-bar a.site-soon');
  await expect(next).toHaveAccessibleName(/^Następny mecz, .+ – .+, .+ \d{1,2}:\d{2}$/);
  expect(await stands(page)).toEqual(kept);
  await next.click();
  await page.waitForURL(`${BASE}/seed-liga/matches/*`);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await page.waitForURL(home);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('on a phone a sideways swipe goes to the next team, but not over a sheet or a row that scrolls', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger');
  const [first, second] = await teamsOf(request, SECOND);
  const swipe = async (y: number) => {
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y }] });
    for (let x = 270; x >= 120; x -= 30) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.detach();
    await page.waitForTimeout(500);
  };
  const own = `${BASE}/${SECOND}/teams/${first.slug}`;
  await page.goto(own);
  await page.waitForLoadState('networkidle');
  const row = (await page.locator('.tm-row-band').boundingBox())!;
  await swipe(row.y + row.height / 2);
  expect(page.url(), 'over the row of teams').toBe(own);
  await places(page);
  await swipe(page.viewportSize()!.height - 200);
  expect(page.url(), 'over the sheet').toBe(own);
  await page.goBack();
  await expect(sheets(page)).toHaveCount(0);
  await swipe(400);
  await page.waitForURL(`${BASE}/${SECOND}/teams/${second.slug}`);
});
