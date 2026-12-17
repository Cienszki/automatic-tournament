// scripts/tools/unreachable.mjs
//
// Checks that everything under src/ (and the root server/ folder) is there because people can
// reach it, and exits with code 1 if not. CI runs it as a failing check (npm run
// check:unreachable), so retired screens and dead files cannot come back unnoticed.
//
//   node scripts/tools/unreachable.mjs          # report, exit 1 on any failure
//   node scripts/tools/unreachable.mjs --lines  # also print line counts of dead files
//   node scripts/tools/unreachable.mjs --json   # machine-readable result
//
// Step 1, the addresses (WP-70). Every page, route handler and metadata file under src/app must
// have its address in scripts/tools/entries.mjs with a reason; API routes name their caller there.
// It fails on:
//   - a page, route or metadata file whose address is not listed ("page without a reason");
//   - an API route that is not listed ("API route without a caller");
//   - a listed address with no file (the list cannot go stale);
//   - an API entry that names no caller, external caller or planned package, or has no reason;
//   - a named caller file that is missing or does not contain the route's path (or its `via`).
//
// Step 2, the imports. Starting from the listed addresses, imports are followed and every file
// no start can reach is reported. The starts are:
//   - the page, route and metadata files of the listed addresses, and the layout, template,
//     default, loading, error, global-error, not-found, forbidden and unauthorized files of every
//     folder that holds a listed address at or below it. Folders starting with `_` are private.
//   - src/middleware.ts, src/instrumentation.ts, src/instrumentation-client.ts
//     (and the same names at the repo root).
//   - Test files that vitest picks up (src/**/*.test.* and *.spec.*).
//   - Type declaration files (*.d.ts), which apply without being imported.
//   - Every file under src/ or server/ that a root config file (next.config.*,
//     vitest.config.*, tailwind.config.*, postcss.config.*, eslint.config.*)
//     imports or names in a string literal such as './src/i18n/request.ts',
//     and every such path named in a package.json script (for example the
//     genkit entry `src/ai/dev.ts`).
// Imports are read with TypeScript's own pre-processor (`ts.preProcessFile`), which finds
// `import ... from`, `export ... from`, side-effect imports, `import type`, dynamic `import('...')`
// and `require('...')` without being fooled by comments or strings. Specifiers are resolved like
// the bundler does: relative paths, the `@/` alias for `src/`, the usual extensions and `index`
// files. Bare package names are ignored. A dynamic import whose path is a template literal
// (`import(\`./x/${y}\`)`) cannot be resolved; every code file under its static prefix counts as
// reached.
//
// KEEP lists files that are unreachable today but that a later work package in
// docs/overhaul/ROADMAP.md names as its source. They are reported separately and
// do not fail the check, and neither do the files that only they import (so a
// kept file still compiles). An entry that is missing or has become reachable
// fails the check, so the list cannot go stale: delete the entry with the file.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { API, PAGES } from './entries.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCAN_DIRS = ['src', 'server'];
const CODE_EXT = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];
const RESOLVE_EXT = [...CODE_EXT, '.json'];

/**
 * Unreachable files kept on purpose: path relative to the repo root (with `/`) -> reason.
 * @type {Record<string, string>}
 */
export const KEEP = {
  'src/components/fantasy/FantasyScoreCalculator.tsx':
    'WP-16 reads it as a source (the role-based fantasy formula copied into viewer copy)',
  'src/features/cards/domain/v2/first-match.ts':
    'WP-56 builds the first run on it; tested by scripts/tools/card-sim/v2/first-match.test.ts',
  'src/platform/files/index.ts':
    'WP-07 kernel: upload addresses for the first command that takes a file (team logos, WP-18 and S2); tested by upload.test.ts',
};

/** Files that answer at an address: pages, route handlers and metadata routes. */
const ADDRESS_FILES = new Set(['page', 'route', 'sitemap', 'robots', 'manifest', 'icon', 'apple-icon', 'opengraph-image', 'twitter-image']);
/** Files Next wraps around the addresses of their folder and below. */
const WRAPPER_FILES = new Set(['layout', 'template', 'default', 'loading', 'error', 'global-error', 'not-found', 'forbidden', 'unauthorized']);
/** What a metadata file serves, after its folder's address. */
const METADATA_ADDRESS = { sitemap: 'sitemap.xml', robots: 'robots.txt', manifest: 'manifest.webmanifest' };
const ROOT_ENTRY_NAMES = ['middleware', 'instrumentation', 'instrumentation-client'];
const CONFIG_FILE = /^(next|vitest|tailwind|postcss|eslint)\.config\.(m?[jt]s|cjs)$/;
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;

