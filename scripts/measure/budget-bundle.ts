// What the budgets say about the built files alone: each page's first-load script, and that no page
// outside the list still sends Firebase's data SDK. No server and no browser.

import { Bundle, type Page } from './bundle';
import { rowFor, table, unusedRows, type Measured } from './budget-check';
import { FIRST_LOAD_KB, OLD_PAGES_KB } from './budget-table';

/** Where the modules listed for review come from: the files every public page loads. */
const PUBLIC_PAGE = '/[tournamentSlug]/schedule';

export interface BundleFindings { rows: Measured[]; faults: string[]; pages: string; modules: string }

export function checkBundle(bundle: Bundle): BundleFindings {
  const budgets = [...FIRST_LOAD_KB, ...OLD_PAGES_KB];
  const reads = new Set(OLD_PAGES_KB.filter(([, , data]) => data).map(([route]) => route));
  const rows: Measured[] = [];
  const faults: string[] = [];
  for (const page of bundle.pages) {
    const found = rowFor(budgets, page.route);
    if (!found) {
      faults.push(`No budget: ${page.route} sends ${bundle.kB(page.first)} kB of script. Give it a row in scripts/measure/budget-table.ts`);
      continue;
    }
    rows.push({ page: page.route, measure: 'first-load script', value: bundle.kB(page.first), budget: found[1], unit: 'kB' });
    const sdk = bundle.dataSdk(page);
    if (sdk.length && !reads.has(found[0])) faults.push(`Firebase's data SDK: ${page.route} sends or may load ${sdk.slice(0, 3).join(', ')}. ${whoLoads(bundle, page, sdk[0])}`);
    if (!sdk.length && found[0] === page.route && reads.has(page.route)) faults.push(`${page.route} no longer sends Firebase's data SDK: take \`data\` off its row in scripts/measure/budget-table.ts`);
  }
  for (const [route] of unusedRows(budgets, bundle.pages.map((p) => p.route))) faults.push(`A budget without a page: ${route}`);
  return { rows, faults, pages: pagesTable(bundle, rows), modules: modulesReport(bundle) };
}

function whoLoads(bundle: Bundle, page: Page, module: string): string {
  const file = [...page.first, ...page.later].find((f) => bundle.modulesOf(f).includes(module));
  return file ? `It is in ${file}${page.first.includes(file) ? '' : ', loaded later'}.` : '';
}

const pagesTable = (bundle: Bundle, rows: readonly Measured[]): string => table(
  ['Page', 'First-load script, kB', 'Budget', 'Files'],
  rows.map((r) => [`\`${r.page}\``, r.value, r.budget, bundle.pages.find((p) => p.route === r.page)!.first.length]),
);

/** The largest packages and modules of every public page, and each page's own largest: what a reviewer compares. */
function modulesReport(bundle: Bundle): string {
  const shared = bundle.pages.filter((p) => p.route.startsWith(PUBLIC_PAGE.split('/schedule')[0]) && rowFor(FIRST_LOAD_KB, p.route));
  const everywhere = shared[0]?.first.filter((f) => shared.every((p) => p.first.includes(f))) ?? [];
  const kB = (bytes: number) => (bytes / 1000).toFixed(1);
  const own = shared.map((p) => {
    const files = p.first.filter((f) => !everywhere.includes(f));
    return [`\`${p.route}\``, bundle.kB(files), bundle.modules(files).slice(0, 6).map((m) => `${m.name.replace('node_modules/', '')} ${kB(m.bytes)}`).join('<br>')];
  });
  return [
    `## Script on every public page: ${bundle.kB(everywhere)} kB in ${everywhere.length} files`,
    table(['Package or folder', 'kB'], bundle.packages(everywhere).slice(0, 25).map((p) => [`\`${p.name}\``, kB(p.bytes)])),
    '### Its largest modules',
    table(['Module', 'kB'], bundle.modules(everywhere).slice(0, 40).map((m) => [`\`${m.name}\``, kB(m.bytes)])),
    '## What each page adds',
    table(['Page', 'kB', 'Largest modules'], own),
  ].join('\n\n');
}
