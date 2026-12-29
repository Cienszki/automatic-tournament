// Flow 1 of the new platform (ROADMAP WP-08, WP-09a and WP-09b, TEST_STRATEGY.md): the teams page and
// the schedule of a tournament arrive complete from the server in the frame (the rail, the phone's
// bars), each place's address opens it, the rail marks it and Back restores it, old home addresses go
// to the place that replaces them, the match dialog opens and shows its games, a team and a player
// open at their own addresses and a team's id leads to its address, the keys move between teams, an
// unknown slug, team or match is a 404, moving between pages and tournaments shows no full-screen loading screen, no page asks Firestore or
// reports a hydration error, and the preview image answers. Read-only. Settings and how to run it:
// shell.config.ts.

import fs from 'node:fs';
import path from 'node:path';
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
    expect(html, `${slug}: the phone's bars`).toMatch(/<header class="site-top">/);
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
  // Start (the rail's logo, or the phone's top bar) is a link to the tournament's home page.
  await page.locator(`a[href="/${FIRST}"]:visible`).first().click();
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
  await expect(page.locator('.site-rail-nav:visible, .site-topbar:visible').first()).toBeVisible();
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

/** The match dialog's name (messages/pl.json, matchDialog.title). */
const MATCH_DIALOG = 'Szczegóły meczu';

const matchIdOf = (html: string) => /data-match="([^"]+)"/.exec(html)?.[1];

test('the first HTML of a schedule has every match, and shows the open round without a script', async ({ request, browser }) => {
  for (const slug of [FIRST, SECOND]) {
    const res = await request.get(`${BASE}/${slug}/schedule`);
    expect(res.status(), slug).toBe(200);
    expect(res.headers()['cache-control'] ?? '', `${slug}: cacheable`).toMatch(/s-maxage=/);
    const html = await res.text();
    const cards = html.match(/data-match="[^"]+"/g) ?? [];
    expect(cards.length, `${slug}: matches`).toBeGreaterThan(5);
    expect(new Set(cards).size, `${slug}: each match once`).toBe(cards.length);
    expect(html, `${slug}: a score`).toContain('data-score');

    const noScript = await browser.newContext({ javaScriptEnabled: false });
    const page = await noScript.newPage();
    await page.goto(`${BASE}/${slug}/schedule`);
    await expect(page.locator('[data-match]:visible').first()).toBeVisible();
    await noScript.close();
  }
});

for (const path of ['teams', 'schedule']) {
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
      const overflow = await page.evaluate(() => [...document.querySelectorAll('main h1:not(.sr-only), main h2, main h3, main button[data-match]')]
        .filter((el) => {
          // The text itself against the card (or the box) it is in: a name may stand in the card's padding.
          const text = document.createRange();
          text.selectNodeContents(el);
          const box = el.closest('li, button') ?? el;
          return (el as HTMLElement).offsetParent !== null && text.getBoundingClientRect().right > box.getBoundingClientRect().right + 1;
        }).map((el) => el.textContent));
      expect(overflow, `${slug}: text wider than its box`).toEqual([]);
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
  await expect(places(page).locator('a[aria-current="page"]')).toHaveAttribute('href', `/${SECOND}/teams`);
  await page.waitForLoadState('networkidle');
  // A closed series opens in its place, and the address stays. A phone shows one open at a time.
  const closed = page.locator('main .tm-series button:visible').first();
  if (info.project.name === 'phone' || (await closed.count())) {
    const series = page.locator('main .tm-series').filter({ has: page.locator('button.tm-over-all:visible') }).first();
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

test('the match dialog opens with the games of the match and closes again', async ({ page }) => {
  const seen = watchPage(page);
  // The second tournament is the finished one: its open round has results.
  await page.goto(`${BASE}/${SECOND}/schedule`);
  // A calendar keeps columns out of sight beside the visible ones, so the card is picked by where it is.
  const id = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-match]')].find((el) => {
    const box = el.getBoundingClientRect();
    return el.querySelector('[data-score]') && el.offsetParent !== null && box.left >= 0 && box.right <= window.innerWidth;
  })?.dataset.match);
  const answers: number[] = [];
  page.on('response', (r) => { if (r.url().includes('/api/v1/matches/detail')) answers.push(r.status()); });
  // A click that comes before the page's scripts does nothing.
  await expect(async () => {
    await page.locator(`[data-match="${id}"]`).click({ timeout: 1000 });
    await expect(page.locator('dialog[open]')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  const dialog = page.locator('dialog[open]');
  await expect(dialog.locator('[data-game="1"]')).toBeVisible();
  expect(answers).toEqual([200]);
  expect(await dialog.locator('[data-game]').count()).toBeGreaterThan(1);
  // Closed from its button or with Escape, it gives the focus back to the card that opened it.
  const opener = page.locator(`[data-match="${id}"]`);
  await dialog.getByRole('button').first().click();
  await expect(dialog).toHaveCount(0);
  // The element itself is gone only after its close event: wait for it, as a person would see it go.
  await expect(page.locator(`dialog[aria-label="${MATCH_DIALOG}"]`)).toHaveCount(0);
  await expect(opener).toBeFocused();
  await opener.press('Enter');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(`dialog[aria-label="${MATCH_DIALOG}"]`)).toHaveCount(0);
  await expect(opener).toBeFocused();
  expect(seen.firestore).toEqual([]);
  expect(seen.errors).toEqual([]);
});

