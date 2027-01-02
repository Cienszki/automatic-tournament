// @vitest-environment node
// What the shell of every tournament page may load, checked on its import graph: nothing reachable
// from the root layout, the tournament layout, the frame's layout or a moved page reads Firestore (or loads the Storage
// or Functions SDK), and the root layout hands the client only the messages of its own error page,
// not the whole catalogue. The old pages in `(legacy)` are not part of the shell and are not checked.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '../../..');
const ENTRIES = [
  'src/app/layout.tsx',
  'src/app/not-found.tsx',
  'src/app/[tournamentSlug]/layout.tsx',
  'src/app/[tournamentSlug]/opengraph-image.tsx',
  'src/app/[tournamentSlug]/(site)/layout.tsx',
  'src/app/[tournamentSlug]/(site)/@sheet/default.tsx',
  'src/app/[tournamentSlug]/(site)/@sheet/(.)matches/[matchId]/page.tsx',
  'src/app/[tournamentSlug]/(site)/matches/[matchId]/page.tsx',
  'src/app/[tournamentSlug]/(site)/teams/page.tsx',
  'src/app/[tournamentSlug]/(site)/teams/[teamId]/page.tsx',
  'src/app/[tournamentSlug]/(site)/teams/[teamId]/players/[playerId]/page.tsx',
  'src/app/[tournamentSlug]/(site)/schedule/page.tsx',
  'src/app/api/v1/live/route.ts',
  'src/app/api/v1/search/route.ts',
  'src/app/api/v1/me/places/route.ts',
];
const DATA_SDK = /^(firebase|@firebase)\/(firestore|storage|functions|database)(\/|$)/;

function resolve(spec: string, from: string): string | null {
  let base: string;
  if (spec.startsWith('@/')) base = path.join(ROOT, 'src', spec.slice(2));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec);
  else return null;
  for (const candidate of [base, ...['.ts', '.tsx', '.js', '.mjs'].map((e) => base + e), ...['index.ts', 'index.tsx'].map((i) => path.join(base, i))]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

/** Every source file the entries reach, and each package import with the file that makes it. */
function graph(entries: string[]) {
  const files = new Set<string>();
  const packages: { file: string; spec: string }[] = [];
  const queue = entries.map((e) => path.join(ROOT, e));
  while (queue.length) {
    const file = queue.pop()!;
    if (files.has(file) || !/\.(tsx?|m?js)$/.test(file)) continue;
    files.add(file);
    const { importedFiles } = ts.preProcessFile(fs.readFileSync(file, 'utf8'), true, true);
    for (const { fileName } of importedFiles) {
      const target = resolve(fileName, file);
      if (target) queue.push(target);
      else if (!fileName.startsWith('.') && !fileName.startsWith('@/')) packages.push({ file: path.relative(ROOT, file), spec: fileName });
    }
  }
  return { files, packages };
}

describe('the shell of every tournament page', () => {
  const { files, packages } = graph(ENTRIES);

  it('reaches no Firebase data SDK and no module that loads one', () => {
    expect(packages.filter((p) => DATA_SDK.test(p.spec))).toEqual([]);
    const rel = [...files].map((f) => path.relative(ROOT, f).split(path.sep).join('/'));
    // The walk does reach the client parts: the frame (WP-09b), the bell's inbox it reuses, sign-in.
    expect(rel).toEqual(expect.arrayContaining([
      'src/features/site/components/Rail.tsx', 'src/features/site/components/Account.tsx', 'src/features/site/components/SearchDialog.tsx',
      'src/features/accounts/components/use-inbox.ts', 'src/context/AuthContext.tsx',
    ]));
    // The old navbar is the old pages' only (their layout, which is not part of the shell).
    expect(rel).not.toContain('src/components/layout/TournamentNavbar.tsx');
    // And the parts of a moved page: the schedule's, the match window's and the teams'.
    expect(rel).toEqual(expect.arrayContaining(['src/features/schedule/components/schedule/visitor.tsx', 'src/features/teams/components/TeamsSection.tsx']));
    expect(rel).not.toContain('src/lib/firebase.ts');
    expect(rel).not.toContain('src/lib/api/tournaments.ts');
  });

  it('reaches no old page', () => {
    const legacy = [...files].filter((f) => f.split(path.sep).includes('(legacy)'));
    expect(legacy).toEqual([]);
  });

  it('gives the client only the error page’s messages from the root layout', () => {
    const source = fs.readFileSync(path.join(ROOT, 'src/app/layout.tsx'), 'utf8');
    const providers = source.match(/<NextIntlClientProvider[^>]*>/g) ?? [];
    expect(providers).toHaveLength(1);
    expect(providers[0]).toContain('messages={{ errorPages: { error: errorPages.error } }}');
    expect(source).not.toMatch(/getMessages\(/);
  });
});
