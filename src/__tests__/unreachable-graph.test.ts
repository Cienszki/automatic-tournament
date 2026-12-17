// @vitest-environment node
// Tests for scripts/tools/unreachable.mjs, the check CI runs to keep retired screens and dead files
// out of src/: every address needs a reason (scripts/tools/entries.mjs), every API route a caller,
// and every file an import path from a listed address. Each test builds a tiny repository in a
// temp folder.
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { addressOf, analyse, failed } from '../../scripts/tools/unreachable.mjs';

type ApiEntry = { callers?: Array<string | { file: string; via: string }>; via?: string; external?: string; planned?: string; reason: string };
type Entries = { pages: Record<string, string>; api: Record<string, ApiEntry> };
type Result = {
  unlisted: { address: string; file: string; kind: 'page' | 'api' }[];
  staleEntries: string[];
  badEntries: string[];
  dead: string[];
  kept: string[];
  staleKeep: string[];
  unresolved: string[];
};

const roots: string[] = [];

function repo(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'unreachable-'));
  roots.push(root);
  for (const [rel, text] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  }
  return root;
}

/** Every address of the fixture listed, API routes with an external caller: tests of the import graph. */
function everyAddress(root: string): Entries {
  const entries: Entries = { pages: {}, api: {} };
  const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
  const app = path.join(root, 'src', 'app');
  if (!fs.existsSync(app)) return entries;
  for (const file of walk(app)) {
    const at = addressOf(path.relative(app, file).split(path.sep).join('/'));
    if (!at) continue;
    if (at.api) entries.api[at.address] = { external: 'a test', reason: 'a test' };
    else entries.pages[at.address] = 'a test';
  }
  return entries;
}

const run = (root: string, keep: Record<string, string> = {}, entries: Entries = everyAddress(root)): Result =>
  analyse({ root, keep, entries });

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('unreachable.mjs', () => {
  it('follows the @/ alias, relative paths, index files, type imports, dynamic import() and require()', () => {
    const root = repo({
      'src/app/page.tsx': [
        "import { a } from '@/lib/a';",
        "import type { T } from '../types';",
        "const B = dynamic(() => import('@/components/b'));",
        "const c = require('./c');",
      ].join('\n'),
      'src/lib/a.ts': "export * from './nested';",
      'src/lib/nested/index.ts': 'export const a = 1;',
      'src/types.ts': 'export type T = 1;',
      'src/components/b.tsx': 'export default 1;',
      'src/app/c.js': 'module.exports = 1;',
      'src/lib/orphan.ts': '// nobody imports me',
    });
    expect(run(root).dead).toEqual(['src/lib/orphan.ts']);
  });

  it('ignores imports inside comments and strings', () => {
    const root = repo({
      'src/app/page.tsx': "// import '@/lib/x';\nconst s = \"import('@/lib/x')\";",
      'src/lib/x.ts': 'export {};',
    });
    expect(run(root).dead).toEqual(['src/lib/x.ts']);
  });

  it('starts from listed addresses and the layouts around them, middleware, instrumentation, tests and .d.ts files', () => {
    const root = repo({
      'src/app/[slug]/layout.tsx': "import '@/lib/l';",
      'src/app/[slug]/page.tsx': '',
      'src/app/api/x/route.ts': "import '@/lib/r';",
      'src/app/sitemap.ts': "import '@/lib/s';",
      'src/app/opengraph-image.tsx': "import '@/lib/o';",
      'src/app/_private/page.tsx': "import '@/lib/p';",
      'src/app/helpers.ts': "import '@/lib/h';",
      'src/middleware.ts': "import '@/lib/m';",
      'src/instrumentation.ts': "import '@/lib/i';",
      'src/__tests__/x.test.ts': "import '@/lib/t';",
      'src/types/global.d.ts': 'declare const g: number;',
      ...Object.fromEntries(['l', 'r', 's', 'o', 'p', 'h', 'm', 'i', 't'].map((n) => [`src/lib/${n}.ts`, 'export {};'])),
    });
    expect(run(root).dead).toEqual([
      'src/app/_private/page.tsx',
      'src/app/helpers.ts',
      'src/lib/h.ts',
      'src/lib/p.ts',
    ]);
  });

  it('starts from paths named in root config files and package.json scripts', () => {
    const root = repo({
      'next.config.mjs': "const withIntl = createNextIntlPlugin('./src/i18n/request.ts');",
      'package.json': JSON.stringify({ scripts: { dev: 'tsx src/ai/dev.ts' } }),
      'src/i18n/request.ts': 'export {};',
      'src/ai/dev.ts': 'export {};',
    });
    expect(run(root).dead).toEqual([]);
  });

  it('counts every file under the static prefix of a template-literal import as reached', () => {
    const root = repo({
      'src/app/page.tsx': 'const m = await import(`../locales/${lang}.ts`);',
      'src/locales/pl.ts': 'export {};',
      'src/locales/en.ts': 'export {};',
    });
    expect(run(root).dead).toEqual([]);
  });

  it('follows files outside src/ reached by a relative import, and reports server/ files nobody imports', () => {
    const root = repo({
      'src/app/api/x/route.ts': "import '../../../../server/lib/used';",
      'server/lib/used.ts': 'export {};',
      'server/lib/unused.ts': 'export {};',
    });
    expect(run(root).dead).toEqual(['server/lib/unused.ts']);
  });

  it('keeps KEEP entries and the files only they import, and flags stale entries', () => {
    const root = repo({
      'src/app/page.tsx': "import '@/lib/live';",
      'src/lib/live.ts': 'export {};',
      'src/lib/kept.ts': "import './kept-dep';",
      'src/lib/kept-dep.ts': 'export {};',
    });
    const result = run(root, {
      'src/lib/kept.ts': 'a later package reads it',
      'src/lib/live.ts': 'stale: reachable',
      'src/lib/gone.ts': 'stale: missing',
    });
    expect(result.dead).toEqual([]);
    expect(result.kept).toEqual(['src/lib/kept-dep.ts', 'src/lib/kept.ts']);
    expect(result.staleKeep.sort()).toEqual(['src/lib/gone.ts', 'src/lib/live.ts']);
  });

  it('reports imports that point at a missing file', () => {
    const root = repo({ 'src/app/page.tsx': "import '@/lib/missing';" });
    expect(run(root).unresolved).toEqual(['src/app/page.tsx -> @/lib/missing']);
  });

  it('passes on this repository: every address listed, every API route called, no dead file', () => {
    const result = analyse();
    expect(result.unlisted).toEqual([]);
    expect(result.staleEntries).toEqual([]);
    expect(result.badEntries).toEqual([]);
    expect(result.dead).toEqual([]);
    expect(result.staleKeep).toEqual([]);
    expect(failed(result)).toBe(false);
  }, 60_000); // reads the whole tree; under a full parallel run it takes longer than vitest's 5 s
});

