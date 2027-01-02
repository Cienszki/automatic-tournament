// @vitest-environment node
// Reading what a build sends, on a small build made by hand: which files are a page's first view, the
// data SDK found wherever a page could load it, and a page nobody gave a budget.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { packShell } from '../tools/shell-chunks.mjs';
import { checkBundle } from './budget-bundle';
import { moduleName } from './bundle-plugin.mjs';
import { Bundle, isDataSdk, moduleLengths, pagesOf, routeOf, type BundleReport } from './bundle';

const SITE = 'app/[tournamentSlug]/(site)';
const part = (name: string, size = 10) => [{ name, size }];
const report: BundleReport = {
  entries: {
    'main-app': { first: ['react.js'], later: [] },
    'app/layout': { first: ['react.js', 'shell.js'], later: [] },
    [`${SITE}/layout`]: { first: ['frame.js'], later: ['menu.js'] },
    [`${SITE}/@sheet/(.)matches/[matchId]/page`]: { first: ['sheet.js'], later: [] },
    [`${SITE}/schedule/page`]: { first: ['schedule.js', 'frame.js'], later: ['later.js'] },
    'app/[tournamentSlug]/(legacy)/layout': { first: ['old.js'], later: [] },
    'app/[tournamentSlug]/(legacy)/brand-new/page': { first: ['new.js'], later: [] },
    'app/icon.svg/route': { first: [], later: [] },
  },
  files: {
    'react.js': { 1: part('node_modules/react/index.js') },
    'shell.js': { 2: part('src/app/layout.tsx') },
    'frame.js': { 3: part('src/features/site/components/Frame.tsx') },
    'menu.js': {}, 'sheet.js': {}, 'old.js': {}, 'new.js': {},
    'schedule.js': { 4: part('src/features/schedule/Schedule.tsx') },
    'later.js': { 5: part('node_modules/@firebase/firestore/dist/index.esm.js') },
  },
};

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-'));
afterAll(() => fs.rmSync(folder, { recursive: true, force: true }));
for (const [file, modules] of Object.entries(report.files)) {
  const body = Object.keys(modules).map((id) => `${id}:(a,b,c)=>{b.exports=${JSON.stringify(file.repeat(20))}}`).join(',');
  fs.writeFileSync(path.join(folder, file), `"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[1],{${body}}]);`);
}

describe('a page and its files', () => {
  it('is named by its address, and a window over a page is not a page', () => {
    expect(routeOf(`${SITE}/teams/[teamId]/page`)).toBe('/[tournamentSlug]/teams/[teamId]');
    expect(pagesOf(report).map((p) => p.route)).toEqual(['/[tournamentSlug]/brand-new', '/[tournamentSlug]/schedule']);
  });
  it('has the files of every layout around it in its first view, each once', () => {
    const page = pagesOf(report).find((p) => p.route.endsWith('/schedule'))!;
    expect(page.first.sort()).toEqual(['frame.js', 'react.js', 'schedule.js', 'shell.js']);
    expect(page.later.sort()).toEqual(['later.js', 'menu.js']);
  });
  it('knows a module by its path below the project, or its package', () => {
    expect(moduleName('C:\\x\\node_modules\\react\\index.js?a', 'C:/y')).toBe('node_modules/react/index.js');
    expect(moduleName('C:\\Y\\src\\a.ts', 'c:/y')).toBe('src/a.ts');
  });
  it('measures each module of a built file', () => {
    expect(moduleLengths('(self.a=self.a||[]).push([[1],{7:(a)=>{a()},"x/y":()=>{}}]);')).toEqual(new Map([['7', 12], ['x/y', 12]]));
  });
});

describe('the budgets of the built files', () => {
  const found = checkBundle(new Bundle(folder, report));
  it('finds the data SDK though only an import() on the page would load it, and says where it is', () => {
    expect(found.faults).toContainEqual(expect.stringMatching(/Firebase's data SDK: \/\[tournamentSlug\]\/schedule .*later\.js, loaded later/));
  });
  it('does not let a new page in without a budget', () => {
    expect(found.faults).toContainEqual(expect.stringMatching(/No budget: \/\[tournamentSlug\]\/brand-new/));
  });
  it('tells sign-in from data', () => {
    expect(isDataSdk('node_modules/@firebase/auth/dist/index.js')).toBe(false);
    expect(['firestore', 'storage', 'functions'].every((p) => isDataSdk(`node_modules/@firebase/${p}/dist/index.js`))).toBe(true);
  });
});

describe('the two files of the shell', () => {
  const config = { optimization: { splitChunks: { cacheGroups: { framework: { name: 'framework' } } } } };
  packShell(config);
  const groups = config.optimization.splitChunks.cacheGroups as unknown as Record<string, { test: (m: unknown, c: unknown) => boolean }>;
  const into = (type: string, ...chunks: string[]) => Object.entries(groups).filter(([, g]) => g.test?.({ type }, { chunkGraph: { getModuleChunksIterable: () => chunks.map((name) => ({ name })) } })).map(([name]) => name);

  it('take the layouts’ code, and leave pages, styles and React to Next', () => {
    expect(into('javascript/auto', 'app/layout')).toEqual(['shell']);
    expect(into('javascript/auto', 'app/[tournamentSlug]/layout', `${SITE}/teams/page`)).toEqual(['shell']);
    expect(into('javascript/auto', `${SITE}/layout`)).toEqual(['frame']);
    expect(into('javascript/auto', `${SITE}/@sheet/default`)).toEqual(['frame']);
    expect(into('javascript/auto', `${SITE}/teams/page`, `${SITE}/teams/layout`)).toEqual([]);
    expect(into('css/mini-extract', 'app/layout')).toEqual([]);
    expect(into('javascript/auto', 'app/layout', 'main-app')).toEqual([]);
  });
  it('does nothing in a build that is not split', () => { expect(() => packShell({ optimization: { splitChunks: false } })).not.toThrow(); });
});
