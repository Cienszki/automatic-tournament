// The ratchet (CONVENTIONS.md section 12): old code only shrinks. For each old folder (src/app
// without the new platform's routes and pages) it counts
// files, lines, `any` types, files that start with "use client", and lint warnings, compares them
// with scripts/tools/ratchet.json, and fails when any count went up. New code belongs in
// src/features, src/platform and src/ui, where the lint itself is strict.
//
//   node scripts/tools/ratchet.mjs            check (CI runs this)
//   node scripts/tools/ratchet.mjs --write    record the current counts (after old code shrank)
//
// `any` is counted from TypeScript's syntax tree, so an eslint-disable comment does not hide one.
// Lint warnings come from ESLint with the repository's config, as `npm run lint` reports them.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { ESLint } from 'eslint';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const NUMBERS_FILE = path.join(ROOT, 'scripts/tools/ratchet.json');
export const OLD_FOLDERS = ['src/lib', 'src/components', 'src/server', 'src/hooks', 'src/context', 'src/app'];
/** New code inside an old folder: the new platform's routes and pages under src/app. */
export const NEW_INSIDE_OLD = ['src/app/api/v1', 'src/app/api/platform', 'src/app/platform'];
export const METRICS = ['files', 'lines', 'any', 'useClient', 'lintWarnings'];
const SOURCE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;

export const isNewInsideOld = (full) => {
  const rel = path.relative(ROOT, full).split(path.sep).join('/');
  return NEW_INSIDE_OLD.some((folder) => rel === folder || rel.startsWith(`${folder}/`));
};

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (isNewInsideOld(full)) continue;
    if (entry.isDirectory()) walk(full, out);
    else if (SOURCE.test(entry.name)) out.push(full);
  }
  return out;
}

/** `any` keywords and whether the file starts with the "use client" directive. */
export function scanSource(fileName, text) {
  const kind = /\.tsx$|\.jsx$/.test(fileName) ? ts.ScriptKind.TSX : /\.(js|mjs|cjs)$/.test(fileName) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, false, kind);
  let any = 0;
  const visit = (node) => {
    if (node.kind === ts.SyntaxKind.AnyKeyword) any++;
    ts.forEachChild(node, visit);
  };
  visit(source);
  const first = source.statements[0];
  const useClient = Boolean(first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === 'use client');
  return { any, useClient };
}

/** Lines as an editor shows them: a final newline does not start another line. */
export const countLines = (text) => (text === '' ? 0 : text.replace(/\r?\n$/, '').split(/\r?\n/).length);

async function measure() {
  const eslint = new ESLint({ cwd: ROOT });
  const results = await eslint.lintFiles(OLD_FOLDERS.filter((f) => fs.existsSync(path.join(ROOT, f))));
  const warningsByFile = new Map(results.map((r) => [path.resolve(r.filePath), r.warningCount]));
  const counts = {};
  for (const folder of OLD_FOLDERS) {
    const c = { files: 0, lines: 0, any: 0, useClient: 0, lintWarnings: 0 };
    for (const file of walk(path.join(ROOT, folder))) {
      const text = fs.readFileSync(file, 'utf8');
      const scan = scanSource(file, text);
      c.files++;
      c.lines += countLines(text);
      c.any += scan.any;
      if (scan.useClient) c.useClient++;
      c.lintWarnings += warningsByFile.get(path.resolve(file)) ?? 0;
    }
    counts[folder] = c;
  }
  return counts;
}

/** Each count that went up, as `folder metric: recorded -> now`. */
export function increases(recorded, now) {
  const out = [];
  for (const folder of Object.keys(now)) {
    for (const metric of METRICS) {
      const before = recorded[folder]?.[metric] ?? 0;
      if (now[folder][metric] > before) out.push(`${folder} ${metric}: ${before} -> ${now[folder][metric]}`);
    }
  }
  return out;
}

function table(counts, recorded) {
  const rows = Object.entries(counts).map(([folder, c]) => `${folder.padEnd(16)}${METRICS.map((m) => {
    const before = recorded?.[folder]?.[m];
    const mark = before === undefined || before === c[m] ? '' : c[m] < before ? ` (was ${before})` : ` (UP from ${before})`;
    return `${m} ${c[m]}${mark}`;
  }).join(', ')}`);
  return rows.join('\n');
}

async function main() {
  const write = process.argv.includes('--write');
  const counts = await measure();
  const recorded = fs.existsSync(NUMBERS_FILE) ? JSON.parse(fs.readFileSync(NUMBERS_FILE, 'utf8')).folders : null;
  console.log(table(counts, recorded));
  if (write || !recorded) {
    const file = { note: 'Counts in the old folders; they may only go down. Lower them with: npm run ratchet -- --write', folders: counts };
    fs.writeFileSync(NUMBERS_FILE, `${JSON.stringify(file, null, 2)}\n`);
    console.log(`\nRecorded in ${path.relative(ROOT, NUMBERS_FILE)}.`);
    return;
  }
  const up = increases(recorded, counts);
  if (up.length > 0) {
    console.error(`\nThe ratchet failed: old code grew. New code goes into src/features, src/platform or src/ui.\n  ${up.join('\n  ')}`);
    process.exitCode = 1;
    return;
  }
  const down = Object.keys(counts).some((f) => METRICS.some((m) => counts[f][m] < (recorded[f]?.[m] ?? 0)));
  console.log(down ? '\nSome counts went down: record them with npm run ratchet -- --write.' : '\nNo count went up.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
