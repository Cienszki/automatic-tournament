'use client';

// The roads of the match under the pointer (or with the keyboard on it) in the Swiss chart: where
// its two teams came from and where they go next, a winner's in the mark's colour, a loser's grey,
// dashed where it is not played yet. The lines are read off the boxes themselves when they are
// asked for, so nothing is measured before that and nothing at all on a phone.

import { useCallback, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Move, Tone } from '../domain/chart';
import { TIE } from '../domain/chart-ids';
import { Lit } from './Lit';

interface Road { key: string; tone: Tone; d: string; from: [number, number]; to: [number, number] }
interface Spot { left: number; right: number; y: number }

/** The row of a team in a match's box, or the box's middle, in the chart's own pixels. */
function spotOf(root: HTMLElement, id: string, team: string | null): Spot | null {
  const box = root.querySelector(`[data-m="${CSS.escape(id)}"] .mb-body`);
  if (!box) return null;
  const row = team ? box.querySelector(`[data-team="${CSS.escape(team)}"]`) : null;
  const [o, b, r] = [root, box, row ?? box].map((el) => el.getBoundingClientRect());
  // The page is zoomed on a large window; its own pixels are not.
  const zoom = o.width / root.offsetWidth || 1;
  return { left: (b.left - o.left) / zoom, right: (b.right - o.left) / zoom, y: (r.top + r.height / 2 - o.top) / zoom };
}

function roadsOf(root: HTMLElement, moves: readonly Move[], at: string): Road[] {
  const out = new Map<string, Road>();
  const gap = parseFloat(getComputedStyle(root).columnGap) || 40;
  for (const mv of moves) {
    // A match not played yet shows only where its teams will go; who came to it is not known.
    if (mv.from !== at && (mv.to !== at || mv.tone === 'open')) continue;
    const a = spotOf(root, mv.from, mv.tone === 'open' ? null : mv.team);
    const b = spotOf(root, mv.to, mv.shown && mv.tone !== 'open' ? mv.team : null);
    if (!a || !b) continue;
    // The tiebreak box stands in the column of the matches that lead to it: the line turns back to its right edge.
    const back = b.left < a.right;
    const end = back ? b.right : b.left;
    const bend = back ? gap * 0.8 : b.left - a.right < gap * 2 ? (b.left - a.right) / 2 : gap * 1.4;
    const d = `M ${a.right} ${a.y} C ${a.right + bend} ${a.y}, ${back ? end + bend : end - bend} ${b.y}, ${end} ${b.y}`;
    // Two lines into one hidden match would lie on one another: only the first is drawn.
    if (!out.has(d)) out.set(d, { key: d, tone: mv.tone, d, from: [a.right, a.y], to: [end, b.y] });
  }
  return [...out.values()];
}

export function Roads({ moves, style, children }: { moves: readonly Move[]; style: CSSProperties; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [roads, setRoads] = useState<Road[]>([]);
  const near = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const mv of moves) {
      (out[mv.from] ??= [mv.from]).push(mv.to);
      if (mv.tone !== 'open') (out[mv.to] ??= [mv.to]).push(mv.from);
    }
    return out;
  }, [moves]);
  const shown = useRef<string | null>(null);
  const show = useCallback((id: string | null) => {
    if (id === shown.current) return;
    shown.current = id;
    const chart = root.current?.querySelector<HTMLElement>('.sw-chart');
    // One under another there is nothing to join.
    setRoads(id && chart && window.innerWidth >= 1024 && (id === TIE || near[id]) ? roadsOf(chart, moves, id) : []);
  }, [moves, near]);
  return (
    <div ref={root}>
      <Lit scope="sw-chart" style={style} near={near} onMatch={show}>
        {children}
        {roads.length > 0 && (
          <svg className="sw-roads" aria-hidden>
            {roads.map((r) => <g key={r.key} data-tone={r.tone}><path d={r.d} /><circle cx={r.from[0]} cy={r.from[1]} r={3} /><circle cx={r.to[0]} cy={r.to[1]} r={3} /></g>)}
          </svg>
        )}
      </Lit>
    </div>
  );
}
