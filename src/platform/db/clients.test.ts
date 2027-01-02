// @vitest-environment node
// Every PostgreSQL client in the repository is built with the options of ./pool-options.ts:
// `poolOptions` for the app (src/platform/db/client.ts, the only one), `scriptPoolOptions` for
// migrations, scripts and tests. Both keep pipelining and prepared statements off, without which
// Supabase's transaction pooler hangs (docs/overhaul/spikes/WP-06.md). The lint keeps the driver
// inside src/platform/db for src/; this test also covers scripts/, which the lint does not read.
//
// A client is found from the syntax tree: any call of a name bound to the `postgres` package (its
// default import, `import x = require('postgres')` or `const x = require('postgres')`), whatever
// the name, so `import pg from 'postgres'; pg(url)` is found too.
import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SKIP = new Set(['node_modules', '.next', '.git', '_archive', 'bot-worker', 'data-exports', '.local']);

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(full, out);
    else if (/\.(ts|tsx|mts|mjs|js|cjs)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

const isPostgresModule = (node: ts.Node | undefined) => !!node && ts.isStringLiteral(node) && node.text === 'postgres';
const isRequireOfPostgres = (node: ts.Node | undefined) =>
  !!node && ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'require'
  && isPostgresModule(node.arguments[0]);

/** The local names bound to the postgres package in a file. */
function postgresNames(source: ts.SourceFile): Set<string> {
  const names = new Set<string>();
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && isPostgresModule(node.moduleSpecifier) && node.importClause?.name && !node.importClause.isTypeOnly) {
      names.add(node.importClause.name.text);
    }
    if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)
      && isPostgresModule(node.moduleReference.expression) && !node.isTypeOnly) names.add(node.name.text);
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && isRequireOfPostgres(node.initializer)) names.add(node.name.text);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return names;
}

/** For each client made in a file: the name of the function that builds its options, or `?`. */
function clientOptionBuilders(fileName: string, text: string): string[] {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const names = postgresNames(source);
  const out: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && names.has(node.expression.text)) {
      const options = node.arguments[1];
      out.push(options && ts.isCallExpression(options) && ts.isIdentifier(options.expression) ? options.expression.text : '?');
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return out;
}

describe('database clients', () => {
  const clients = [...sourceFiles(path.join(ROOT, 'src')), ...sourceFiles(path.join(ROOT, 'scripts'))]
    .map((file) => ({
      file: path.relative(ROOT, file).split(path.sep).join('/'),
      builders: clientOptionBuilders(file, fs.readFileSync(file, 'utf8')),
    }))
    .filter(({ builders }) => builders.length > 0);

  it('finds the known clients and no others', () => {
    expect(clients.map((c) => c.file).sort()).toEqual([
      'scripts/db/open.ts',
      'scripts/import/database.ts',
      'src/platform/db/__tests__/harness.ts',
      'src/platform/db/client.ts',
      'src/platform/db/migrations.ts',
      'src/platform/db/testing.ts',
    ]);
  });

  it('builds every client with the options of pool-options.ts, and only the app client with poolOptions', () => {
    for (const { file, builders } of clients) {
      const expected = file === 'src/platform/db/client.ts' ? 'poolOptions' : 'scriptPoolOptions';
      for (const name of builders) expect(name, file).toBe(expected);
    }
  });

  it('finds a client under any local name, and one built without the shared options', () => {
    const text = [
      "import pg from 'postgres';",
      "import type types from 'postgres';",
      "import legacy = require('postgres');",
      "const viaRequire = require('postgres');",
      'export const a = pg(url, scriptPoolOptions());',
      'export const b = legacy(url, { max: 1 });',
      'export const c = viaRequire(url);',
      'export const d = other(url, { max: 1 });',
    ].join('\n');
    expect(clientOptionBuilders('x.ts', text)).toEqual(['scriptPoolOptions', '?', '?']);
  });
});
