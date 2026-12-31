'use client';

// The two values under the pointer, read off the axes. Apart from the chart, so that moving the pointer
// draws only this.

import { useEffect, useState, type RefObject } from 'react';

export function Readout({ plot, read }: { plot: RefObject<HTMLDivElement>; read: (x: number, y: number) => [string, string] }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const el = plot.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const [x, y] = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
      setAt(x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null);
    };
    const leave = () => setAt(null);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, [plot]);
  if (!at) return null;
  const [x, y] = read(at.x, at.y);
  const [left, top] = [`${at.x * 100}%`, `${at.y * 100}%`];
  return (
    <span aria-hidden className="lab-cross">
      <i style={{ left, top, height: `${(1 - at.y) * 100}%`, borderLeftWidth: 1 }} /><i style={{ left: 0, top, width: left, borderTopWidth: 1 }} />
      <b data-across="" style={{ left }}>{x}</b><b data-up="" style={{ top }}>{y}</b>
    </span>
  );
}
