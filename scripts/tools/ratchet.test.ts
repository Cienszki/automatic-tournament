// @vitest-environment node
import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { countLines, increases, isNewInsideOld, scanSource } from './ratchet.mjs';

describe('the ratchet', () => {
  it('counts any types from the syntax tree, comments and strings aside', () => {
    const text = "// any here is a word\nconst a: any = 1;\nconst b = 'any';\nfunction f(x: any[]): Promise<any> { return x as any; }\n// eslint-disable-next-line\nlet c: any;\n";
    expect(scanSource('x.ts', text).any).toBe(5);
  });

  it('knows a "use client" file only by its first statement', () => {
    expect(scanSource('a.tsx', "'use client';\nexport const A = () => <div />;\n").useClient).toBe(true);
    expect(scanSource('b.tsx', "import x from 'y';\n'use client';\n").useClient).toBe(false);
  });

  it('counts lines as an editor shows them, whatever the line endings', () => {
    expect(countLines('a\nb\n')).toBe(2);
    expect(countLines('a\r\nb\r\n')).toBe(2);
    expect(countLines('a\nb')).toBe(2);
    expect(countLines('')).toBe(0);
  });

  it('fails on any count that went up, in any folder, and on a new folder with content', () => {
    const recorded = { 'src/lib': { files: 2, lines: 10, any: 1, useClient: 0, lintWarnings: 0 } };
    expect(increases(recorded, { 'src/lib': { files: 2, lines: 9, any: 1, useClient: 0, lintWarnings: 0 } })).toEqual([]);
    expect(increases(recorded, { 'src/lib': { files: 3, lines: 10, any: 2, useClient: 0, lintWarnings: 0 } })).toEqual([
      'src/lib files: 2 -> 3', 'src/lib any: 1 -> 2',
    ]);
    expect(increases(recorded, { 'src/server': { files: 1, lines: 1, any: 0, useClient: 0, lintWarnings: 0 } })).toEqual([
      'src/server files: 0 -> 1', 'src/server lines: 0 -> 1',
    ]);
  });

  it("counts src/app without the new platform's routes and pages", () => {
    const root = path.resolve(__dirname, '../..');
    expect(isNewInsideOld(path.join(root, 'src/app/api/v1/stats/dataset/route.ts'))).toBe(true);
    expect(isNewInsideOld(path.join(root, 'src/app/api/platform'))).toBe(true);
    expect(isNewInsideOld(path.join(root, 'src/app/[tournamentSlug]/(site)/teams/page.tsx'))).toBe(true);
    expect(isNewInsideOld(path.join(root, 'src/app/[tournamentSlug]/layout.tsx'))).toBe(true);
    expect(isNewInsideOld(path.join(root, 'src/app/api/v10/x.ts'))).toBe(false);
    expect(isNewInsideOld(path.join(root, 'src/app/[tournamentSlug]/(legacy)/schedule/page.tsx'))).toBe(false);
    expect(isNewInsideOld(path.join(root, 'src/app/[tournamentSlug]/layout.tsx.bak'))).toBe(false);
  });
});
