// @vitest-environment node
// Every PostgreSQL client in the repository is built with the options of ./pool-options.ts:
// `poolOptions` for the app (src/platform/db/client.ts, the only one), `scriptPoolOptions` for
// migrations, scripts and tests. Both keep pipelining and prepared statements off, without which
// Supabase's transaction pooler hangs (docs/overhaul/spikes/WP-06.md). The lint keeps the driver
// inside src/platform/db for src/; this test also covers scripts/, which the lint does not read.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SKIP = new Set(['node_modules', '.next', '.git', '_archive', 'bot-worker', 'data-exports', '.local']);

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(full, out);
    else if (/\.(ts|tsx|mjs|js|cjs)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

const CLIENT_CALL = /\bpostgres\([^;\n]*?,\s*([A-Za-z]+)\(/g;

describe('database clients', () => {
  const files = [...sourceFiles(path.join(ROOT, 'src')), ...sourceFiles(path.join(ROOT, 'scripts'))];
  const withClients = files
    .map((file) => ({ file: path.relative(ROOT, file).split(path.sep).join('/'), text: fs.readFileSync(file, 'utf8') }))
    .filter(({ text }) => /\bpostgres\(/.test(text));

  it('finds the known clients and no others', () => {
    expect(withClients.map((c) => c.file).sort()).toEqual([
      'scripts/db/open.ts',
      'scripts/import/database.ts',
      'src/platform/db/__tests__/harness.ts',
      'src/platform/db/client.ts',
      'src/platform/db/migrations.ts',
    ]);
  });

  it('builds every client with the options of pool-options.ts, and only the app client with poolOptions', () => {
    for (const { file, text } of withClients) {
      const calls = text.match(/\bpostgres\(/g)?.length ?? 0;
      const built = [...text.matchAll(CLIENT_CALL)].map((m) => m[1]);
      expect(built, file).toHaveLength(calls);
      const expected = file === 'src/platform/db/client.ts' ? 'poolOptions' : 'scriptPoolOptions';
      for (const name of built) expect(name, file).toBe(expected);
    }
  });
});
