// @vitest-environment node
// Proof that the lint really fails: for every boundary and size rule of WP-07, a small snippet that
// breaks it, linted with the repository's own eslint.config.mjs under a made-up path, must fail with
// that rule's id; and a neighbouring snippet that keeps the rule must pass it. No file is written.
import path from 'node:path';
import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';
import { resolveTarget } from './boundaries.mjs';

const ROOT = path.resolve(__dirname, '../../..');
let eslint: ESLint;

beforeAll(() => {
  eslint = new ESLint({ cwd: ROOT, overrideConfigFile: path.join(ROOT, 'eslint.config.mjs') });
}, 60_000);

async function ruleIds(file: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: path.join(ROOT, file) });
  return result.messages.filter((m) => m.severity === 2).map((m) => m.ruleId ?? 'parse-error');
}

interface Case {
  rule: string;
  file: string;
  bad: string;
  good: string;
  /** Where `good` lives, when the point is that the same import is fine in another file. */
  goodFile?: string;
}

const CASES: Case[] = [
  {
    rule: 'boundaries/no-firebase-data-sdk',
    file: 'src/features/teams/queries.ts',
    bad: "import { getDocs } from 'firebase/firestore';\nexport const x = getDocs;\n",
    good: "import { getDb } from '@/platform/db';\nexport const x = getDb;\n",
  },
  {
    rule: 'boundaries/no-firebase-data-sdk',
    file: 'src/platform/cache/x.ts',
    bad: "import { db } from '@/lib/firebase';\nexport const x = db;\n",
    good: "import { tags } from './tags';\nexport const x = tags;\n",
  },
  {
    rule: 'boundaries/firebase-admin-only-in-auth-and-files',
    file: 'src/features/teams/commands.ts',
    bad: "import { getAuth } from 'firebase-admin/auth';\nexport const x = getAuth;\n",
    good: "import { getAuth } from 'firebase-admin/auth';\nexport const x = getAuth;\n",
    goodFile: 'src/platform/auth/custom-token.ts',
  },
  {
    rule: 'boundaries/database-driver-only-in-platform-db',
    file: 'src/features/stats/queries.ts',
    bad: "import postgres from 'postgres';\nexport const sql = postgres('postgres://x');\n",
    good: "import postgres from 'postgres';\nexport const sql = postgres;\n",
    goodFile: 'src/platform/db/client.ts',
  },
  {
    rule: 'boundaries/database-driver-only-in-platform-db',
    file: 'src/app/api/v1/x/route.ts',
    bad: "import { drizzle } from 'drizzle-orm/postgres-js';\nexport const db = drizzle;\n",
    good: "import type { Transaction } from '@electric-sql/pglite';\nexport type T = Transaction;\n",
  },
  {
    rule: 'boundaries/database-client-only-in-queries-and-commands',
    file: 'src/features/teams/components/TeamCard.tsx',
    bad: "import { getDb } from '@/platform/db';\nexport const x = getDb;\n",
    good: "import { getDb } from '@/platform/db';\nexport const x = getDb;\n",
    goodFile: 'src/features/teams/commands.ts',
  },
  {
    rule: 'boundaries/database-client-only-in-queries-and-commands',
    file: 'src/app/sitemap.ts',
    bad: "import { eq } from 'drizzle-orm';\nexport const x = eq;\n",
    good: "import type { Db } from '@/platform/db';\nexport type X = Db;\n",
  },
  {
    rule: 'boundaries/database-client-only-in-queries-and-commands',
    file: 'src/lib/old-module.ts',
    bad: "import { scoped } from '../platform/db/scoped';\nexport const x = scoped;\n",
    good: "import { themeSchema } from '@/platform/db/schema/json';\nexport const x = themeSchema;\n",
  },
  {
    rule: 'boundaries/platform-imports-no-feature',
    file: 'src/platform/http/x.ts',
    bad: "import { getTeamList } from '@/features/teams/queries';\nexport const x = getTeamList;\n",
    good: "import { tags } from '@/platform/cache';\nexport const x = tags;\n",
  },
  {
    rule: 'boundaries/platform-imports-no-feature',
    file: 'src/platform/auth/x.ts',
    bad: "import { count } from '../../lib/plural';\nexport const x = count;\n",
    good: "import { log } from '../log';\nexport const x = log;\n",
  },
  {
    rule: 'boundaries/platform-imports-no-feature',
    file: 'src/platform/cache/y.ts',
    bad: "import { Button } from '@/components/ui/button';\nexport const x = Button;\n",
    good: "export const x = 1;\n",
  },
  {
    rule: 'boundaries/feature-imports-other-feature-index-only',
    file: 'src/features/teams/domain/x.ts',
    bad: "import { matchRow } from '@/features/schedule/testing';\nexport const x = matchRow;\n",
    good: "import { matchRow } from '@/features/schedule/testing';\nexport const x = matchRow;\n",
    goodFile: 'src/features/teams/domain/x.test.ts',
  },
  {
    rule: 'boundaries/feature-imports-other-feature-index-only',
    file: 'src/features/stats/domain/standings.ts',
    bad: "import { rank } from '@/features/formats/domain/ranking/engine';\nexport const x = rank;\n",
    good: "import { rank } from '@/features/formats';\nexport const x = rank;\n",
  },
  {
    rule: 'boundaries/feature-imports-other-feature-index-only',
    file: 'src/features/teams/components/TeamsView.tsx',
    bad: "import { themeCssVariables } from '../../tournaments/domain/theme';\nexport const x = themeCssVariables;\n",
    good: "import { buildTeamList } from '../domain/team-list';\nexport const x = buildTeamList;\n",
  },
  {
    rule: 'boundaries/feature-imports-other-feature-index-only',
    file: 'src/features/schedule/components/schedule/visitor.tsx',
    bad: "import { useFrame } from '@/features/site/components/frame-context';\nexport const x = useFrame;\n",
    good: "import { useFrame } from '@/features/site/frame';\nexport const x = useFrame;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/formats/domain/x.ts',
    bad: "import { getDb } from '@/platform/db';\nexport const x = getDb;\n",
    good: "import { Invalid } from '@/platform/errors/app-errors';\nexport const x = Invalid;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/formats/domain/y.ts',
    bad: "import { useState } from 'react';\nexport const x = useState;\n",
    good: "import { z } from 'zod';\nexport const x = z;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/formats/domain/z.ts',
    bad: "import { cachedQuery } from '@/platform/cache';\nexport const x = cachedQuery;\n",
    good: "import type { Theme } from '@/platform/db/schema/json';\nexport type X = Theme;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/formats/domain/w.ts',
    bad: "import { notFound } from 'next/navigation';\nexport const x = notFound;\n",
    good: "export const x = 1;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/formats/domain/v.ts',
    bad: "import { log } from '@/platform/log';\nexport const x = log;\n",
    good: "import { count } from '@/lib/plural';\nexport const x = count;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/formats/domain/u.ts',
    bad: "import { reportError } from '@/platform/errors';\nexport const x = reportError;\n",
    good: "import { NotFound } from '../../../platform/errors/app-errors';\nexport const x = NotFound;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/cards/domain/t.ts',
    bad: "import { siteUrl } from '@/platform/origins';\nexport const x = siteUrl;\n",
    good: "import type { GCard } from '@/lib/card-lab/cards';\nexport type X = GCard;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/stats/domain/s.ts',
    bad: "import { mergeAccounts } from '@/server/accounts/merge';\nexport const x = mergeAccounts;\n",
    good: "import { buildSeason } from '@/lib/stats-lab/season';\nexport const x = buildSeason;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/stats/domain/r.ts',
    bad: "import { db } from '@/lib/firebase';\nexport const x = db;\n",
    good: "export const x = 1;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/stats/domain/q.ts',
    bad: "import { saveGame } from '@/lib/pdl-admin-actions';\nexport const x = saveGame;\n",
    good: "export const x = 2;\n",
  },
  {
    rule: 'boundaries/domain-is-pure',
    file: 'src/features/stats/domain/p.ts',
    bad: "import { routes } from '@/platform/routing';\nexport const x = routes;\n",
    good: "export const x = 3;\n",
  },
  {
    rule: 'boundaries/database-driver-only-in-platform-db',
    file: 'src/features/stats/queries.ts',
    bad: "import pg = require('postgres');\nexport const sql = pg;\n",
    good: "import type pg = require('postgres');\nexport type Sql = pg.Sql;\n",
  },
  {
    rule: 'boundaries/no-prototype-imports',
    file: 'src/features/site/domain/places.ts',
    bad: "import { pathOf } from '@/app/prototype/navigation/_shared/places';\nexport const x = pathOf;\n",
    good: "import { pathOf } from './places';\nexport const x = pathOf;\n",
    goodFile: 'src/app/prototype/navigation/_shared/other.ts',
  },
  {
    rule: 'boundaries/no-prototype-imports',
    file: 'src/app/[tournamentSlug]/(site)/layout.tsx',
    bad: "import { Rail5 } from '../../prototype/navigation/_designs/v10-klasyka-z-boku/rail';\nexport const x = Rail5;\n",
    good: "import { Rail } from '@/features/site';\nexport const x = Rail;\n",
  },
  {
    rule: 'no-restricted-syntax',
    file: 'src/features/teams/actions.ts',
    bad: "'use server';\nexport async function save() { return 1; }\n",
    good: "export async function save() { return 1; }\n",
  },
  {
    rule: 'no-console',
    file: 'src/platform/cache/z.ts',
    bad: "export function f() { console.log('x'); }\n",
    good: "import { log } from '@/platform/log';\nexport function f() { log.info('cache.x'); }\n",
  },
  {
    rule: '@typescript-eslint/no-explicit-any',
    file: 'src/features/teams/domain/any.ts',
    bad: 'export const f = (x: any) => x;\n',
    good: 'export const f = (x: unknown) => x;\n',
  },
  {
    rule: 'max-lines',
    file: 'src/platform/cache/long.ts',
    bad: Array.from({ length: 401 }, (_, i) => `export const v${i} = ${i};`).join('\n'),
    good: Array.from({ length: 400 }, (_, i) => `export const v${i} = ${i};`).join('\n'),
  },
  {
    rule: 'max-lines-per-function',
    file: 'src/features/stats/domain/long.ts',
    bad: `export function f() {\n${Array.from({ length: 80 }, (_, i) => `  const v${i} = ${i};`).join('\n')}\n  return 0;\n}\n`,
    good: `export function f() {\n${Array.from({ length: 77 }, (_, i) => `  const v${i} = ${i};`).join('\n')}\n  return 0;\n}\n`,
  },
];