const isCode = (file) => CODE_EXT.includes(path.extname(file));

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next') continue;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(abs, out);
    else if (isCode(entry.name)) out.push(abs);
  }
  return out;
}

function tryFile(base) {
  if (fs.existsSync(base) && fs.statSync(base).isFile()) return base;
  for (const ext of RESOLVE_EXT) if (fs.existsSync(base + ext)) return base + ext;
  if (fs.existsSync(base) && fs.statSync(base).isDirectory()) {
    for (const ext of RESOLVE_EXT) {
      const index = path.join(base, 'index' + ext);
      if (fs.existsSync(index)) return index;
    }
  }
  return null;
}

function readImports(file) {
  const text = fs.readFileSync(file, 'utf8');
  const specs = ts.preProcessFile(text, true, true).importedFiles.map((f) => f.fileName);
  // Web workers and other modules the bundler loads by URL: new URL('./x.ts', import.meta.url)
  for (const m of text.matchAll(/\bnew URL\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*,\s*import\.meta\.url\s*\)/g)) specs.push(m[1]);
  // Template-literal dynamic imports: keep the static prefix up to the last `/`.
  const prefixes = [];
  for (const m of text.matchAll(/\bimport\(\s*`([^`$]*)\$\{/g)) {
    const prefix = m[1].slice(0, m[1].lastIndexOf('/') + 1);
    if (prefix) prefixes.push(prefix);
  }
  return { specs, prefixes };
}

/**
 * The address a file under src/app answers at, or null for any other file. `appPath` is the path
 * below src/app with `/`. Route groups `(x)` and slots `@x` are left out; private folders `_x`
 * answer nothing.
 * @param {string} appPath
 * @returns {{ address: string, folder: string, api: boolean } | null}
 */
export function addressOf(appPath) {
  const parts = appPath.split('/');
  const file = parts.pop();
  const base = path.basename(file, path.extname(file));
  if (!ADDRESS_FILES.has(base) || !isCode(file) || TEST_FILE.test(file)) return null;
  if (parts.some((p) => p.startsWith('_'))) return null;
  const segments = parts.filter((p) => !(p.startsWith('(') && p.endsWith(')')) && !p.startsWith('@'));
  const folder = '/' + segments.join('/');
  const tail = base === 'page' || base === 'route' ? '' : METADATA_ADDRESS[base] ?? base;
  const address = '/' + [...segments, tail].filter(Boolean).join('/');
  return { address, folder: '/' + parts.join('/'), api: segments[0] === 'api' };
}

/** The text a caller of an API route must contain: the path up to its first dynamic segment. */
const staticPath = (address) => {
  const at = address.indexOf('/[');
  return at === -1 ? address : address.slice(0, at + 1);
};

/**
 * Checks the addresses under src/app against the entry list (step 1). Returns the route files of
 * listed addresses and every problem found.
 * @param {string} root
 * @param {string[]} files absolute paths of every code file scanned
 * @param {{ pages: Record<string, string>, api: Record<string, any> }} entries
 */