test('the match endpoint answers 404 for a match of another tournament, and no cache keeps it', async ({ request }) => {
  const [first, second] = await Promise.all([FIRST, SECOND].map(async (slug) => (await request.get(`${BASE}/${slug}/schedule`)).text()));
  // The seed tournaments' ids are their slugs.
  const other = await request.get(`${BASE}/api/v1/matches/detail?tournamentId=${FIRST}&matchId=${matchIdOf(second)}`);
  expect(other.status()).toBe(404);
  expect(other.headers()['cache-control']).toBe('no-store');
  expect((await request.get(`${BASE}/api/v1/matches/detail?tournamentId=no-such&matchId=${matchIdOf(first)}`)).status()).toBe(404);
});

test("a team's id leads to its address, an unknown team or player to 404", async ({ request, page }) => {
  const team = (await teamsOf(request, FIRST)).at(-1)!;
  const to = async (path: string) => {
    const res = await request.get(`${BASE}/${FIRST}${path}`, { maxRedirects: 0 });
    // Every Location header: two of them would be one wrong address to a program (Node's fetch joins them).
    return [res.status(), ...res.headersArray().filter((h) => h.name.toLowerCase() === 'location').map((h) => h.value)];
  };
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

/** The frame's navigation of this window: the rail on a computer, the tab bar on a phone. */
const places = (page: Page) => page.locator('.site-rail-nav:visible, .site-tabbar-in:visible').first();

test('each place of the frame opens from its address and the rail, is marked, and Back restores it', async ({ page }) => {
  const seen = watchPage(page);
  await page.goto(`${BASE}/${FIRST}/teams`);
  await expect(places(page).locator('a[aria-current="page"]')).toHaveAttribute('href', `/${FIRST}/teams`);
  await page.evaluate(() => window.scrollTo(0, 300));
  const before = await page.evaluate(() => window.scrollY);
  const requests: string[] = [];
  page.on('request', (r) => { if (r.resourceType() === 'fetch' || r.resourceType() === 'xhr') requests.push(r.url()); });
  await page.waitForLoadState('networkidle');
  requests.length = 0;
  await places(page).locator(`a[href="/${FIRST}/schedule"]`).click();
  await page.waitForURL(`${BASE}/${FIRST}/schedule`);
  await expect(places(page).locator('a[aria-current="page"]')).toHaveAttribute('href', `/${FIRST}/schedule`);
  // A warm move adds nothing of the frame's own: the page was prefetched, the frame asks nothing.
  expect(requests.filter((url) => !url.includes(`/${FIRST}/schedule`)), 'requests of the frame during a move').toEqual([]);
  await page.goBack();
  await page.waitForURL(`${BASE}/${FIRST}/teams`);
  await expect(places(page).locator('a[aria-current="page"]')).toHaveAttribute('href', `/${FIRST}/teams`);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before);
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

test("an old address of the one-page home goes to the place that replaces it", async ({ request }) => {
  const to = async (path: string) => {
    const res = await request.get(`${BASE}${path}`, { maxRedirects: 0 });
    return [res.status(), res.headers()['location'] ?? null];
  };
  // Relative, so it works behind any host that forwards to us.
  expect(await to(`/${FIRST}?view=teams`)).toEqual([307, `/${FIRST}/teams`]);
  expect(await to(`/${FIRST}?view=teams&team=x`)).toEqual([307, `/${FIRST}/team/x`]);
  expect(await to(`/${FIRST}?view=schedule`)).toEqual([307, `/${FIRST}/schedule`]);
  // The places not built yet stay on the home page's section.
  for (const view of ['groups', 'playoffs', 'stats', 'cards']) expect((await to(`/${FIRST}?view=${view}`))[0], view).toBe(200);
});

/**
 * Where the frame's fixed parts stand on a page: every rail icon (a computer) or tab bar item (a
 * phone), and the first folder tab of the band as a tabbed section draws it (the fixture written by
 * src/features/site/components/folder-band.test.tsx, put at the top of the page: no moved page has
 * tabs yet, and its place comes from the frame's CSS alone).
 */
async function framePositions(page: Page) {
  const band = fs.readFileSync(path.join(__dirname, 'fixtures', 'folder-band.html'), 'utf8');
  return page.evaluate((markup) => {
    const at = (el: Element) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((n) => Math.round(n * 10) / 10).join(','); };
    const out: Record<string, string> = {};
    for (const el of document.querySelectorAll('.site-rail [data-rail-icon], .site-tabbar .site-tab-item')) {
      if (el.getBoundingClientRect().width > 0) out[el.getAttribute('data-rail-icon') ?? el.textContent ?? ''] = at(el);
    }
    const holder = document.createElement('div');
    holder.innerHTML = markup;
    document.querySelector('.site-page')!.prepend(holder.firstElementChild!);
    const tab = document.querySelector('.site-page > .site-col .site-ftab')!;
    const b = tab.getBoundingClientRect();
    out.firstTab = `${Math.round(b.x * 10) / 10},${Math.round(b.y * 10) / 10}`;
    return out;
  }, band);
}

/**
 * The measured places (WP-09b): the first folder tab at 165.9, 16.1 at 1920×1080 is the prototype's
 * own number; the rail's slots are 48 px at 12 px from the left, under the large-window zoom (1.15 at
 * 1920, 1.45 at 3440). The seed tournaments have no inline logo and no optional places.
 */
const PINNED: Record<number, Record<string, string>> = {
  1920: {
    firstTab: '165.9,16.1', start: '13.8,16.1', schedule: '13.8,95.4', tables: '13.8,157.5', teams: '13.8,219.6', stats: '13.8,281.7',
    search: '13.8,945.5', account: '13.8,1007.6',
  },
  3440: {
    firstTab: '720.7,20.3', start: '17.4,20.3', schedule: '17.4,120.3', tables: '17.4,198.6', teams: '17.4,276.9', stats: '17.4,355.2',
    search: '17.4,1270.4', account: '17.4,1348.7',
  },
  390: { firstTab: '16,62' },
};

test('the rail and the folder tabs stand at the same pixel on every page of the frame', async ({ page }, info) => {
  const sizes = info.project.name === 'phone' ? [{ width: 390, height: 844 }] : [{ width: 1920, height: 1080 }, { width: 3440, height: 1440 }];
  for (const size of sizes) {
    await page.setViewportSize(size);
    const seen: Record<string, string>[] = [];
    for (const place of ['teams', 'schedule']) {
      await page.goto(`${BASE}/${FIRST}/${place}`);
      await page.waitForLoadState('networkidle');
      seen.push(await framePositions(page));
    }
    expect(Object.keys(seen[0]).length, `${size.width}: measured parts`).toBeGreaterThan(4);
    expect(seen[1], `${size.width}×${size.height}`).toEqual(seen[0]);
    // And where they stand, so that both pages cannot move together unnoticed (x,y before the size).
    const pinned = PINNED[size.width];
    for (const [part, at] of Object.entries(pinned)) expect(seen[0][part]?.split(',').slice(0, 2).join(','), `${size.width}: ${part}`).toBe(at);
  }
});
