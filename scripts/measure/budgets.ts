// Compares a production build with its budgets (budget-table.ts) and fails when one is exceeded.
//
//   npm run budgets:build                         a build that says what its files are made of
//   npm run budgets                               the built files only, a few seconds
//   npm run dev:local -- --start --port 3108      the build with the seed (npm run db:seed first)
//   npm run budgets -- --base http://localhost:3108     and the pages in a browser, about a minute
//
// --channel msedge  the computer's own browser instead of Playwright's (`npx playwright install chromium`)
// --runs 3          runs of each page on the slow phone; their median counts
// --out <folder>    where the report goes (default .local/budgets)
//
// Run it alone: the paint times of a busy computer are not the page's.

import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { checkPages } from './budget-browser';
import { checkBundle } from './budget-bundle';
import { judge, looseText, overText, unmeasuredText, type Measured } from './budget-check';
import { Bundle } from './bundle';
import { baseUrl, numberOption, option, parseOptions, run } from './lib';

const inActions = process.env.GITHUB_ACTIONS === 'true';
/** An error that GitHub shows on the pull request itself. */
const fail = (text: string) => console.error(inActions ? `::error title=Performance budget::${text}` : `  ${text}`);

run(async () => {
  const o = parseOptions(process.argv.slice(2));
  const out = option(o, 'out', path.join('.local', 'budgets'));
  const rows: Measured[] = [];
  const faults: string[] = [];
  const report: string[] = [];

  const bundle = checkBundle(Bundle.read());
  rows.push(...bundle.rows);
  faults.push(...bundle.faults);
  report.push('# Performance budgets', '## First-load script of every page', bundle.pages);

  if (o.base) {
    const browser = await chromium.launch({ channel: o.channel?.at(-1), headless: true });
    try {
      const pages = await checkPages(browser, baseUrl(o), numberOption(o, 'runs', 3));
      rows.push(...pages.rows);
      faults.push(...pages.faults);
      report.splice(1, 0, pages.tables);
    } finally {
      await browser.close();
    }
  }

  const { over, loose, unmeasured } = judge(rows);
  const failures = [...over.map(overText), ...unmeasured.map(unmeasuredText), ...faults];
  if (failures.length) report.splice(1, 0, ['## Failed', ...failures.map((f) => `- ${f}`)].join('\n'));
  const text = report.join('\n\n');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'budgets.md'), `${text}\n`);
  fs.writeFileSync(path.join(out, 'modules.md'), `${bundle.modules}\n`);
  fs.writeFileSync(path.join(out, 'budgets.json'), `${JSON.stringify(rows, null, 1)}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n\n<details><summary>What the script is made of</summary>\n\n${bundle.modules}\n\n</details>\n`);

  console.log(text);
  for (const r of loose) console.log(looseText(r));
  console.log(`\n${rows.length} budgets checked; the report is in ${out}.`);
  if (!failures.length) return;
  console.error(`\n${failures.length} failed:`);
  failures.forEach(fail);
  process.exitCode = 1;
});