function checkAddresses(root, files, entries) {
  const rel = (abs) => path.relative(root, abs).split(path.sep).join('/');
  const found = new Map(); // address -> files
  const routeFiles = [];
  for (const file of files) {
    const relPath = rel(file);
    if (!relPath.startsWith('src/app/')) continue;
    const at = addressOf(relPath.slice('src/app/'.length));
    if (!at) continue;
    routeFiles.push({ file, ...at });
    found.set(at.address, [...(found.get(at.address) ?? []), relPath]);
  }
  const listed = (r) => (r.api ? entries.api : entries.pages)[r.address] !== undefined;
  const unlisted = routeFiles.filter((r) => !listed(r)).map((r) => ({ address: r.address, file: rel(r.file), kind: /** @type {'page' | 'api'} */ (r.api ? 'api' : 'page') }));
  const staleEntries = [...Object.keys(entries.pages), ...Object.keys(entries.api)].filter((a) => !found.has(a)).sort();

  const badEntries = [];
  for (const [address, reason] of Object.entries(entries.pages)) {
    if (address.startsWith('/api/')) badEntries.push(`${address}: an API route belongs in API, with its caller`);
    if (typeof reason !== 'string' || !reason.trim()) badEntries.push(`${address}: no reason`);
  }
  for (const [address, e] of Object.entries(entries.api)) {
    if (!address.startsWith('/api/')) badEntries.push(`${address}: not an API address; pages belong in PAGES`);
    if (!e?.reason?.trim()) badEntries.push(`${address}: no reason`);
    if (!e?.callers?.length && !e?.external?.trim() && !e?.planned?.trim()) badEntries.push(`${address}: names no caller (callers, external or planned)`);
  }

  const listedRoutes = routeFiles.filter(listed);
  const listedFolders = listedRoutes.map((r) => r.folder);
  const holdsListed = (folder) => listedFolders.some((f) => f === folder || f.startsWith(folder === '/' ? '/' : folder + '/'));
  const starts = listedRoutes.map((r) => r.file);
  for (const file of files) {
    const relPath = rel(file);
    if (!relPath.startsWith('src/app/')) continue;
    const parts = relPath.slice('src/app/'.length).split('/');
    const base = path.basename(parts.pop(), path.extname(file));
    if (!WRAPPER_FILES.has(base) || parts.some((p) => p.startsWith('_'))) continue;
    if (holdsListed('/' + parts.join('/'))) starts.push(file);
  }
  return { starts, unlisted, staleEntries, badEntries: badEntries.sort() };
}

/** Words in a text, for telling a named external caller from a placeholder such as '-'. */
const words = (text) => (text.match(/[\p{L}\p{N}]{2,}/gu) ?? []).length;

