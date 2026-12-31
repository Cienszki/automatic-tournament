'use client';

// Every team's rating through the season, each in its colour: lines of one height run side by side, each
// ends in its dot at today, and a dotted pointer leads from it to the team. Across, the style sheet's own
// sizes; down, a share of the height, counted again once it is measured.

import { useState } from 'react';
import type { EloView } from '../../../domain/views/elo';
import { useStats, vars } from '../../stats-context';
import { usePeriods } from '../../use-periods';
import { useRoom } from '../../kit/form';
import { Crest, Fit, To, usePlaces } from '../../kit/parts';
import { apart, lanes } from './lanes';
import './elo.css';

/** Room over and under the lines, in pixels; how far apart lines at one height run; a label's most height. */
const [TOP, FOOT, LANE, LANE_SLIM, LABEL] = [20, 34, 9, 4, 40];

export interface EloChartProps { view: EloView; /** The lines that stand out. */ lit: readonly string[]; /** Without it each team leads to its page. */ pick?: (team: string) => void; slim?: boolean; /** The chart's height until it is measured. */ usual: number; className?: string }

export function EloChart({ view, lit, pick, slim, usual, className = '' }: EloChartProps) {
  const [hot, setHot] = useState('');
  const { club } = useStats();
  const places = usePlaces();
  const words = usePeriods(view.stops);
  const [box, room] = useRoom<HTMLDivElement>();
  const { stops, lines } = view;
  const h = room?.h ?? usual;
  const all = lines.flatMap((l) => l.at);
  const [lo, hi] = [Math.min(...all) - 8, Math.max(...all) + 8];
  const y = (v: number) => h - FOOT - ((v - lo) / (hi - lo)) * (h - TOP - FOOT);
  const gap = Math.min(LABEL, (h - LABEL) / lines.length);
  // All start at one point, then each has its own lane.
  const at = [START, ...stops].map((_, k) => lanes(lines.map((l) => y(l.at[k])), k ? (slim ? LANE_SLIM : LANE) : 0));
  const labels = apart(lines.map((l) => y(l.rating)), gap, gap / 2, h - FOOT);
  const last = at.length - 1;
  const on = (id: string) => (hot ? hot === id : lit.includes(id));
  const step = hi - lo > 240 ? 100 : hi - lo > 110 ? 50 : 20;
  const marks = Array.from({ length: 12 }, (_, k) => Math.ceil(lo / step) * step + k * step).filter((v) => v < hi);
  const share = (v: number) => `${((v / h) * 100).toFixed(2)}%`;
  const named = (k: number) => (slim ? k === 0 || k === stops.length - 1 : stops.length <= DENSE || k % 2 === 1);
  return (
    <div ref={box} className={`elo-chart ${className}`} data-slim={slim ? '' : undefined} data-hot={hot ? '' : undefined} onMouseLeave={() => setHot('')}>
      <div className="elo-plot">
        {marks.map((v) => <span key={v} className="elo-mark" style={{ top: share(y(v)) }}><i>{v}</i></span>)}
        {stops.map((key, k) => named(k) && <span key={key} className="elo-stop" style={{ left: `${((k + 1) / last) * 100}%` }}>{words(key).short}</span>)}
        <svg aria-hidden viewBox={`0 0 ${last} ${h.toFixed(1)}`} preserveAspectRatio="none">
          {lines.map((l, i) => <path key={l.team} data-on={on(l.team) ? '' : undefined} d={at.map((row, k) => `${k ? 'L' : 'M'}${k} ${row[i].toFixed(1)}`).join('')} vectorEffect="non-scaling-stroke" style={vars({ '--c': club(l.team)?.color })} />)}
        </svg>
        {lines.map((l, i) => <span key={l.team} className="elo-dot" data-on={on(l.team) ? '' : undefined} style={{ top: share(at[last][i]), ...vars({ '--c': club(l.team)?.color }) }} />)}
      </div>
      <svg aria-hidden className="elo-lead" viewBox={`0 0 72 ${h.toFixed(1)}`} preserveAspectRatio="none">
        {lines.map((l, i) => <path key={l.team} data-on={on(l.team) ? '' : undefined} d={`M15 ${at[last][i].toFixed(1)}L58 ${labels[i].toFixed(1)}h12`} vectorEffect="non-scaling-stroke" />)}
      </svg>
      {lines.map((l, i) => {
        const team = club(l.team);
        const inner = <><Crest club={team} size={Math.min(32, gap - 4)} />{!slim && <span className="flex-1 min-w-0"><Fit text={team?.name ?? ''} max={15} min={8} className="stat-name !text-[color:var(--ink)]" /></span>}<b className="font-logik-extended-bold">{Math.round(l.rating)}</b></>;
        const own = { className: 'elo-team', style: { top: share(labels[i]), height: share(gap) }, 'data-on': on(l.team) ? '' : undefined, onMouseEnter: () => setHot(l.team) };
        return pick ? <button key={l.team} type="button" aria-label={team?.name} aria-pressed={lit.includes(l.team)} onClick={() => pick(l.team)} {...own}>{inner}</button> : <To key={l.team} to={places.team(l.team)} {...own}>{inner}</To>;
      })}
    </div>
  );
}
const START = '';
/** More stops than this, and every other one is named. */
const DENSE = 10;
