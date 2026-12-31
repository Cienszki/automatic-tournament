// Playwright settings for flow 1 of the new platform (shell.spec.ts, WP-08; stats.spec.ts, WP-09f; start.spec.ts, WP-10): the
// server-rendered pages of a tournament, at a phone's and a desktop's width. Run it against a production build
// with the seed:
//
//   npm run db:seed
//   FIREBASE_SERVICE_ACCOUNT_BASE64= STEAM_API_KEY= GEMINI_API_KEY= DISCORD_BOT_TOKEN= DISCORD_CLIENT_SECRET= \
//     PLATFORM_ROUTING=on node scripts/tools/build-offline.mjs
//   npm run dev:local -- --start --port 3108
//   SHELL_BASE_URL=http://localhost:3108 SMOKE_BROWSER_CHANNEL=msedge npm run flow:shell
//
// SHELL_TOURNAMENTS names two tournaments (default: seed-liga,seed-swiss). SHELL_SIGNUPS names one whose
// sign-ups are open and have an end; without it the test of the time left is skipped.

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: ['shell.spec.ts', 'start.spec.ts', 'stats.spec.ts'],
  timeout: 60_000,
  retries: 0,
  workers: 2,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  outputDir: '../../.local/flow-results',
  use: {
    channel: process.env.SMOKE_BROWSER_CHANNEL || undefined,
    locale: 'pl-PL',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone', use: { viewport: devices['iPhone 13'].viewport, hasTouch: true } },
    // With the scrollbars a computer has: Playwright hides them, and then a page never gives up room for one.
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 }, launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } } },
  ],
});