/** The work packages that have a heading in docs/overhaul/ROADMAP.md (`### WP-16. ...`). */
function roadmapPackages(root) {
  const file = path.join(root, 'docs', 'overhaul', 'ROADMAP.md');
  if (!fs.existsSync(file)) return new Set();
  return new Set([...fs.readFileSync(file, 'utf8').matchAll(/^#{2,4} (WP-\d+[a-z]?)\b/gm)].map((m) => m[1]));
}

/**
 * What a code file says outside its comments: the text of every string and template literal, and
 * every identifier. A route path a caller fetches is in a literal; an environment variable that
 * holds the address (`via`) is an identifier.
 */
const codeTextsCache = new Map();
function codeTexts(abs) {
  const known = codeTextsCache.get(abs);
  if (known) return known;
  const kind = abs.endsWith('x') ? ts.ScriptKind.TSX : abs.endsWith('.js') || abs.endsWith('.mjs') || abs.endsWith('.cjs') ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const source = ts.createSourceFile(abs, fs.readFileSync(abs, 'utf8'), ts.ScriptTarget.Latest, false, kind);
  const literals = [];
  const identifiers = new Set();
  const visit = (node) => {
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) literals.push(node.text);
    else if (ts.isIdentifier(node)) identifiers.add(node.text);
    ts.forEachChild(node, visit);
  };
  visit(source);
  const texts = { literals, identifiers };
  codeTextsCache.set(abs, texts);
  return texts;
}

/**
 * Checks the callers an API entry names (step 1, after the imports are known): a caller is a code
 * file that is not a test, reached from a listed address when it lives in src/ or server/, and it
 * holds the route's path in a string or template literal (or `via`, also as an identifier), not in
 * a comment. A planned package must have a heading in ROADMAP.md; an external caller is a few words.
 */
function checkCallers(root, api, reached) {
  const bad = [];
  const packages = roadmapPackages(root);
  for (const [address, e] of Object.entries(api)) {
    if (e?.planned !== undefined) {
      const named = e.planned.match(/WP-\d+[a-z]?/g) ?? [];
      if (!named.length) bad.push(`${address}: planned names no work package (WP-NN)`);
      for (const wp of named) if (!packages.has(wp)) bad.push(`${address}: planned names ${wp}, which has no heading in docs/overhaul/ROADMAP.md`);
    }
    if (e?.external !== undefined && words(e.external) < 3) bad.push(`${address}: external caller "${e.external}" does not say who calls it`);
    for (const named of e?.callers ?? []) {
      const caller = typeof named === 'string' ? named : named.file;
      const abs = path.join(root, caller);
      const needle = (typeof named === 'string' ? undefined : named.via) ?? e.via ?? staticPath(address);
      if (!fs.existsSync(abs)) { bad.push(`${address}: its caller ${caller} does not exist`); continue; }
      if (!isCode(caller) || caller.endsWith('.d.ts')) { bad.push(`${address}: its caller ${caller} is not a code file`); continue; }
      if (TEST_FILE.test(caller)) { bad.push(`${address}: its caller ${caller} is a test`); continue; }
      if (/^(src|server)\//.test(caller) && !reached.has(abs)) { bad.push(`${address}: its caller ${caller} is not reached from any listed address`); continue; }
      if (!fs.readFileSync(abs, 'utf8').includes(needle)) { bad.push(`${address}: its caller ${caller} does not use "${needle}" outside its comments`); continue; }
      const { literals, identifiers } = codeTexts(abs);
      if (!literals.some((t) => t.includes(needle)) && !identifiers.has(needle)) bad.push(`${address}: its caller ${caller} does not use "${needle}" outside its comments`);
    }
  }
  return bad;
}

/**
 * Checks the addresses and builds the import graph of the repository at `root`; returns what is
 * unlisted, stale or unreachable. `keep` maps repo-relative paths to the reason they are kept;
 * `entries` is the address list (scripts/tools/entries.mjs by default).
 * @param {{ root?: string, keep?: Record<string, string>, entries?: { pages: Record<string, string>, api: Record<string, any> } }} [options]
 */
export function analyse({ root = REPO_ROOT, keep = KEEP, entries = { pages: PAGES, api: API } } = {}) {
  const rel = (abs) => path.relative(root, abs).split(path.sep).join('/');

  /** Resolves an import specifier from `fromFile`, or returns null for packages. */
  const resolveSpecifier = (spec, fromFile) => {
    const clean = spec.split('?')[0];
    if (clean.startsWith('@/')) return tryFile(path.join(root, 'src', clean.slice(2)));
    if (clean.startsWith('./') || clean.startsWith('../')) return tryFile(path.resolve(path.dirname(fromFile), clean));
    return null;
  };

  /** Paths under src/ or server/ named by root config files and package.json scripts. */
  const configEntries = () => {
    const found = [];
    const pathLike = /['"`](\.?\/?(?:src|server)\/[^'"`\s]+)['"`]/g;
    for (const name of fs.readdirSync(root)) {
      if (!CONFIG_FILE.test(name)) continue;
      const abs = path.join(root, name);
      for (const spec of readImports(abs).specs) {
        const target = resolveSpecifier(spec, abs);
        if (target) found.push(target);
      }
      for (const m of fs.readFileSync(abs, 'utf8').matchAll(pathLike)) {
        const target = tryFile(path.join(root, m[1]));
        if (target) found.push(target);
      }
    }
    const pkgFile = path.join(root, 'package.json');
    const pkg = fs.existsSync(pkgFile) ? JSON.parse(fs.readFileSync(pkgFile, 'utf8')) : {};
    for (const script of Object.values(pkg.scripts ?? {})) {
      for (const m of String(script).matchAll(/(?:^|\s)(\.?\/?(?:src|server)\/\S+)/g)) {
        const target = tryFile(path.join(root, m[1]));
        if (target) found.push(target);
      }
    }
    return found;
  };

  const files = SCAN_DIRS.flatMap((d) => walk(path.join(root, d)));
  const addresses = checkAddresses(root, files, entries);
  const starts = new Set(addresses.starts);
  for (const file of files) {
    const base = path.basename(file);
    if (TEST_FILE.test(base) && rel(file).startsWith('src/')) starts.add(file);
    else if (base.endsWith('.d.ts')) starts.add(file);
  }
  for (const name of ROOT_ENTRY_NAMES) {
    for (const dir of [path.join(root, 'src'), root]) {
      const target = tryFile(path.join(dir, name));
      if (target && isCode(target)) starts.add(target);
    }
  }
  for (const target of configEntries()) if (isCode(target)) starts.add(target);

  const unresolved = [];
  const visit = (starts, reached) => {
    const queue = [...starts];
    while (queue.length) {
      const file = queue.pop();
      if (reached.has(file)) continue;
      reached.add(file);
      const { specs, prefixes } = readImports(file);
      for (const spec of specs) {
        const target = resolveSpecifier(spec, file);
        if (target) {
          if (isCode(target) && !reached.has(target)) queue.push(target);
        } else if (spec.startsWith('.') || spec.startsWith('@/')) {
          unresolved.push(`${rel(file)} -> ${spec}`);
        }
      }
      for (const prefix of prefixes) {
        const dir = prefix.startsWith('@/') ? path.join(root, 'src', prefix.slice(2)) : path.resolve(path.dirname(file), prefix);
        for (const f of walk(dir)) if (!reached.has(f)) queue.push(f);
      }
    }
    return reached;
  };

  const reached = visit(starts, new Set());
  const unreachable = files.filter((f) => !reached.has(f)).map(rel).sort();
  const staleKeep = Object.keys(keep).filter((f) => !unreachable.includes(f));
  const keepStarts = Object.keys(keep).filter((f) => !staleKeep.includes(f)).map((f) => path.join(root, f));
  const keptClosure = visit(keepStarts, new Set(reached));
  return {
    scanned: files.length,
    entries: starts.size,
    reached: reached.size,
    unlisted: addresses.unlisted,
    staleEntries: addresses.staleEntries,
    badEntries: [...addresses.badEntries, ...checkCallers(root, entries.api, reached)].sort(),
    dead: unreachable.filter((f) => !keptClosure.has(path.join(root, f))),
    kept: unreachable.filter((f) => keptClosure.has(path.join(root, f))),
    staleKeep,
    unresolved: [...new Set(unresolved)].sort(),
  };
}

/** True when the result must fail the check. */
export const failed = (result) =>
  result.unlisted.length + result.staleEntries.length + result.badEntries.length + result.dead.length + result.staleKeep.length > 0;


function main() {
  const args = new Set(process.argv.slice(2));
  const result = analyse();
  const lineCount = (relPath) => fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8').split('\n').length;
  if (args.has('--json')) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    const show = (f) => (args.has('--lines') ? `${String(lineCount(f)).padStart(6)}  ${f}` : `  ${f}`);
    console.log(`Scanned ${result.scanned} files from ${result.entries} entry points; ${result.reached} reachable.`);
    const pages = result.unlisted.filter((u) => u.kind === 'page');
    const apis = result.unlisted.filter((u) => u.kind === 'api');
    if (pages.length) {
      console.log(`\nPage without a reason (${pages.length}). Delete it, or add its address to PAGES in scripts/tools/entries.mjs with who reaches it and why:`);
      for (const u of pages) console.log(`  ${u.address}  (${u.file})`);
    }
    if (apis.length) {
      console.log(`\nAPI route without a caller (${apis.length}). Delete it, or add it to API in scripts/tools/entries.mjs with the file or service that calls it:`);
      for (const u of apis) console.log(`  ${u.address}  (${u.file})`);
    }
    if (result.staleEntries.length) {
      console.log(`\nListed addresses with no page or route; remove them from scripts/tools/entries.mjs (${result.staleEntries.length}):`);
      for (const a of result.staleEntries) console.log(`  ${a}`);
    }
    if (result.badEntries.length) {
      console.log(`\nEntries in scripts/tools/entries.mjs that do not hold (${result.badEntries.length}):`);
      for (const b of result.badEntries) console.log(`  ${b}`);
    }
    if (result.unresolved.length) {
      console.log(`\nImports that point at a missing file (${result.unresolved.length}; not an error here, tsc reports them):`);
      for (const u of result.unresolved) console.log(`  ${u}`);
    }
    if (result.kept.length) {
      console.log(`\nUnreachable but kept for a later work package (${result.kept.length}):`);
      for (const f of result.kept) console.log(`  ${f}  (${KEEP[f] ?? 'imported only by a kept file'})`);
    }
    if (result.staleKeep.length) {
      console.log(`\nKEEP entries that are missing or now reachable; remove them from scripts/tools/unreachable.mjs (${result.staleKeep.length}):`);
      for (const f of result.staleKeep) console.log(`  ${f}`);
    }
    const planned = Object.entries(API).filter(([, e]) => e.planned && !e.callers?.length && !e.external);
    if (planned.length && !result.unlisted.length) {
      console.log(`\nAPI routes with no caller yet, kept for a planned package (${planned.length}):`);
      for (const [a, e] of planned) console.log(`  ${a}  (${e.planned})`);
    }
    if (result.dead.length) {
      console.log(`\nUnreachable files (${result.dead.length}). Delete them, import them, or add them to KEEP with a reason:`);
      for (const f of result.dead) console.log(show(f));
      if (args.has('--lines')) console.log(`${String(result.dead.reduce((n, f) => n + lineCount(f), 0)).padStart(6)}  total`);
    } else {
      console.log('\nNo unreachable files.');
    }
    if (!failed(result)) console.log('Every page, route and metadata file has a listed address; every API route a caller.');
  }
  process.exitCode = failed(result) ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
