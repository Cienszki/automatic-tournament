// Comparing what was measured with the budgets: pure, so its tests need no build and no browser.

export interface Measured {
  /** What a reader knows the page as: `Drużyny (/seed-liga/teams)`. */
  page: string;
  /** What was measured: `requests on a phone`. */
  measure: string;
  value: number;
  budget: number;
  unit?: 'kB' | 'ms';
  /** Set by hand and not by what a page costs today: never called loose. */
  fixed?: boolean;
  /** Nothing at all is a real answer here: no pictures, no movement. Anywhere else 0 means that it was not measured. */
  mayBeZero?: boolean;
}

export interface Verdict { over: Measured[]; loose: Measured[]; unmeasured: Measured[] }

/** A budget a quarter above the value no longer notices what it is for. */
const LOOSE = 0.75;

export function judge(rows: readonly Measured[]): Verdict {
  const isMeasured = (r: Measured) => Number.isFinite(r.value) && (r.value > 0 || (r.value === 0 && r.mayBeZero === true));
  const real = rows.filter(isMeasured);
  return {
    over: real.filter((r) => r.value > r.budget),
    loose: real.filter((r) => !r.fixed && r.value < r.budget * LOOSE),
    unmeasured: rows.filter((r) => !isMeasured(r)),
  };
}

const amount = (n: number, unit?: string): string => (unit ? `${n} ${unit}` : String(n));

export const overText = (r: Measured): string =>
  `Budget exceeded: ${r.page}, ${r.measure}: ${amount(r.value, r.unit)}, budget ${amount(r.budget, r.unit)}`;
export const unmeasuredText = (r: Measured): string => `Not measured: ${r.page}, ${r.measure}: ${r.value}`;
export const looseText = (r: Measured): string =>
  `Loose budget: ${r.page}, ${r.measure}: ${amount(r.value, r.unit)}, budget ${amount(r.budget, r.unit)}. Lower it in scripts/measure/budget-table.ts`;

/** The budget of a route: its own row, else the longest `/x/*` above it. Null: nobody has set one. */
export function rowFor<R extends readonly [route: string, ...rest: unknown[]]>(rows: readonly R[], route: string): R | null {
  const own = rows.find(([r]) => r === route);
  if (own) return own;
  const above = rows.filter(([r]) => r.endsWith('/*') && route.startsWith(r.slice(0, -1)));
  return above.sort((a, b) => b[0].length - a[0].length)[0] ?? null;
}

/** Rows that cover no route any more: a page was renamed or removed, and its budget was forgotten. */
export function unusedRows<R extends readonly [route: string, ...rest: unknown[]]>(rows: readonly R[], routes: readonly string[]): R[] {
  const used = new Set(routes.map((route) => rowFor(rows, route)));
  return rows.filter((row) => !used.has(row));
}

export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** The median of the runs that measured something (a page's paint is never at 0 ms); NaN with fewer of them than asked for. */
export function medianOf(values: readonly number[], atLeast: number): number {
  const real = values.filter((v) => Number.isFinite(v) && v > 0);
  return real.length < atLeast ? Number.NaN : median(real);
}

/** The words that are not in a page's HTML. Entities are read as the browser reads them. */
export function missingWords(html: string, words: readonly string[]): string[] {
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/&#x27;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  return words.filter((w) => !text.includes(w));
}

export function table(head: readonly string[], rows: readonly (readonly (string | number)[])[]): string {
  return [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');
}