describe('addresses (WP-70)', () => {
  it('turns files under src/app into the addresses they answer at', () => {
    expect(addressOf('page.tsx')).toMatchObject({ address: '/', api: false });
    expect(addressOf('[tournamentSlug]/(legacy)/caster/page.tsx')).toMatchObject({ address: '/[tournamentSlug]/caster', folder: '/[tournamentSlug]/(legacy)/caster' });
    expect(addressOf('api/fantasy/lineup/[userId]/route.ts')).toMatchObject({ address: '/api/fantasy/lineup/[userId]', api: true });
    expect(addressOf('sitemap.ts')?.address).toBe('/sitemap.xml');
    expect(addressOf('robots.ts')?.address).toBe('/robots.txt');
    expect(addressOf('[tournamentSlug]/opengraph-image.tsx')?.address).toBe('/[tournamentSlug]/opengraph-image');
    expect(addressOf('[tournamentSlug]/layout.tsx')).toBeNull();
    expect(addressOf('_private/page.tsx')).toBeNull();
    expect(addressOf('api/v1/x/route.db.test.ts')).toBeNull();
  });

  it('fails on a page without a reason, and the files only it imports are dead', () => {
    const root = repo({
      'src/app/[t]/page.tsx': '',
      'src/app/[t]/(legacy)/about/page.tsx': "import '@/components/AboutText';",
      'src/components/AboutText.tsx': 'export {};',
    });
    const result = run(root, {}, { pages: { '/[t]': 'the main site' }, api: {} });
    expect(result.unlisted).toEqual([{ address: '/[t]/about', file: 'src/app/[t]/(legacy)/about/page.tsx', kind: 'page' }]);
    expect(result.dead).toEqual(['src/app/[t]/(legacy)/about/page.tsx', 'src/components/AboutText.tsx']);
    expect(failed(result)).toBe(true);
  });

  it('fails on an API route without a caller', () => {
    const root = repo({ 'src/app/api/twitch/live/route.ts': 'export async function GET() {}' });
    const result = run(root, {}, { pages: {}, api: {} });
    expect(result.unlisted).toEqual([{ address: '/api/twitch/live', file: 'src/app/api/twitch/live/route.ts', kind: 'api' }]);
    expect(failed(result)).toBe(true);
  });

  it('fails on an API entry that names no caller, or a caller that does not call it', () => {
    const root = repo({
      'src/app/page.tsx': "import '@/components/Uses';",
      'src/app/api/a/route.ts': '',
      'src/app/api/b/[id]/route.ts': '',
      'src/app/api/c/route.ts': '',
      'src/app/api/d/route.ts': '',
      'src/app/api/e/route.ts': '',
      'src/components/Uses.tsx': 'fetch(`/api/b/${id}`); fetch(base + "/d"); const url = process.env.E_URL;',
    });
    const result = run(root, {}, {
      pages: { '/': 'home' },
      api: {
        '/api/a': { reason: 'nobody named' },
        '/api/b/[id]': { callers: ['src/components/Uses.tsx'], reason: 'called with an id' },
        '/api/c': { callers: ['src/components/Uses.tsx', 'src/components/Gone.tsx'], reason: 'not called' },
        '/api/d': { callers: ['src/components/Uses.tsx'], via: '/d', reason: 'the caller builds the path' },
        '/api/e': { callers: [{ file: 'src/components/Uses.tsx', via: 'E_URL' }], reason: 'the address comes from a variable' },
      },
    });
    expect(result.badEntries).toEqual([
      '/api/a: names no caller (callers, external or planned)',
      '/api/c: its caller src/components/Gone.tsx does not exist',
      '/api/c: its caller src/components/Uses.tsx does not use "/api/c" outside its comments',
    ]);
    expect(failed(result)).toBe(true);
  });

  it('does not take a comment, a test, a document or an unreached file for a caller', () => {
    const root = repo({
      'src/app/page.tsx': "import '@/lib/talks';",
      'src/app/api/ghost/route.ts': '',
      'src/lib/talks.ts': '// fetches /api/ghost\n/* and /api/ghost again */\nexport const x = 1;',
      'src/lib/ghost.test.ts': "fetch('/api/ghost');",
      'src/lib/orphan.ts': "fetch('/api/ghost');",
      'docs/notes.md': 'The page calls /api/ghost.',
    });
    const result = run(root, {}, {
      pages: { '/': 'home' },
      api: { '/api/ghost': { callers: ['src/lib/talks.ts', 'src/lib/ghost.test.ts', 'docs/notes.md', 'src/lib/orphan.ts'], reason: 'claims' } },
    });
    expect(result.badEntries).toEqual([
      '/api/ghost: its caller docs/notes.md is not a code file',
      '/api/ghost: its caller src/lib/ghost.test.ts is a test',
      '/api/ghost: its caller src/lib/orphan.ts is not reached from any listed address',
      '/api/ghost: its caller src/lib/talks.ts does not use "/api/ghost" outside its comments',
    ]);
  });

  it('accepts an external caller in a few words or a planned package with a roadmap heading', () => {
    const root = repo({
      'docs/overhaul/ROADMAP.md': '# Roadmap\n\n### WP-16. Fantasy\n',
      'src/app/api/login/callback/route.ts': '',
      'src/app/api/fantasy/route.ts': '',
    });
    const result = run(root, {}, {
      pages: {},
      api: {
        '/api/login/callback': { external: 'Discord sends the browser back', reason: 'signing in' },
        '/api/fantasy': { planned: 'WP-16', reason: 'switched on by an organizer' },
      },
    });
    expect(result.badEntries).toEqual([]);
    expect(failed(result)).toBe(false);
  });

  it('fails on a planned package that has no roadmap heading and on an external caller that names nobody', () => {
    const root = repo({
      'docs/overhaul/ROADMAP.md': '### WP-16. Fantasy\n',
      'src/app/api/a/route.ts': '',
      'src/app/api/b/route.ts': '',
      'src/app/api/c/route.ts': '',
    });
    const result = run(root, {}, {
      pages: {},
      api: {
        '/api/a': { planned: 'someday', reason: 'maybe' },
        '/api/b': { planned: 'WP-99', reason: 'maybe' },
        '/api/c': { external: '-', reason: 'someone' },
      },
    });
    expect(result.badEntries).toEqual([
      '/api/a: planned names no work package (WP-NN)',
      '/api/b: planned names WP-99, which has no heading in docs/overhaul/ROADMAP.md',
      '/api/c: external caller "-" does not say who calls it',
    ]);
  });

  it('fails on a listed address with no page, and on a listed page without a reason', () => {
    const root = repo({ 'src/app/[t]/page.tsx': '' });
    const result = run(root, {}, { pages: { '/[t]': '', '/[t]/news': 'retired' }, api: {} });
    expect(result.staleEntries).toEqual(['/[t]/news']);
    expect(result.badEntries).toEqual(['/[t]: no reason']);
    expect(failed(result)).toBe(true);
  });

  it('reaches the layout and error files of a folder only when it holds a listed address', () => {
    const root = repo({
      'src/app/layout.tsx': '',
      'src/app/not-found.tsx': '',
      'src/app/[t]/page.tsx': '',
      'src/app/old/layout.tsx': '',
      'src/app/old/error.tsx': '',
    });
    expect(run(root, {}, { pages: { '/[t]': 'the main site' }, api: {} }).dead).toEqual(['src/app/old/error.tsx', 'src/app/old/layout.tsx']);
  });
});
