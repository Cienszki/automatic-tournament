import { describe, expect, it } from 'vitest';
import { judge, looseText, median, medianOf, missingWords, overText, rowFor, table, unmeasuredText, unusedRows, type Measured } from './budget-check';
import { FIRST_LOAD_KB, MOVES, OLD_PAGES_KB, PAGES } from './budget-table';

const row = (value: number, more: Partial<Measured> = {}): Measured =>
  ({ page: 'Drużyny (/seed-liga/teams)', measure: 'requests on a phone', value, budget: 30, ...more });

describe('judge', () => {
  it('passes a value at its budget and fails one above it', () => {
    expect(judge([row(30)]).over).toEqual([]);
    expect(judge([row(30.1)]).over).toHaveLength(1);
  });

  // A number nobody measured starts at 0, and 0 is under every budget.
  it('fails what was not measured: no number, or a zero where there cannot be one', () => {
    const wrong = [row(0), row(Number.NaN), row(-1), row(Infinity), row(undefined as unknown as number)];
    expect(judge(wrong).unmeasured).toEqual(wrong);
    expect(judge(wrong).over).toEqual([]);
    expect(judge([row(0, { mayBeZero: true }), row(1)]).unmeasured).toEqual([]);
    expect(judge([row(Number.NaN, { mayBeZero: true })]).unmeasured).toHaveLength(1);
    expect(unmeasuredText(row(0))).toBe('Not measured: Drużyny (/seed-liga/teams), requests on a phone: 0');
  });

  it('names a budget that no longer bites, except one that is a fixed goal', () => {
    expect(judge([row(22), row(23), row(5, { fixed: true })]).loose).toEqual([row(22)]);
  });

  it('says the page, what was measured, the value and the budget', () => {
    expect(overText(row(34))).toBe('Budget exceeded: Drużyny (/seed-liga/teams), requests on a phone: 34, budget 30');
    expect(overText(row(3100, { measure: 'largest paint', unit: 'ms', budget: 2500 }))).toContain('largest paint: 3100 ms, budget 2500 ms');
    expect(looseText(row(10))).toContain('budget-table.ts');
  });
});

describe('rowFor', () => {
  const rows = [['/a', 1], ['/a/*', 2], ['/a/b/*', 3], ['/a/b/c', 4]] as const;

  it('takes a page\'s own row, else the nearest one above it', () => {
    expect(['/a', '/a/x', '/a/b', '/a/b/x', '/a/b/c'].map((r) => rowFor(rows, r)?.[1])).toEqual([1, 2, 2, 3, 4]);
    expect(rowFor(rows, '/ab')).toBeNull();
  });

  it('finds the rows that cover nothing', () => {
    expect(unusedRows(rows, ['/a', '/a/b/x'])).toEqual([['/a/*', 2], ['/a/b/c', 4]]);
  });
});

it('median is the middle run, so one slow run of three changes nothing', () => {
  expect(median([1200, 9000, 1250])).toBe(1250);
  expect(median([1, 3])).toBe(2);
});

it('medianOf counts only the runs that saw a paint, and is no number when too few did', () => {
  expect(medianOf([1200, 0, 1250, 1300], 3)).toBe(1250);
  expect(medianOf([1200, 0, Number.NaN], 3)).toBeNaN();
  expect(medianOf([], 3)).toBeNaN();
});

it('missingWords reads the HTML and not the payload in its scripts', () => {
  const html = '<h1>Ja &amp; Ty</h1><script>self.__next_f.push(["Smoki"])</script>';
  expect(missingWords(html, ['Ja & Ty', 'Smoki'])).toEqual(['Smoki']);
});

it('table is Markdown', () => {
  expect(table(['a', 'b'], [['x', 1]])).toBe('| a | b |\n| --- | --- |\n| x | 1 |');
});

describe('the budgets', () => {
  it('have one row for a route, and a move and a page each once', () => {
    const routes = [...FIRST_LOAD_KB, ...OLD_PAGES_KB].map(([r]) => r);
    expect(new Set(routes).size).toBe(routes.length);
    expect(new Set(PAGES.map((p) => p.path)).size).toBe(PAGES.length);
    expect(new Set(MOVES.map((m) => m.path)).size).toBe(MOVES.length);
  });

  it('cover the pages the roadmap names, each with words its first HTML must have', () => {
    for (const path of ['', '/schedule', '/teams', '/teams/czerwone-smoki', '/tables', '/stats', '/stats/leaders', '/prep']) {
      expect(PAGES.find((p) => p.path === path)?.html.length, path).toBeGreaterThan(0);
    }
  });
});
