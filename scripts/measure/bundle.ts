// What script each page sends, read from the built files (no browser): the files a first view loads,
// compressed as the server sends them, the modules that fill them, and what a page may still load later.
// Needs a build made with BUNDLE_REPORT=on (scripts/measure/bundle-plugin.mjs writes .next/bundle.json).

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import ts from 'typescript';
import { round } from './lib';

interface Part { name: string; size: number }
export interface BundleReport {
  entries: Record<string, { first: string[]; later: string[] }>;
  files: Record<string, Record<string, Part[]>>;
}

export interface Page {
  /** As a visitor's address reads, with its parameters: `/[tournamentSlug]/teams`. */
  route: string;
  /** The entry of the build: `app/[tournamentSlug]/(site)/teams/page`. */
  entry: string;
  /** Files of the first view: the page, every layout around it, and the error and not-found pages beside them. */
  first: string[];
  /** Files that only an `import()` in one of them asks for. */
  later: string[];
}

/** The parts of a page's address: route groups, parallel slots and intercepted segments are not in it. */
export function routeOf(entry: string): string {
  const parts = entry.replace(/^app\//, '').replace(/\/?page$/, '').split('/').filter((p) => p && !/^\(.*\)$/.test(p) && !p.startsWith('@'));
  return `/${parts.join('/')}`;
}

const isPage = (entry: string): boolean => /^app\/(.*\/)?page$/.test(entry) && !/(^|\/)(@|\(\.)/.test(entry);

/** Every page of the build with the files of its first view. Redirects and icons have no page here. */
export function pagesOf({ entries }: BundleReport): Page[] {
  return Object.keys(entries).filter(isPage).map((entry) => {
    const folders = entry.split('/').slice(0, -1);
    const around = folders.flatMap((_, i) => {
      const folder = folders.slice(0, i + 1).join('/');
      return ['layout', 'template', 'error', 'loading', 'not-found', 'default'].map((f) => `${folder}/${f}`);
    });
    const used = ['main-app', 'app/global-error', ...around, entry].flatMap((e) => entries[e] ?? []);
    const first = [...new Set(used.flatMap((e) => e.first))];
    return { route: routeOf(entry), entry, first, later: [...new Set(used.flatMap((e) => e.later))].filter((f) => !first.includes(f)) };
  }).sort((a, b) => a.route.localeCompare(b.route));
}

/** Packages that read or write Firebase's data from the browser; sign-in (`firebase/auth`) is not one. */
const DATA_SDK = /^node_modules\/(@firebase\/(firestore|storage|functions|database)|firebase\/(firestore|storage|functions|database))(-compat)?\//;
export const isDataSdk = (module: string): boolean => DATA_SDK.test(module);

export class Bundle {
  private readonly sizes = new Map<string, number>();
  readonly pages: Page[];

  constructor(private readonly folder: string, readonly report: BundleReport) { this.pages = pagesOf(report); }

  static read(folder = '.next'): Bundle {
    const file = path.join(folder, 'bundle.json');
    if (!fs.existsSync(file)) throw new Error(`${file} is missing: build with BUNDLE_REPORT=on (npm run budgets:build)`);
    return new Bundle(folder, JSON.parse(fs.readFileSync(file, 'utf8')) as BundleReport);
  }

  private text(file: string): string { return fs.readFileSync(path.join(this.folder, file), 'utf8'); }

  /** Compressed size in bytes. */
  size(file: string): number {
    let size = this.sizes.get(file);
    if (size === undefined) this.sizes.set(file, size = zlib.gzipSync(this.text(file)).length);
    return size;
  }

  kB(files: readonly string[]): number { return round(files.reduce((sum, f) => sum + this.size(f), 0) / 1000); }

  modulesOf(file: string): string[] { return Object.values(this.report.files[file] ?? {}).flat().map((m) => m.name); }

  /** Modules of the data SDK that a page sends, or may load later. */
  dataSdk(page: Page): string[] {
    return [...new Set([...page.first, ...page.later].flatMap((f) => this.modulesOf(f)))].filter(isDataSdk);
  }

  /**
   * The modules in some files, largest first, in compressed bytes: each module's share of its file by its
   * minified length. webpack joins small modules into one; that one is divided by the length of the sources.
   */
  modules(files: readonly string[]): { name: string; bytes: number }[] {
    const total = new Map<string, number>();
    for (const file of files) {
      const text = this.text(file);
      const lengths = moduleLengths(text);
      const sum = [...lengths.values()].reduce((a, b) => a + b, 0) || 1;
      for (const [id, parts] of Object.entries(this.report.files[file] ?? {})) {
        const share = ((lengths.get(id) ?? 0) / sum) * this.size(file);
        const sources = parts.reduce((a, p) => a + p.size, 0) || 1;
        for (const p of parts) total.set(p.name, (total.get(p.name) ?? 0) + (share * p.size) / sources);
      }
    }
    return [...total].map(([name, bytes]) => ({ name, bytes: Math.round(bytes) })).sort((a, b) => b.bytes - a.bytes);
  }

  /** The same by package, and by folder for our own code. */
  packages(files: readonly string[]): { name: string; bytes: number }[] {
    const total = new Map<string, number>();
    for (const { name, bytes } of this.modules(files)) {
      const key = packageOf(name);
      total.set(key, (total.get(key) ?? 0) + bytes);
    }
    return [...total].map(([name, bytes]) => ({ name, bytes })).sort((a, b) => b.bytes - a.bytes);
  }
}

export function packageOf(module: string): string {
  const inModules = /^node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(module);
  if (inModules) return inModules[1];
  return module.split('/').slice(0, 3).join('/');
}

/** How long each module of a built file is, by its id: the file is `push([[chunk], { id: (a, b, c) => { … } }])`. */
export function moduleLengths(text: string): Map<string, number> {
  const out = new Map<string, number>();
  const source = ts.createSourceFile('chunk.js', text, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
  const visit = (node: ts.Node): boolean => {
    if (ts.isCallExpression(node) && ts.isArrayLiteralExpression(node.arguments[0] ?? node)) {
      const modules = (node.arguments[0] as ts.ArrayLiteralExpression).elements[1];
      if (modules && ts.isObjectLiteralExpression(modules)) {
        for (const p of modules.properties) {
          if (p.name && (ts.isNumericLiteral(p.name) || ts.isStringLiteral(p.name) || ts.isIdentifier(p.name))) out.set(p.name.text, p.end - p.pos);
        }
        return true;
      }
    }
    return ts.forEachChild(node, (child) => visit(child) || undefined) ?? false;
  };
  visit(source);
  return out;
}
