'use client';

// The laboratory's chart: named axes with their units, a grid of round numbers, the medians, the trend;
// dragging zooms, the pointer reads both values off the axes. The plot is a box with every mark at its
// share of the width and height, so it is right in the server's page and at any size.

import { ZoomOut } from 'lucide-react';
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { closestLine, median, ticksOf, type LabKind } from '../../../domain/lab';
import { useWords } from '../../stats-context';
import { Slim, useFormOf, Wide } from '../../kit/form';
import { To } from '../../kit/parts';
import { Readout } from './Readout';
import { Token, type Axis, type Thing } from './things';

interface Range { x0: number; x1: number; y0: number; y1: number }
interface Point { thing: Thing; x: number; y: number }
interface Drag { sx: number; sy: number; ex: number; ey: number }

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const pc = (v: number) => `${(v * 100).toFixed(3)}%`;
/** A drag smaller than this, in pixels, is a click. */
const CLICK = 16;

function reach(values: readonly number[]): [number, number] {
  const [a, b] = [Math.min(...values), Math.max(...values)];
  const d = (b - a) * 0.07 || 1;
  return [a >= 0 ? Math.max(0, a - d) : a - d, b + d];
}

interface ChartProps { things: readonly Thing[]; kind: LabKind; ax: Axis; ay: Axis; hot: string; setHot: (id: string) => void }

export function Chart({ things, kind, ax, ay, hot, setHot }: ChartProps) {
  const t = useWords();
  const { phone } = useFormOf();
  const plot = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<Range | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const all = useMemo<Point[]>(() => things.map((thing) => ({ thing, x: thing.values[ax.i], y: thing.values[ay.i] })), [things, ax, ay]);
  const whole = useMemo<Range>(() => { const [[x0, x1], [y0, y1]] = [reach(all.map((p) => p.x)), reach(all.map((p) => p.y))]; return { x0, x1, y0, y1 }; }, [all]);
  const v = zoom ?? whole;
  const fx = (value: number) => (value - v.x0) / (v.x1 - v.x0);
  const fy = (value: number) => 1 - (value - v.y0) / (v.y1 - v.y0);
  const seen = all.filter((p) => p.x >= v.x0 && p.x <= v.x1 && p.y >= v.y0 && p.y <= v.y1);
  const trend = closestLine(all);
  const [mx, my] = [median(all.map((p) => p.x)), median(all.map((p) => p.y))];

  /** Where the pointer is, as shares of the plot. */
  const share = (e: PointerEvent) => { const r = plot.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, r }; };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (phone || e.button || (e.target as HTMLElement).closest('a, button')) return;
    const { x, y } = share(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ sx: x, sy: y, ex: x, ey: y });
  };
  const move = (e: PointerEvent) => { if (drag) { const { x, y } = share(e); setDrag({ ...drag, ex: clamp(x), ey: clamp(y) }); } };
  const up = (e: PointerEvent) => {
    if (!drag) return;
    const { r } = share(e);
    const [left, right, top, bottom] = [Math.min(drag.sx, drag.ex), Math.max(drag.sx, drag.ex), Math.min(drag.sy, drag.ey), Math.max(drag.sy, drag.ey)];
    if ((right - left) * r.width > CLICK && (bottom - top) * r.height > CLICK) {
      setZoom({ x0: v.x0 + left * (v.x1 - v.x0), x1: v.x0 + right * (v.x1 - v.x0), y0: v.y0 + (1 - bottom) * (v.y1 - v.y0), y1: v.y0 + (1 - top) * (v.y1 - v.y0) });
    }
    setDrag(null);
  };
  const size = seen.length > 70 ? 28 : seen.length > 24 ? 34 : 42;

  return (
    <div className="lab-chart" style={{ '--dot': `${size}px` } as CSSProperties}>
      <div ref={plot} className="lab-plot" data-drag={drag ? '' : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onDoubleClick={() => setZoom(null)}>
        <Wide><Grid {...{ v, ax, ay, fx, fy }} across={9} down={8} /></Wide>
        <Slim><Grid {...{ v, ax, ay, fx, fy }} across={4} down={6} /></Slim>
        <svg aria-hidden className="lab-lines">
          <line x1={pc(fx(mx))} x2={pc(fx(mx))} y1="0" y2="100%" className="lab-median" /><line x1="0" x2="100%" y1={pc(fy(my))} y2={pc(fy(my))} className="lab-median" />
          {Math.abs(trend.r) >= 0.2 && <line x1="0" x2="100%" y1={pc(fy(trend.a + trend.b * v.x0))} y2={pc(fy(trend.a + trend.b * v.x1))} className="lab-trend" />}
        </svg>
        {mx > v.x0 && mx < v.x1 && <span className="lab-median-text" style={{ left: pc(fx(mx)), top: 0, marginLeft: 6 }}>{t('lab.median', { n: ax.show(mx) })}</span>}
        {my > v.y0 && my < v.y1 && <span className="lab-median-text" style={{ left: 8, top: pc(fy(my)), transform: 'translateY(-110%)' }}>{t('lab.median', { n: ay.show(my) })}</span>}
        {seen.map((p) => <Dot key={p.thing.id} point={p} left={pc(fx(p.x))} top={pc(fy(p.y))} on={p.thing.id === hot} named={seen.length <= 14} faint={!!drag} {...{ kind, ax, ay, setHot }} />)}
        {drag && <span aria-hidden className="lab-drag" style={{ left: pc(Math.min(drag.sx, drag.ex)), top: pc(Math.min(drag.sy, drag.ey)), width: pc(Math.abs(drag.ex - drag.sx)), height: pc(Math.abs(drag.ey - drag.sy)) }} />}
        <Readout plot={plot as RefObject<HTMLDivElement>} read={(x, y) => [ax.show(v.x0 + x * (v.x1 - v.x0)), ay.show(v.y0 + (1 - y) * (v.y1 - v.y0))]} />
        {zoom && <button type="button" className="stat-button lab-whole" onClick={() => setZoom(null)}><ZoomOut aria-hidden />{t('lab.whole')}</button>}
      </div>
      <span className="lab-axis" data-across=""><b>{ax.label}</b> [{ax.unitText}]</span>
      <span className="lab-axis" data-up=""><b>{ay.label}</b> [{ay.unitText}]</span>
    </div>
  );
}

