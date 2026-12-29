// Tables side by side, up to three across and four as two by two, with rows as tall as the window
// lets them be: the style sheet divides its height by the rows of the tallest table of each line.

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Medal } from '@/ui/Medal';

const acrossOf = (n: number) => (n === 4 ? 2 : Math.min(n, 3));

/** A table's teams, and its parts with a name or a line over them. */
export interface TableSize { rows: number; zones: number }

/** `--rows` and `--zones`: the rows and the parts that stand one under another; `--heads`: the tables that do. */
function sizes(tables: readonly TableSize[]): CSSProperties {
  const across = acrossOf(tables.length);
  const lines = Array.from({ length: Math.ceil(tables.length / across) }, (_, i) => tables.slice(i * across, (i + 1) * across));
  const sum = (of: keyof TableSize) => lines.reduce((n, l) => n + Math.max(...l.map((x) => x[of])), 0);
  return { '--rows': sum('rows'), '--zones': sum('zones'), '--heads': lines.length } as CSSProperties;
}

/** `group`: one group's table with every result, alone on its page. `empty`: before the draw, under the line of stages. */
export function TableGrid({ tables, group = false, empty = false, children }: { tables: readonly TableSize[]; group?: boolean; empty?: boolean; children: ReactNode }) {
  return <div className="st-grid" data-n={group ? 'group' : acrossOf(tables.length)} data-empty={empty ? '' : undefined} style={sizes(tables)}>{children}</div>;
}

/** A table's name over it, a link when the table has a page of its own. */
export function TableHeading({ name, href, color, medalUrl }: { name: string; href?: string; color?: string | null; medalUrl?: string | null }) {
  const inner = (
    <>
      {medalUrl && <Medal src={medalUrl} />}
      <h2 className="font-logik-extended-bold" style={color ? ({ '--tier': color } as CSSProperties) : undefined}>{name}</h2>
    </>
  );
  return href ? <Link href={href} prefetch={false} className="st-head">{inner}</Link> : <div className="st-head">{inner}</div>;
}
