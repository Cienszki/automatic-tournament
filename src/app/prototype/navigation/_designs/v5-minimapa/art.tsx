'use client';

// The map, drawn: ground of two sides, high ground, river, lanes, trees; then every object as a
// link. Three sizes: the big map (labels), the minimap (camera, trail, pings) and the phone's map
// (only what a thumb can hit, larger).

import React, { memo, useMemo } from 'react';
import { useIsLight } from '../../_shared/context';
import { useNav } from '../../_shared/nav';
import { BOT, DIRE_BASE, DIRE_CAMPS, lineOf, MID, RADIANT_BASE, RADIANT_CAMPS, RIVER, SPOTS, smooth, TOP, trees, type Pt } from './geo';
import type { Lane, MapNode } from './nodes';

export type Mode = 'big' | 'mini' | 'phone';

/** What the phone's map names: the few big things; the rest stays a tap away. */
const PHONE_LABELS = ['ancient', 'fountain', 'pit', 'shop', 'throne'];

const OURS = 'var(--mm-ours)';
const THEIRS = 'var(--mm-theirs)';
const GOLD = 'var(--mm-gold)';

/** Everything that does not move: ground, river, lanes, trees. */
const Terrain = memo(function Terrain({ light, detail }: { light: boolean; detail: boolean }) {
  const forest = useMemo(() => trees([...RADIANT_CAMPS, ...DIRE_CAMPS, ...Object.values(SPOTS)]), []);
  const river = smooth(RIVER);
  const half = `${smooth(RIVER)} L1000,1000 L0,1000 Z`;
  return (
    <g aria-hidden pointerEvents="none">
      <rect width="1000" height="1000" fill="var(--mm-ground)" />
      <path d={`${smooth(RIVER)} L1000,1000 L1000,0 L0,0 Z`} fill="var(--mm-dire-ground)" />
      <path d={half} fill="var(--mm-radiant-ground)" />
      {/* High ground of both bases. */}
      {[RADIANT_BASE, DIRE_BASE].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={232} fill="var(--mm-high)" />
          <circle cx={x} cy={y} r={232} fill="none" stroke="var(--mm-cliff)" strokeWidth={5} strokeDasharray="2 9" strokeLinecap="round" />
        </g>
      ))}
      {/* Trees, each with its shadow. */}
      {detail && <g fill="rgba(0,0,0,.28)">{forest.map((t, i) => <circle key={i} cx={t.x + 2.5} cy={t.y + 3.5} r={t.r} />)}</g>}
      <g>{forest.map((t, i) => <circle key={i} cx={t.x} cy={t.y} r={t.r} fill={t.dire ? 'var(--mm-tree-dire)' : 'var(--mm-tree)'} />)}</g>
      {detail && <g fill={light ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.08)'}>{forest.filter((_, i) => i % 2 === 0).map((t, i) => <circle key={i} cx={t.x - t.r * 0.3} cy={t.y - t.r * 0.35} r={t.r * 0.45} />)}</g>}
      {/* River: bed, water, a glint. */}
      <path d={river} fill="none" stroke="var(--mm-bank)" strokeWidth={70} strokeLinecap="round" />
      <path d={river} fill="none" stroke="var(--mm-water)" strokeWidth={54} strokeLinecap="round" />
      {detail && <path d={river} fill="none" stroke="var(--mm-glint)" strokeWidth={4} strokeDasharray="30 46" strokeLinecap="round" transform="translate(-6,-5)" />}
      {/* Lanes. */}
      {[TOP, MID, BOT].map((l, i) => <path key={i} d={lineOf(l)} fill="none" stroke="var(--mm-lane)" strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />)}
      {detail && [TOP, MID, BOT].map((l, i) => <path key={i} d={lineOf(l)} fill="none" stroke="var(--mm-lane-mid)" strokeWidth={2} strokeDasharray="4 14" strokeLinecap="round" />)}
    </g>
  );
});

