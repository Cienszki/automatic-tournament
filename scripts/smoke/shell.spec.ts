// Flow 1 of the new platform (ROADMAP WP-08 and WP-09a, TEST_STRATEGY.md): the teams page and the
// schedule of a tournament arrive complete from the server, the match dialog opens and shows its
// games, a team's address leads to the home page, an unknown slug, team or match is a 404, moving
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

test('the first HTML of a teams page has the tournament, its theme, the navbar and the teams', async ({ request }) => {
  for (const slug of [FIRST, SECOND]) {
    const res = await request.get(`${BASE}/${slug}/teams`);
    expect(res.status(), slug).toBe(200);
    const html = await res.text();
    const name = /<meta property="og:title" content="([^"]+)"/.exec(html)?.[1];
    expect(name, `${slug}: og:title`).toBeTruthy();
    expect(html, `${slug}: name in the page title`).toContain(`<title>`);
    expect(html.split(name!).length - 1, `${slug}: the name in the HTML`).toBeGreaterThanOrEqual(2);
    expect(html, `${slug}: theme variables`).toMatch(/:root\{--tournament-primary:[^;]+;/);
    expect(html, `${slug}: navbar`).toMatch(/<header class="border-b shadow-sm sticky top-0 z-50"/);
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
  // The navbar's tournament logo is a client-side link to the tournament's home page.
  await page.locator(`header:visible a[href="/${FIRST}"]`).first().click();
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
  await expect(page.locator('header:visible').first()).toBeVisible();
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
  await expect(opener).toBeFocused();
  await opener.press('Enter');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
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

test("a team's and a player's address lead to the home page's teams section, unknown ones to 404", async ({ request, page }) => {
  const html = await (await request.get(`${BASE}/${FIRST}/teams`)).text();
  const team = new RegExp(`href="/${FIRST}/teams/([^"]+)"`).exec(html)![1];
  for (const path of [`/teams/${team}`, `/teams/${team}/players/whoever`]) {
    const res = await request.get(`${BASE}/${FIRST}${path}`, { maxRedirects: 0 });
    expect(res.status(), path).toBe(307);
    // Relative, so it works behind any host that forwards to us.
    expect(res.headers()['location'], path).toBe(`/${FIRST}?view=teams&team=${team}`);
    expect(res.headers()['cache-control'], path).toMatch(/no-store|no-cache/);
  }
  for (const path of [`/${FIRST}/teams/no-such-team`, `/${SECOND}/teams/${team}`, `/no-such-tournament/teams/${team}`, `/${FIRST}/teams/no-such-team/players/x`]) {
    expect((await request.get(`${BASE}${path}`, { maxRedirects: 0 })).status(), path).toBe(404);
  }
  // A client-side move lands there too.
  await page.goto(`${BASE}/${FIRST}/teams`);
  await page.evaluate((href) => (window as unknown as { next: { router: { push: (h: string) => void } } }).next.router.push(href), `/${FIRST}/teams/${team}`);
  await page.waitForURL(`${BASE}/${FIRST}?view=teams&team=${team}`);
});
