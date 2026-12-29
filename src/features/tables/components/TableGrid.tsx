// Tables side by side, up to three across and four as two by two, with rows as tall as the window
// lets them be: the style sheet divides its height by the rows of the tallest table of each line.

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';

const acrossOf = (n: number) => (n === 4 ? 2 : Math.min(n, 3));

/** `--rows`: the rows that stand one under another; `--heads`: the tables that do. */
function sizes(tables: readonly number[]): CSSProperties {
  const across = acrossOf(tables.length);
  const lines = Array.from({ length: Math.ceil(tables.length / across) }, (_, i) => tables.slice(i * across, (i + 1) * across));
  return { '--rows': lines.reduce((sum, l) => sum + Math.max(...l), 0), '--heads': lines.length } as CSSProperties;
}

/** `tables`: how many rows each has. `group`: one group's table with its crossbox beside it, as high as the table alone. `empty`: before the draw, under the line of stages. */
export function TableGrid({ tables, group = false, empty = false, children }: { tables: readonly number[]; group?: boolean; empty?: boolean; children: ReactNode }) {
  return <div className="st-grid" data-n={group ? 'group' : acrossOf(tables.length)} data-empty={empty ? '' : undefined} style={sizes(tables)}>{children}</div>;
}

/** A table's name over it, a link when the table has a page of its own; `right`: how far the group is. */
export function TableHeading({ name, href, color, medalUrl, right }: { name: string; href?: string; color?: string | null; medalUrl?: string | null; right?: string }) {
  const inner = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small mark of the organizer's own */}
      {medalUrl && <img src={medalUrl} alt="" loading="lazy" className="st-medal" />}
      <h2 className="font-logik-extended-bold" style={color ? ({ '--tier': color } as CSSProperties) : undefined}>{name}</h2>
      {right && <span className="st-right">{right}</span>}
    </>
  );
  return href ? <Link href={href} prefetch={false} className="st-head">{inner}</Link> : <div className="st-head">{inner}</div>;
}