function Shape({ n, s }: { n: MapNode; s: number }) {
  const side = n.dire ? THEIRS : OURS;
  switch (n.kind) {
    case 'ancient': {
      const r = 30 * s;
      const hex = Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i + Math.PI / 6; return `${Math.cos(a) * r},${Math.sin(a) * r}`; }).join(' ');
      return <g><circle r={r * 1.9} fill={side} opacity={0.18} /><polygon points={hex} fill={side} stroke="var(--mm-edge)" strokeWidth={3 * s} /><circle r={r * 0.38} fill="var(--mm-edge)" /></g>;
    }
    case 'fountain': return <g><circle r={24 * s} fill="var(--mm-water)" stroke={OURS} strokeWidth={5 * s} /><circle r={9 * s} fill={OURS} /></g>;
    case 'tower': {
      const r = (n.current ? 15 : 12) * s;
      if (n.fallen) return <g opacity={0.75}><rect x={-r} y={-r} width={r * 2} height={r * 2} transform="rotate(45)" fill="none" stroke={side} strokeWidth={3 * s} /><path d={`M${-r * 0.6},${-r * 0.6} L${r * 0.6},${r * 0.6} M${r * 0.6},${-r * 0.6} L${-r * 0.6},${r * 0.6}`} stroke={side} strokeWidth={3 * s} /></g>;
      return <g>{n.current && <circle r={r * 2.2} fill={side} opacity={0.22} />}<rect x={-r} y={-r} width={r * 2} height={r * 2} transform="rotate(45)" fill={side} stroke="var(--mm-edge)" strokeWidth={2.5 * s} /></g>;
    }
    case 'station': return <g><rect x={-17 * s} y={-17 * s} width={34 * s} height={34 * s} rx={6 * s} fill={OURS} stroke="var(--mm-edge)" strokeWidth={2.5 * s} />{n.team?.logoUrl && <image href={n.team.logoUrl} x={-13 * s} y={-13 * s} width={26 * s} height={26 * s} preserveAspectRatio="xMidYMid meet" />}</g>;
    case 'creep': return <g><circle r={21 * s} fill="var(--mm-ground)" stroke={OURS} strokeWidth={3.5 * s} />{n.team?.logoUrl ? <image href={n.team.logoUrl} x={-15 * s} y={-15 * s} width={30 * s} height={30 * s} preserveAspectRatio="xMidYMid meet" clipPath="url(#mm-round)" /> : <text textAnchor="middle" dy="0.35em" fontSize={13 * s} fontWeight={700} fill="var(--ink)">{(n.team?.tag || n.team?.name || '?').slice(0, 3)}</text>}</g>;
    case 'rune': return <g><circle r={17 * s} fill="var(--mm-rune)" opacity={0.35} /><rect x={-8 * s} y={-8 * s} width={16 * s} height={16 * s} transform="rotate(45)" fill="var(--mm-rune)" stroke="var(--mm-edge)" strokeWidth={2 * s} /></g>;
    case 'camp': return <path d={`M0,${-11 * s} L${10 * s},${8 * s} L${-10 * s},${8 * s} Z`} fill={GOLD} stroke="var(--mm-edge)" strokeWidth={1.5 * s} opacity={n.dire ? 0.85 : 1} />;
    case 'pit': return <g><circle r={40 * s} fill="var(--mm-pit)" stroke={GOLD} strokeWidth={4 * s} /><path d={`M${-14 * s},${-6 * s} q${14 * s},${-22 * s} ${28 * s},0 M${-9 * s},${6 * s} h${18 * s}`} fill="none" stroke={GOLD} strokeWidth={4 * s} strokeLinecap="round" /></g>;
    case 'shop': case 'secret': return <g><rect x={-15 * s} y={-15 * s} width={30 * s} height={30 * s} rx={7 * s} fill={n.kind === 'secret' ? 'var(--mm-secret)' : OURS} stroke="var(--mm-edge)" strokeWidth={2.5 * s} /><circle r={6 * s} fill={GOLD} /></g>;
    case 'outpost': return <g><path d={`M${-4 * s},${18 * s} V${-20 * s}`} stroke="var(--mm-edge)" strokeWidth={4 * s} /><path d={`M${-4 * s},${-20 * s} L${20 * s},${-12 * s} L${-4 * s},${-3 * s} Z`} fill={side} /></g>;
    case 'shrine': return <g><circle r={15 * s} fill={OURS} stroke="var(--mm-edge)" strokeWidth={2.5 * s} /><path d={`M0,${-8 * s} V${8 * s} M${-8 * s},0 H${8 * s}`} stroke="var(--mm-edge)" strokeWidth={3 * s} /></g>;
    case 'throne': return <path d={`M${-18 * s},${10 * s} L${-18 * s},${-10 * s} L${-8 * s},0 L0,${-16 * s} L${8 * s},0 L${18 * s},${-10 * s} L${18 * s},${10 * s} Z`} fill={GOLD} stroke="var(--mm-edge)" strokeWidth={2.5 * s} />;
    case 'tormentor': return <g><rect x={-14 * s} y={-14 * s} width={28 * s} height={28 * s} transform="rotate(45)" fill="var(--mm-secret)" stroke="var(--mm-edge)" strokeWidth={2.5 * s} /><rect x={-5 * s} y={-5 * s} width={10 * s} height={10 * s} transform="rotate(45)" fill={GOLD} /></g>;
    case 'courier': return <g><circle r={15 * s} fill={OURS} stroke="var(--mm-edge)" strokeWidth={2.5 * s} /><path d={`M${-6 * s},${4 * s} L0,${-6 * s} L${6 * s},${4 * s}`} fill="none" stroke="var(--mm-edge)" strokeWidth={3 * s} strokeLinecap="round" /></g>;
    case 'ward': return <g><ellipse rx={18 * s} ry={11 * s} fill="var(--mm-ground)" stroke={GOLD} strokeWidth={3 * s} /><circle r={5 * s} fill={GOLD} /></g>;
    case 'area': return null;
  }
}

