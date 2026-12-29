// Flow 1 of the new platform (ROADMAP WP-08, WP-09a and WP-09b, TEST_STRATEGY.md): the teams page and
// the schedule of a tournament arrive complete from the server in the frame (the rail, the phone's
// bars), each place's address opens it, Tabela's old addresses lead to its new ones, the rail marks it and Back restores it, old home addresses go
// to the place that replaces them, the match window opens over the page and closes again, its address
// draws it over Terminarz, an old address by id leads there, a team's address leads
// to Drużyny with the team lit, an unknown slug, team or match is a 404, moving
// between pages and tournaments shows no full-screen loading screen, no page asks Firestore or
// reports a hydration error, and the preview image answers. Read-only. Settings and how to run it:
// shell.config.ts.

import { expect, test, type Page } from '@playwright/test';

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

for (const path of ['teams', 'schedule', 'tables']) {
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

test('a team named in the address keeps its glow, and the HTML is the same for every address', async ({ page, request }) => {
  const plain = await (await request.get(`${BASE}/${FIRST}/teams`)).text();
  const id = [...plain.matchAll(/id="team-card-([^"]+)"/g)].at(-1)?.[1];
  expect(id).toBeTruthy();
  const named = await request.get(`${BASE}/${FIRST}/teams?team=${id}`);
  expect((await named.text()).match(/id="team-card-/g)?.length).toBe(plain.match(/id="team-card-/g)?.length);
  await page.goto(`${BASE}/${FIRST}/teams?team=${id}`);
  await expect(page.locator(`#team-card-${id}`)).toHaveAttribute('data-highlighted', '');
  await expect(page.locator(`#team-card-${id}`)).toBeInViewport();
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

test('a day that is not the first of its page leads there for now, and only a whole day is one', async ({ page, request }) => {
  const to = async (path: string) => {
    const res = await request.get(`${BASE}${path}`, { maxRedirects: 0 });
    // Next names the address twice in the answer that fills its cache; a browser takes two alike as one.
    return [res.status(), [...new Set((res.headers()['location'] ?? '').split(', '))].join(', ')];
  };
  expect((await to(`/${FIRST}/schedule/2026-06-22zzz`))[0]).toBe(404);
  // In the seed, seed-mmr is the tournament whose captains set the times: its pages are days.
  test.skip(!FIRST.startsWith('seed-'), 'needs a tournament with pages of days');
  const html = await (await request.get(`${BASE}/seed-mmr/schedule`)).text();
  const first = [...html.matchAll(/href="\/seed-mmr\/schedule\/(\d{4}-\d{2}-\d{2})"/g)].map((m) => m[1]).sort()[0];
  const before = new Date(Date.parse(first) - 86_400_000).toISOString().slice(0, 10);
  await page.goto(`${BASE}/seed-mmr/schedule/${before}`);
  expect(new URL(page.url()).pathname).toBe(`/seed-mmr/schedule/${first}`);
  expect(await to(`/seed-mmr/schedule/${before}`)).toEqual([307, `/seed-mmr/schedule/${first}`]);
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

test("a team's and a player's address lead to Drużyny with the team lit, unknown ones to 404", async ({ request, page }) => {
  const html = await (await request.get(`${BASE}/${FIRST}/teams`)).text();
  const team = new RegExp(`href="/${FIRST}/teams/([^"]+)"`).exec(html)![1];
  for (const path of [`/teams/${team}`, `/teams/${team}/players/whoever`]) {
    const res = await request.get(`${BASE}/${FIRST}${path}`, { maxRedirects: 0 });
    expect(res.status(), path).toBe(307);
    // Relative, so it works behind any host that forwards to us.
    expect(res.headers()['location'], path).toBe(`/${FIRST}/teams?team=${team}`);
    expect(res.headers()['cache-control'], path).toMatch(/no-store|no-cache/);
  }
  for (const path of [`/${FIRST}/teams/no-such-team`, `/${SECOND}/teams/${team}`, `/no-such-tournament/teams/${team}`, `/${FIRST}/teams/no-such-team/players/x`]) {
    expect((await request.get(`${BASE}${path}`, { maxRedirects: 0 })).status(), path).toBe(404);
  }
  // A client-side move lands there too.
  await page.goto(`${BASE}/${FIRST}/teams`);
  await page.evaluate((href) => (window as unknown as { next: { router: { push: (h: string) => void } } }).next.router.push(href), `/${FIRST}/teams/${team}`);
  await page.waitForURL(`${BASE}/${FIRST}/teams?team=${team}`);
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
  const name = (await page.locator('main h3').first().textContent())?.trim() ?? '';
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
  expect(await to(`/${FIRST}?view=teams&team=x`)).toEqual([307, `/${FIRST}/teams?team=x`]);
  expect(await to(`/${FIRST}?view=schedule`)).toEqual([307, `/${FIRST}/schedule`]);
  expect(await to(`/${FIRST}?view=groups`)).toEqual([307, `/${FIRST}/tables`]);
  expect((await to(`/${FIRST}?view=playoffs`))[0]).toBe(307);
  // The places not built yet stay on the home page's section.
  for (const view of ['stats', 'cards']) expect((await to(`/${FIRST}?view=${view}`))[0], view).toBe(200);
});

/** The folder tabs of a page, as addresses. */
const tabsOf = (page: Page) => page.locator('.site-page .site-ftab').evaluateAll((all) => all.map((a) => a.getAttribute('href')).filter((h): h is string => h !== null));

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
    await page.goto(`${BASE}/${slug}/tables`);
    const pages = [`/${slug}/tables`, ...await tabsOf(page)];
    const group = page.locator(`main a[href^="/${slug}/tables/"]`);
    if (await group.count()) pages.push((await group.first().getAttribute('href'))!);
    for (const path of new Set(pages)) {
      const seen = watchPage(page);
      await page.goto(`${BASE}${path}`);
      await page.waitForLoadState('networkidle');
      await expect(places(page).locator('a[aria-current="page"]'), path).toHaveAttribute('href', new RegExp(`^/${slug}/(tables|bracket|swiss|lan)$`));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path}: wider than the window`).toBeLessThanOrEqual(0);
      await plain.goto(`${BASE}${path}`);
      // The same boxes and rows, at the same places, as the server wrote them.
      const drawn = (p: Page) => p.evaluate(() => [...document.querySelectorAll('.mb, .st-row')].map((el) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width].map(Math.round).join(); }));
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

/** Where the frame's fixed parts stand on a page: every rail icon (a computer) or tab bar item (a phone), and the first folder tab where the page has tabs. */
const framePositions = (page: Page) => page.evaluate(() => {
  const at = (el: Element) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((n) => Math.round(n * 10) / 10).join(','); };
  const out: Record<string, string> = {};
  for (const el of document.querySelectorAll('.site-rail [data-rail-icon], .site-tabbar .site-tab-item')) {
    if (el.getBoundingClientRect().width > 0) out[el.getAttribute('data-rail-icon') ?? el.textContent ?? ''] = at(el);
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
  390: { firstTab: '16,62' },
};

test('the rail and the folder tabs stand at the same pixel on every page of the frame', async ({ page }, info) => {
  const sizes = info.project.name === 'phone' ? [{ width: 390, height: 844 }] : [{ width: 1920, height: 1080 }, { width: 3440, height: 1440 }];
  for (const size of sizes) {
    await page.setViewportSize(size);
    // Every place of the frame, and every step of Terminarz: its tabs are the band the tabbed sections share.
    await page.goto(`${BASE}/${FIRST}/schedule`);
    const steps = await tabsOf(page);
    // Tabela with its own tabs, and a group's page, which keeps the tab of the tables.
    await page.goto(`${BASE}/${FIRST}/tables`);
    const tables = [`/${FIRST}/tables`, ...await tabsOf(page), ...await page.locator(`main a[href^="/${FIRST}/tables/"]`).evaluateAll((all) => all.slice(0, 1).map((a) => a.getAttribute('href')!))];
    const seen: Awaited<ReturnType<typeof framePositions>>[] = [];
    for (const place of [`/${FIRST}/teams`, ...steps, ...new Set(tables)]) {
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