describe('the lint fails on a deliberate violation of each rule', () => {
  it.each(CASES.map((c) => [c.rule, c.file, c] as const))('%s in %s', async (rule, file, c) => {
    expect(await ruleIds(file, c.bad)).toContain(rule);
    expect(await ruleIds(c.goodFile ?? file, c.good)).not.toContain(rule);
  }, 30_000);

  it('covers every boundary rule of the plugin', async () => {
    const { BOUNDARIES } = await import('./boundaries.mjs');
    const tested = new Set(CASES.map((c) => c.rule));
    for (const id of Object.keys(BOUNDARIES)) expect(tested.has(`boundaries/${id}`), id).toBe(true);
  });

  it('leaves old code to the old rules: old folders may still use Firestore, console and server actions', async () => {
    const code = "'use server';\nimport { getDocs } from 'firebase/firestore';\nexport async function f(x: any) { console.log(x); return getDocs; }\n";
    expect(await ruleIds('src/lib/old-actions.ts', code)).toEqual([]);
  }, 30_000);

  it('lets a test of the size limits run long', async () => {
    const code = `it('x', () => {\n${Array.from({ length: 90 }, (_, i) => `  const v${i} = ${i};`).join('\n')}\n});\n`;
    expect(await ruleIds('src/features/stats/domain/long.test.ts', code)).not.toContain('max-lines-per-function');
  }, 30_000);
});

describe('resolveTarget', () => {
  it('resolves the alias and relative paths to src/..., without extension or index', () => {
    expect(resolveTarget('@/platform/db', 'src/features/a/queries.ts')).toBe('src/platform/db');
    expect(resolveTarget('../../stats/domain/x.ts', 'src/features/teams/domain/y.ts')).toBe('src/features/stats/domain/x');
    expect(resolveTarget('./index', 'src/features/teams/x.ts')).toBe('src/features/teams');
    expect(resolveTarget('firebase/firestore', 'src/x.ts')).toBe('firebase/firestore');
  });
});
