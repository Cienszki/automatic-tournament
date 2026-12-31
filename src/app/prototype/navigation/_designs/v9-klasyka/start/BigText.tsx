'use client';

// Words set as large as their box allows: never cut, never broken inside a word. `justify` sets every line to the
// box's full width (a poster); otherwise all lines share one size. The words are measured by their ink, so the
// first letter stands exactly on the page's edge.

import React, { useLayoutEffect, useRef, useState } from 'react';

interface Line { text: string; size: number; space: number; stretch: number; x: number; y: number }
interface Ink { w: number; left: number; up: number; down: number }

export function BigText({ text, hugPhone, max = 400, lines = 3, justify, align = 'left', valign = 'bottom', gap = 0.2, hug, className, style }: {
  text: string; /** `hug`, but only on a phone. */ hugPhone?: number; max?: number; lines?: number; justify?: boolean; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; gap?: number; /** The height it may take; the box is then only as tall as the words. */ hug?: number; className?: string; style?: React.CSSProperties;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [set, setSet] = useState<{ w: number; h: number; hugs?: boolean; lines: Line[] }>({ w: 0, h: 0, lines: [] });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const hugs = hug ?? (window.innerWidth < 1024 ? hugPhone : undefined);
      const W = el.clientWidth;
      const H = hugs ?? el.clientHeight;
      const ctx = document.createElement('canvas').getContext('2d');
      if (!W || !H || !ctx) return;
      const font = getComputedStyle(el);
      ctx.font = `${font.fontWeight} 100px ${font.fontFamily}`;
      const all = text.toLocaleUpperCase('pl').split(/\s+/).filter(Boolean);
      const ink = (s: string): Ink => { const m = ctx.measureText(s); return { left: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent, down: Math.max(0, m.actualBoundingBoxDescent) }; };
      let best: { score: number; list: { text: string; ink: Ink; size: number }[]; total: number } | null = null;
      const cuts = 2 ** Math.min(9, all.length - 1);
      for (let c = 0; c < cuts; c++) {
        const rows: string[] = [all[0]];
        for (let i = 1; i < all.length; i++) { if ((c >> (i - 1)) & 1) rows.push(all[i]); else rows[rows.length - 1] += ` ${all[i]}`; }
        if (rows.length > lines) continue;
        const inks = rows.map(ink);
        const widest = Math.max(...inks.map((x) => x.w));
        const tall = (sizes: number[]) => inks.reduce((s, x, i) => s + ((x.up + (i === inks.length - 1 ? x.down : 0)) * sizes[i]) / 100 + (i ? Math.min(sizes[i], sizes[i - 1]) * gap : 0), 0);
        let sizes = inks.map((x) => Math.min(max, (W / (justify ? x.w : widest)) * 100));
        const over = tall(sizes) / H;
        if (over > 1) sizes = sizes.map((s) => s / over);
        const total = tall(sizes);
        // A poster wants the largest area; plain words the largest size, and among equals the fewest lines.
        const score = justify ? inks.reduce((s, x, i) => s + x.w * sizes[i] * (x.up * sizes[i]), 0) * (over > 1 ? 0.55 : 1) * Math.min(1, 2 / (Math.max(...sizes) / Math.min(...sizes))) : Math.min(...sizes) - rows.length * 0.5;
        if (!best || score > best.score) best = { score, total, list: rows.map((r, i) => ({ text: r, ink: inks[i], size: sizes[i] })) };
      }
      if (!best) return;
      const height = hugs ? best.total : H;
      let y = hugs || valign === 'top' ? 0 : valign === 'middle' ? (H - best.total) / 2 : H - best.total;
      const out: Line[] = best.list.map((r, i) => {
        const k = r.size / 100;
        if (i) y += Math.min(r.size, best!.list[i - 1].size) * gap;
        y += r.ink.up * k;
        const room = W - r.ink.w * k;
        // A poster line that the height keeps short of the edge is spread out to it.
        // First by wider letters, then by a little air between them.
        const stretch = justify ? Math.min(1.3, W / (r.ink.w * k)) : 1;
        const space = justify ? Math.min(Math.max(0, W / stretch - r.ink.w * k) / Math.max(1, r.text.length - 1), r.size * 0.06) : 0;
        return { text: r.text, size: r.size, space, stretch, y, x: r.ink.left * k + (align === 'left' ? 0 : align === 'center' ? room / 2 : room) };
      });
      setSet({ w: W, h: height, hugs: !!hugs, lines: out });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit).catch(() => {});
    const late = window.setTimeout(fit, 700);
    return () => { ro.disconnect(); window.clearTimeout(late); };
  }, [text, max, lines, justify, align, valign, gap, hug, hugPhone]);
  return (
    <div ref={box} role="img" aria-label={text} className={`st-big font-logik-extended-bold ${className ?? ''}`} style={hug || set.hugs ? { ...style, height: set.h } : style}>
      <svg aria-hidden width={set.w} height={set.h} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        {set.lines.map((l, i) => <text key={i} x={l.x} y={l.y} transform={l.stretch === 1 ? undefined : `scale(${l.stretch} 1)`} className="font-logik-extended-bold" fill="currentColor" style={{ fontSize: l.size, letterSpacing: l.space }}>{l.text}</text>)}
      </svg>
    </div>
  );
}