/** Round numbers along both axes, a line through each and a faint one half way to the next. */
function Grid({ v, ax, ay, fx, fy, across, down }: { v: Range; ax: Axis; ay: Axis; fx: (v: number) => number; fy: (v: number) => number; across: number; down: number }) {
  const [tx, ty] = [ticksOf(v.x0, v.x1, across), ticksOf(v.y0, v.y1, down)];
  // Two neighbours that would read alike get more places.
  const text = (n: number, step: number, axis: Axis) => (step >= 1 || axis.show(n) !== axis.show(n + step) ? axis.show(n) : n.toFixed(3).replace(/0+$/, ''));
  const half = ({ at, step }: { at: number[]; step: number }) => [at[0] - step / 2, ...at.map((n) => n + step / 2)];
  return (
    <>
      <svg aria-hidden className="lab-lines">
        {tx.at.map((n) => <line key={`x${n}`} x1={pc(fx(n))} x2={pc(fx(n))} y1="0" y2="100%" className="lab-grid" />)}
        {half(tx).map((n) => <line key={`xh${n}`} x1={pc(fx(n))} x2={pc(fx(n))} y1="0" y2="100%" className="lab-grid" data-faint="" />)}
        {ty.at.map((n) => <line key={`y${n}`} x1="0" x2="100%" y1={pc(fy(n))} y2={pc(fy(n))} className="lab-grid" />)}
        {half(ty).map((n) => <line key={`yh${n}`} x1="0" x2="100%" y1={pc(fy(n))} y2={pc(fy(n))} className="lab-grid" data-faint="" />)}
      </svg>
      {tx.at.map((n) => <span key={n} className="lab-tick" data-across="" style={{ left: pc(fx(n)) }}>{text(n, tx.step, ax)}</span>)}
      {ty.at.map((n) => <span key={n} className="lab-tick" data-up="" style={{ top: pc(fy(n)) }}>{text(n, ty.step, ay)}</span>)}
    </>
  );
}

function Dot({ point: { thing, x, y }, left, top, on, named, faint, kind, ax, ay, setHot }: { point: Point; left: string; top: string; on: boolean; named: boolean; faint: boolean } & Pick<ChartProps, 'kind' | 'ax' | 'ay' | 'setHot'>) {
  const inner = <><Token thing={thing} kind={kind} size="var(--dot)" ring={on ? 'var(--accent-ink)' : 'var(--surface)'} />{named && <span className="lab-name">{thing.name}</span>}</>;
  const props = {
    className: 'lab-dot', style: { left, top, zIndex: on ? 9 : 1, opacity: faint ? 0.55 : 1, '--on': on ? 1.4 : 1 } as CSSProperties,
    onMouseEnter: () => setHot(thing.id), onFocus: () => setHot(thing.id), 'aria-label': `${thing.name}: ${ax.show(x)}, ${ay.show(y)}`,
  };
  return thing.place ? <To to={thing.place} {...props}>{inner}</To> : <button type="button" {...props} onClick={() => setHot(thing.id)}>{inner}</button>;
}
