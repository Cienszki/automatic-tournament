import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// A style sheet stays after the visitor moves on: Tabela's `.st-row` reached Statystyki's lists, which had
// the same name. The frame's own names (`site-…`, `md`) are meant for every place.

const ROOT = path.resolve(__dirname, '../features');
const sheets = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const at = path.join(dir, e.name);
  return e.isDirectory() ? sheets(at) : e.name.endsWith('.css') ? [at] : [];
});
const names = (feature: string) => new Set(sheets(path.join(ROOT, feature)).flatMap((f) =>
  // Comments and strings may hold file names, which look like classes.
  fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import[^;]+;/g, '').match(/\.[a-z][a-z0-9-]*/g) ?? []));

describe('the names in the style sheets', () => {
  it('belong to one feature each', () => {
    const owner = new Map<string, string>();
    const shared: string[] = [];
    for (const feature of fs.readdirSync(ROOT)) {
      if (feature === 'site' || !fs.statSync(path.join(ROOT, feature)).isDirectory()) continue;
      for (const name of names(feature)) {
        // Shared on purpose: the frame's, the kit of Statystyki (Przygotowanie wears it too), Terminarz's team name (Tabela narrows it).
        if (/^\.(site|md$|stat$|stat-|tname)/.test(name)) continue;
        const first = owner.get(name);
        if (first && first !== feature) shared.push(`${name}: ${first}, ${feature}`);
        else owner.set(name, feature);
      }
    }
    expect(shared).toEqual([]);
  });
});
