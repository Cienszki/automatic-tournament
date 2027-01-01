'use client';

// The laboratory as a table: everybody with every value, coloured by how it ranks.

import { ArrowDown, ArrowUp } from 'lucide-react';
import { useMemo, useState, type CSSProperties } from 'react';
import type { LabKind } from '../../../domain/lab';
import { pctRank } from '../../../domain/rank';
import { mist } from '../../mist';
import { useWords } from '../../stats-context';
import { useFormOf } from '../../kit/form';
import { Fit, Muted } from '../../kit/parts';
import { usePager } from '../../kit/Rows';
import { Token, type Axis, type Thing } from './things';

/** A row's height, and what stands above and under the rows, in pixels; the most columns. */
const [ROW, AROUND, COLUMNS] = [38, 182, 13];

export function Table({ things, kind, axes }: { things: readonly Thing[]; kind: LabKind; axes: readonly Axis[] }) {
  const t = useWords();
  const { phone, h } = useFormOf();
  const cols = axes.slice(0, phone ? 7 : COLUMNS);
  const [by, setBy] = useState(axes[0].key);
  const [up, setUp] = useState(false);
  const pools = useMemo(() => axes.map((a) => things.map((e) => e.values[a.i])), [axes, things]);
  const sorted = cols.find((c) => c.key === by) ?? cols[0];
  const rows = [...things].sort((p, q) => (up ? 1 : -1) * (p.values[sorted.i] - q.values[sorted.i]));
  const { rows: shown, from, pager } = usePager(rows, phone ? 12 : h === null ? 20 : Math.max(5, Math.floor((h - AROUND) / ROW)), `${by}${up}`);
  const press = (key: string) => mist(() => { if (key === by) setUp(!up); else { setBy(key); setUp(false); } });
  const Arrow = up ? ArrowUp : ArrowDown;
  return (
    <div className="lab-table" style={{ '--n': cols.length } as CSSProperties}>
      <table>
        <thead>
          <tr><td />{cols.map((c) => (
            <th key={c.key} scope="col" aria-sort={c.key === by ? (up ? 'ascending' : 'descending') : undefined} className="stat-words" data-tip-title={c.label} data-tip={t(c.low ? 'lab.noteLow' : 'lab.noteOf', { note: c.note, unit: c.unitText })}>
              <button type="button" aria-pressed={c.key === by} onClick={() => press(c.key)}>{c.label}{c.key === by && <Arrow aria-hidden />}</button>
            </th>
          ))}</tr>
        </thead>
        <tbody>
          {shown.map((e, i) => (
            <tr key={e.id}>
              <th scope="row"><Muted className="lab-place">{from + i + 1}</Muted><Token thing={e} kind={kind} size={27} /><span className="flex-1 min-w-0"><Fit text={e.name} max={15} min={8} className="!text-[color:var(--ink)]" /></span></th>
              {cols.map((c) => { const rank = pctRank(pools[c.i], e.values[c.i]); return <Cell key={c.key} text={c.show(e.values[c.i])} good={c.low ? 1 - rank : rank} on={c.key === by} />; })}
            </tr>
          ))}
        </tbody>
      </table>
      {pager}
    </div>
  );
}

function Cell({ text, good, on }: { text: string; good: number; on: boolean }) {
  const t = useWords();
  return <td data-on={on ? '' : undefined} data-tip={t('lab.betterThan', { n: Math.round(good * 100) })} style={{ background: `color-mix(in srgb, ${good >= 0.5 ? 'var(--win)' : 'var(--loss)'} ${Math.round(Math.abs(good - 0.5) * 100)}%, transparent)` }}>{text}</td>;
}