interface Props {
  nodes: MapNode[];
  lanes: Lane[];
  mode: Mode;
  hot?: string | null;
  setHot?: (id: string | null) => void;
  current?: string | null;
  camera?: { at: Pt; size: number } | null;
  trail?: Pt[];
  runeLabel?: string;
  /** Called before a move (to close an overlay). */
  onGo?: (n: MapNode) => void;
  title?: string;
  className?: string;
  /** Part of the map to show (x, y, w, h); the whole by default. */
  view?: [number, number, number, number];
}

export function MapArt({ nodes, lanes, mode, hot, setHot, current, camera, trail = [], runeLabel, onGo, title, className, view }: Props) {
  const nav = useNav();
  const light = useIsLight();
  const big = mode !== 'mini';
  const s = mode === 'phone' ? 1.55 : mode === 'mini' ? 1.25 : 1;
  const fs = mode === 'phone' ? 30 : 21;
  const shown = mode === 'phone' ? nodes.filter((n) => n.phone || n.kind === 'creep' || n.kind === 'tower') : nodes;
  const go = (e: React.MouseEvent, n: MapNode) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onGo?.(n);
    nav.go(n.place);
  };
  const label = (n: MapNode) => {
    const on = hot === n.id || current === n.id;
    if (!big || n.kind === 'area') return null;
    if (mode === 'phone' ? !PHONE_LABELS.includes(n.kind) && !n.next : !n.major && !on) return null;
    const below = n.at[1] < 140;
    const dy = n.kind === 'pit' ? 62 : n.kind === 'ancient' ? 66 : 38;
    const y = below ? dy : -dy + 8;
    // Keep the label inside the map: an estimate of its width (wide heading fonts included).
    const width = Math.max(n.label.length * fs * 0.78, mode === 'phone' ? 0 : (n.line?.length ?? 0) * fs * 0.5);
    const [cx] = n.at;
    const anchor = cx - width / 2 < 8 ? 'start' : cx + width / 2 > 992 ? 'end' : 'middle';
    const x = anchor === 'start' ? Math.max(8 - cx, -24) : anchor === 'end' ? Math.min(992 - cx, 24) : 0;
    return (
      <g className="mm-label" pointerEvents="none">
        <text x={x} y={y} textAnchor={anchor} className="font-logik-extended-bold uppercase" fontSize={fs} fill={on || n.next ? 'var(--mark)' : 'var(--ink-title)'} paintOrder="stroke" stroke="var(--mm-halo)" strokeWidth={fs * 0.32} strokeLinejoin="round">{n.label}</text>
        {n.line && mode !== 'phone' && <text x={x} y={y + fs * 0.95} textAnchor={anchor} fontSize={fs * 0.74} fill="var(--ink-muted)" paintOrder="stroke" stroke="var(--mm-halo)" strokeWidth={fs * 0.28} strokeLinejoin="round">{n.line}</text>}
      </g>
    );
  };
  const camSize = camera ? Math.min(1000, camera.size) : 0;
  return (
    <svg viewBox={view ? view.join(' ') : '0 0 1000 1000'} className={className} role={big ? 'group' : undefined} aria-label={big ? title : undefined} aria-hidden={big ? undefined : true} style={{ display: 'block', width: '100%', height: '100%' }}
      onMouseLeave={() => setHot?.(null)}>
      <defs><clipPath id="mm-round" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5" /></clipPath></defs>
      <Terrain light={light} detail={mode !== 'mini'} />
      {big && lanes.map((l) => (
        <a key={l.id} href={nav.href(l.place)} onClick={(e) => { if (e.button === 0 && !e.metaKey && !e.ctrlKey) { e.preventDefault(); nav.go(l.place); } }} className="mm-node" aria-label={l.label}>
          <text transform={`translate(${l.at[0]},${l.at[1]}) rotate(${l.angle > 90 || l.angle < -90 ? l.angle + 180 : l.angle})`} textAnchor="middle" fontSize={mode === 'phone' ? 34 : 24} className="font-logik-extended-bold uppercase" fill="var(--ink-heading)" letterSpacing="0.12em" opacity={0.9} paintOrder="stroke" stroke="var(--mm-halo)" strokeWidth={7}>{l.label}</text>
        </a>
      ))}
      {big && runeLabel && <text x={RIVER[2][0] - 40} y={RIVER[2][1] + 72} transform={`rotate(24 ${RIVER[2][0]} ${RIVER[2][1]})`} fontSize={mode === 'phone' ? 30 : 19} fill="var(--mm-rune)" className="font-logik-extended-bold uppercase" letterSpacing="0.1em" paintOrder="stroke" stroke="var(--mm-halo)" strokeWidth={6}>{runeLabel}</text>}
      {!big && shown.map((n) => (
        <g key={n.id} transform={`translate(${n.at[0]},${n.at[1]})`} className="mm-node" data-kind={n.kind} onClick={() => { onGo?.(n); nav.go(n.place); }} onMouseEnter={() => setHot?.(n.id)}>
          <circle r={30} fill="transparent" />
          {n.live && <circle r={26 * s} fill="none" stroke="var(--live)" strokeWidth={4} className="mm-ping" />}
          <g className="mm-shape"><Shape n={n} s={s} /></g>
        </g>
      ))}
      {big && shown.map((n) => (
        <a key={n.id} href={nav.href(n.place)} onClick={(e) => go(e, n)} onMouseEnter={() => setHot?.(n.id)} onFocus={() => setHot?.(n.id)} onBlur={() => setHot?.(null)}
          className="mm-node" data-kind={n.kind} aria-label={[n.label, n.line].filter(Boolean).join(', ')} aria-current={current === n.id ? 'page' : undefined}>
          <g transform={`translate(${n.at[0]},${n.at[1]})`}>
            {/* A target big enough to hit. */}
            <circle r={mode === 'phone' ? 46 : n.kind === 'area' ? 0 : 28} fill="transparent" />
            {(n.live || n.next) && <circle r={26 * s} fill="none" stroke={n.live ? 'var(--live)' : 'var(--mark)'} strokeWidth={4} className="mm-ping" />}
            <g className="mm-shape"><Shape n={n} s={s} /></g>
            {n.kind === 'area' && big && <text textAnchor="middle" fontSize={mode === 'phone' ? 40 : 30} className="font-logik-extended-bold uppercase mm-area" fill="var(--ink-heading)" letterSpacing="0.16em" paintOrder="stroke" stroke="var(--mm-halo)" strokeWidth={8}>{n.label}</text>}
            {label(n)}
          </g>
        </a>
      ))}
      {!big && trail.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={14} fill="var(--ink)" opacity={0.18 + i * 0.12} />)}
      {camera && camSize < 1000 && (
        <g className="mm-camera" style={{ transform: `translate(${camera.at[0]}px, ${camera.at[1]}px) scale(${camSize})` }}>
          <rect x={-0.5} y={-0.31} width={1} height={0.62} fill="var(--mm-cam-fill)" stroke="var(--ink-title)" strokeWidth={mode === 'mini' ? 2 : 2.5} vectorEffect="non-scaling-stroke" />
        </g>
      )}
    </svg>
  );
}
