'use client';

// Laboratorium, version 2 (the owner's second round): a chart to work with. Named axes with their units, a
// grid of round numbers, the medians, the trend and how strong it is; drag to zoom, the pointer reads both
// values off the axes. Players, teams and heroes, as a chart or as a table coloured by rank.

import { ArrowDown, ArrowUp, ZoomOut } from 'lucide-react';
import React, { useMemo, useRef, useState } from 'react';
import { METRICS, fmtClock, fmtPct, type MetricKey } from '@/features/stats/domain/metrics';
import type { HeroX, PlayerX, TeamX } from '@/features/stats/domain/model';
import { pctRank } from '@/features/stats/domain/rank';
import { count } from '@/lib/plural';
import { stageLocal } from '@/components/ui/ScaledStage';
import { mist } from '../../mist';
import { PlaceLink } from '../../nav';
import { Tip, TipText } from '../../pieces/tip';
import { Big, Crest, Face, HeroIcon, heroName, MARK, Muted, MUTED, Page, Stand, topHero, topHeroOfTeam, usePager, usePlaces, Words, type Hub, type S } from './parts';

type Kind = 'players' | 'teams' | 'heroes';
type Entity = PlayerX | TeamX | HeroX;
interface AxisDef { key: string; label: string; unit: string; desc: string; get: (e: any) => number; fmt: (v: number) => string; low?: boolean }

const dec = (d: number) => (v: number) => v.toLocaleString('pl-PL', { maximumFractionDigits: d });
const kilo = (v: number) => `${(v / 1000).toLocaleString('pl-PL', { maximumFractionDigits: 1 })} tys.`;
const UNIT: Partial<Record<MetricKey, string>> = { score: 'pkt na grę', gpm: 'złoto na minutę', xpm: 'doświadczenie na minutę', hdpm: 'obrażenia na minutę', lhpm: 'last hity na minutę', kp: '% zabójstw drużyny', kda: '(zabójstwa + asysty) ÷ śmierci' };
const ofPlayer = (k: MetricKey): AxisDef => { const m = METRICS[k]; return { key: k, label: m.label, unit: UNIT[k] ?? 'średnio na grę', desc: m.desc, get: (p: PlayerX) => p.agg[k].avg ?? 0, fmt: k === 'kp' ? fmtPct : dec(m.avgDigits), low: m.better === 'low' }; };
const AXES: Record<Kind, AxisDef[]> = {
  players: [
    ...(['score', 'kills', 'deaths', 'assists', 'kda', 'kp', 'gpm', 'xpm', 'lastHits', 'lhpm', 'denies', 'hdpm', 'heroDamage', 'netWorth', 'towerDamage', 'heroHealing', 'wards', 'dewards', 'stacks', 'runes', 'streak'] as MetricKey[]).map(ofPlayer),
    { key: 'wr', label: 'Wygrane', unit: '% gier', desc: 'Procent wygranych gier', get: (p: PlayerX) => p.wr, fmt: fmtPct },
    { key: 'games', label: 'Gry', unit: 'liczba gier', desc: 'Rozegrane gry', get: (p: PlayerX) => p.games, fmt: dec(0) },
    { key: 'pool', label: 'Pula bohaterów', unit: 'różni bohaterowie', desc: 'Liczba różnych bohaterów', get: (p: PlayerX) => p.heroes.length, fmt: dec(0) },
  ],
  teams: [
    { key: 'wr', label: 'Wygrane', unit: '% gier', desc: 'Procent wygranych gier', get: (t: TeamX) => t.wr, fmt: fmtPct },
    { key: 'kills', label: 'Zabójstwa', unit: 'średnio na grę', desc: 'Zabójstwa drużyny', get: (t: TeamX) => t.avg.kills, fmt: dec(1) },
    { key: 'deaths', label: 'Śmierci', unit: 'średnio na grę', desc: 'Śmierci drużyny', get: (t: TeamX) => t.avg.deaths, fmt: dec(1), low: true },
    { key: 'gpm', label: 'Złoto / min', unit: 'złoto na minutę, cała drużyna', desc: 'Łączne GPM drużyny', get: (t: TeamX) => t.avg.gpm, fmt: dec(0) },
    { key: 'dmg', label: 'Obrażenia', unit: 'bohaterom, średnio na grę', desc: 'Obrażenia bohaterom', get: (t: TeamX) => t.avg.heroDamage, fmt: kilo },
    { key: 'bld', label: 'Budynki', unit: 'obrażenia, średnio na grę', desc: 'Obrażenia budynkom', get: (t: TeamX) => t.avg.towerDamage, fmt: kilo },
    { key: 'wards', label: 'Wardy', unit: 'średnio na grę', desc: 'Postawione wardy', get: (t: TeamX) => t.avg.wards, fmt: dec(1) },
    { key: 'dew', label: 'Dewardy', unit: 'średnio na grę', desc: 'Zniszczone wardy', get: (t: TeamX) => t.avg.dewards, fmt: dec(1) },
    { key: 'stk', label: 'Stacki', unit: 'średnio na grę', desc: 'Zestackowane obozy', get: (t: TeamX) => t.avg.stacks, fmt: dec(1) },
    { key: 'rosh', label: 'Roshany', unit: 'średnio na grę', desc: 'Zabite Roshany', get: (t: TeamX) => t.avg.roshans, fmt: dec(2) },
    { key: 'dur', label: 'Czas gry', unit: 'minuty', desc: 'Średni czas gry', get: (t: TeamX) => t.avg.duration, fmt: fmtClock },
    { key: 'pool', label: 'Pula bohaterów', unit: 'różni bohaterowie', desc: 'Różni bohaterowie wybrani przez drużynę', get: (t: TeamX) => t.heroPicks.length, fmt: dec(0) },
  ],
  heroes: [
    { key: 'picks', label: 'Picki', unit: 'liczba gier', desc: 'Ile razy wybrany', get: (h: HeroX) => h.picks, fmt: dec(0) },
    { key: 'bans', label: 'Bany', unit: 'liczba gier', desc: 'Ile razy zbanowany', get: (h: HeroX) => h.bans, fmt: dec(0) },
    { key: 'wr', label: 'Wygrane', unit: '% gier', desc: 'Procent wygranych', get: (h: HeroX) => h.wr, fmt: fmtPct },
    { key: 'k', label: 'Zabójstwa', unit: 'średnio na grę', desc: 'Średnie zabójstwa', get: (h: HeroX) => h.avgK, fmt: dec(1) },
    { key: 'd', label: 'Śmierci', unit: 'średnio na grę', desc: 'Średnie śmierci', get: (h: HeroX) => h.avgD, fmt: dec(1), low: true },
    { key: 'a', label: 'Asysty', unit: 'średnio na grę', desc: 'Średnie asysty', get: (h: HeroX) => h.avgA, fmt: dec(1) },
    { key: 'gpm', label: 'Złoto / min', unit: 'złoto na minutę', desc: 'Średnie GPM', get: (h: HeroX) => h.avgGpm, fmt: dec(0) },
    { key: 'players', label: 'Gracze', unit: 'różni gracze', desc: 'Ilu różnych graczy nim grało', get: (h: HeroX) => h.players.length, fmt: dec(0) },
  ],
};
const PRESETS: Record<Kind, [string, string, string][]> = {
  players: [['gpm', 'hdpm', 'Farma i obrażenia'], ['deaths', 'kills', 'Śmierci i zabójstwa'], ['wards', 'dewards', 'Wizja'], ['kp', 'wr', 'Udział i wygrane']],
  teams: [['kills', 'wr', 'Zabójstwa i wygrane'], ['wards', 'deaths', 'Wizja i śmierci'], ['pool', 'wr', 'Pula i wygrane']],
  heroes: [['picks', 'wr', 'Picki i wygrane'], ['bans', 'picks', 'Bany i picki']],
};
const KINDS = [['players', 'Gracze'], ['teams', 'Drużyny'], ['heroes', 'Bohaterowie']] as const;
const nameOf = (e: Entity, k: Kind) => (k === 'heroes' ? heroName((e as HeroX).heroId) : (e as PlayerX).name);
const idOf = (e: Entity, k: Kind) => (k === 'heroes' ? String((e as HeroX).heroId) : (e as PlayerX).id);
function Dot({ e, kind, size, ring }: { e: Entity; kind: Kind; size: number; ring?: string }) {
  if (kind === 'players') return <Face p={e as PlayerX} size={size} ring={ring} />;
  if (kind === 'teams') return <Crest x={e as TeamX} size={size * 1.15} />;
  return <HeroIcon heroId={(e as HeroX).heroId} size={size} />;
}

/** Round numbers across a range, and how far apart they are. */
function ticksOf(lo: number, hi: number, n: number): { at: number[]; step: number } {
  const raw = (hi - lo) / Math.max(1, n);
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * pow).find((k) => k >= raw) ?? 10 * pow;
  const at: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) at.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return { at, step };
}
/** The straight line closest to all points, and Pearson's r. */
function fit(p: { x: number; y: number }[]) {
  const n = p.length;
  const [mx, my] = [p.reduce((a, q) => a + q.x, 0) / n, p.reduce((a, q) => a + q.y, 0) / n];
  let [sxy, sxx, syy] = [0, 0, 0];
  for (const q of p) { sxy += (q.x - mx) * (q.y - my); sxx += (q.x - mx) ** 2; syy += (q.y - my) ** 2; }
  const b = sxx ? sxy / sxx : 0;
  return { b, a: my - b * mx, r: sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0 };
}
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const strength = (r: number) => { const a = Math.abs(r); return a < 0.2 ? 'Brak związku' : `${a < 0.45 ? 'Słaby' : a < 0.7 ? 'Wyraźny' : 'Silny'} związek${r < 0 ? ', odwrotny' : ''}`; };

interface View { x0: number; x1: number; y0: number; y1: number }
const M = { l: 84, r: 16, t: 16, b: 62 };

function Chart({ ents, kind, ax, ay, w, h, hot, setHot, phone }: { ents: Entity[]; kind: Kind; ax: AxisDef; ay: AxisDef; w: number; h: number; hot: string; setHot: (id: string) => void; phone: boolean }) {
  const at = usePlaces();
  const ref = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<View | null>(null);
  const [brush, setBrush] = useState<{ sx: number; sy: number; ex: number; ey: number } | null>(null);
  const [cross, setCross] = useState<{ x: number; y: number } | null>(null);
  const all = useMemo(() => ents.map((e) => ({ e, id: idOf(e, kind), x: ax.get(e), y: ay.get(e) })).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)), [ents, kind, ax, ay]);
  const whole = useMemo<View>(() => { const r = (v: number[]) => { const [a, b] = [Math.min(...v), Math.max(...v)]; const d = (b - a) * 0.07 || 1; return [a >= 0 ? Math.max(0, a - d) : a - d, b + d]; }; const [x0, x1] = r(all.map((p) => p.x)); const [y0, y1] = r(all.map((p) => p.y)); return { x0, x1, y0, y1 }; }, [all]);
  const v = zoom ?? whole;
  const m = phone ? { ...M, l: 58, r: 6 } : M;
  const [W, H] = [w - m.l - m.r, h - m.t - m.b];
  const sx = (k: number) => m.l + ((k - v.x0) / (v.x1 - v.x0)) * W;
  const sy = (k: number) => m.t + H - ((k - v.y0) / (v.y1 - v.y0)) * H;
  const ux = (px: number) => v.x0 + ((px - m.l) / W) * (v.x1 - v.x0);
  const uy = (py: number) => v.y0 + ((m.t + H - py) / H) * (v.y1 - v.y0);
  const tx = ticksOf(v.x0, v.x1, phone ? 4 : 9);
  const ty = ticksOf(v.y0, v.y1, phone ? 6 : 8);
  const line = fit(all);
  const [mx, my] = [median(all.map((p) => p.x)), median(all.map((p) => p.y))];
  const inside = (p: { x: number; y: number }) => p.x >= v.x0 && p.x <= v.x1 && p.y >= v.y0 && p.y <= v.y1;
  const seen = all.filter(inside);
  const d = phone ? 24 : seen.length > 70 ? 28 : seen.length > 24 ? 34 : 42;
  const over = (p: { x: number; y: number }) => p.x >= m.l && p.x <= m.l + W && p.y >= m.t && p.y <= m.t + H;
  const local = (e: React.PointerEvent) => stageLocal(ref.current!, e.clientX, e.clientY);
  const tick = (k: number, step: number, a: AxisDef) => (step >= 1 || a.fmt(k) !== a.fmt(k + step) ? a.fmt(k) : dec(3)(k));
  return (
    <div ref={ref} className="relative select-none" style={{ width: w, height: h, cursor: brush ? 'zoom-in' : 'crosshair', touchAction: phone ? undefined : 'none' }}
      onPointerDown={(e) => { if (phone || e.button || (e.target as HTMLElement).closest('a, button')) return; const p = local(e); if (!over(p)) return; e.currentTarget.setPointerCapture(e.pointerId); setBrush({ sx: p.x, sy: p.y, ex: p.x, ey: p.y }); }}
      onPointerMove={(e) => { const p = local(e); setCross(over(p) ? p : null); if (brush) setBrush({ ...brush, ex: Math.max(m.l, Math.min(m.l + W, p.x)), ey: Math.max(m.t, Math.min(m.t + H, p.y)) }); }}
      onPointerLeave={() => setCross(null)}
      onPointerUp={() => { if (brush && Math.abs(brush.ex - brush.sx) > 16 && Math.abs(brush.ey - brush.sy) > 16) setZoom({ x0: ux(Math.min(brush.sx, brush.ex)), x1: ux(Math.max(brush.sx, brush.ex)), y0: uy(Math.max(brush.sy, brush.ey)), y1: uy(Math.min(brush.sy, brush.ey)) }); setBrush(null); }}
      onDoubleClick={() => setZoom(null)}>
      <svg width={w} height={h} className="absolute inset-0">
        <defs><clipPath id="lab-in"><rect x={m.l} y={m.t} width={W} height={H} /></clipPath></defs>
        <g clipPath="url(#lab-in)">
          {tx.at.concat(tx.at.map((k) => k + tx.step / 2), tx.at[0] - tx.step / 2).map((k, i) => <line key={`x${i}`} x1={sx(k)} x2={sx(k)} y1={m.t} y2={m.t + H} stroke="var(--ink)" strokeOpacity={i < tx.at.length ? 0.16 : 0.06} />)}
          {ty.at.concat(ty.at.map((k) => k + ty.step / 2), ty.at[0] - ty.step / 2).map((k, i) => <line key={`y${i}`} x1={m.l} x2={m.l + W} y1={sy(k)} y2={sy(k)} stroke="var(--ink)" strokeOpacity={i < ty.at.length ? 0.16 : 0.06} />)}
          <line x1={sx(mx)} x2={sx(mx)} y1={m.t} y2={m.t + H} stroke="var(--b)" strokeDasharray="7 5" strokeWidth={1.5} /><line x1={m.l} x2={m.l + W} y1={sy(my)} y2={sy(my)} stroke="var(--b)" strokeDasharray="7 5" strokeWidth={1.5} />
          {Math.abs(line.r) >= 0.2 && <line x1={sx(v.x0)} x2={sx(v.x1)} y1={sy(line.a + line.b * v.x0)} y2={sy(line.a + line.b * v.x1)} stroke="var(--mark)" strokeWidth={3} strokeOpacity={0.6} />}
        </g>
        <path d={`M${m.l} ${m.t}V${m.t + H}H${m.l + W}`} fill="none" stroke="var(--ink)" strokeOpacity={0.65} strokeWidth={1.5} />
        {tx.at.map((k) => <g key={k}><line x1={sx(k)} x2={sx(k)} y1={m.t + H} y2={m.t + H + 6} stroke="var(--ink)" strokeOpacity={0.65} /><text x={sx(k)} y={m.t + H + 22} fontSize={13} textAnchor="middle" fill="var(--ink)" className="tabular-nums">{tick(k, tx.step, ax)}</text></g>)}
        {ty.at.map((k) => <g key={k}><line x1={m.l - 6} x2={m.l} y1={sy(k)} y2={sy(k)} stroke="var(--ink)" strokeOpacity={0.65} /><text x={m.l - 11} y={sy(k) + 4.5} fontSize={13} textAnchor="end" fill="var(--ink)" className="tabular-nums">{tick(k, ty.step, ay)}</text></g>)}
        <text x={m.l + W / 2} y={h - 10} textAnchor="middle" fontSize={15} fill="var(--ink-heading)" fontWeight={700}>{ax.label}<tspan fontWeight={400} fill="var(--ink-muted)" fontSize={13.5}>{`  [${ax.unit}]`}</tspan></text>
        <text transform={`translate(${phone ? 12 : 17} ${m.t + H / 2}) rotate(-90)`} textAnchor="middle" fontSize={15} fill="var(--ink-heading)" fontWeight={700}>{ay.label}<tspan fontWeight={400} fill="var(--ink-muted)" fontSize={13.5}>{`  [${ay.unit}]`}</tspan></text>
        {!phone && mx > v.x0 && mx < v.x1 && <text x={sx(mx) + 6} y={m.t + 13} fontSize={12.5} fill="var(--b)">mediana {ax.fmt(mx)}</text>}
        {!phone && my > v.y0 && my < v.y1 && <text x={m.l + 8} y={sy(my) - 6} fontSize={12.5} fill="var(--b)">mediana {ay.fmt(my)}</text>}
      </svg>
      {seen.map((p) => { const place = kind === 'players' ? at.player(p.e as PlayerX) : kind === 'teams' ? at.team(p.e as TeamX) : undefined; const on = p.id === hot; const look: React.CSSProperties = { left: sx(p.x), top: sy(p.y), transform: `translate(-50%, -50%) scale(${on ? 1.4 : 1})`, zIndex: on ? 9 : 1, transition: 'left 320ms cubic-bezier(.2,.8,.2,1), top 320ms cubic-bezier(.2,.8,.2,1), transform 140ms', opacity: brush ? 0.55 : 1 }; const inner = <><Dot e={p.e} kind={kind} size={d} ring={on ? 'var(--accent)' : 'var(--surface)'} />{seen.length <= 14 && !phone && <span className="absolute left-1/2 -translate-x-1/2 top-full mt-0.5 text-[12.5px] whitespace-nowrap font-semibold" style={{ textShadow: '0 0 5px var(--surface), 0 0 5px var(--surface)' }}>{nameOf(p.e, kind)}</span>}</>;
        const props = { className: 'absolute block outline-none', style: look, onMouseEnter: () => setHot(p.id), onFocus: () => setHot(p.id), 'aria-label': `${nameOf(p.e, kind)}: ${ax.fmt(p.x)}, ${ay.fmt(p.y)}` };
        return place ? <PlaceLink key={p.id} to={place} {...props}>{inner}</PlaceLink> : <button key={p.id} type="button" {...props} onClick={() => setHot(p.id)}>{inner}</button>; })}
      {brush && <span aria-hidden className="absolute pointer-events-none z-10" style={{ left: Math.min(brush.sx, brush.ex), top: Math.min(brush.sy, brush.ey), width: Math.abs(brush.ex - brush.sx), height: Math.abs(brush.ey - brush.sy), background: 'var(--accent-wash)', outline: '1.5px solid var(--accent)' }} />}
      {cross && <span aria-hidden className="pointer-events-none absolute inset-0 z-[8]">
        <span className="absolute" style={{ left: cross.x, top: cross.y, height: m.t + H - cross.y, borderLeft: '1px solid var(--mark)' }} /><span className="absolute" style={{ left: m.l, top: cross.y, width: cross.x - m.l, borderTop: '1px solid var(--mark)' }} />
        <b className="lab-read" style={{ left: cross.x, top: m.t + H + 3, transform: 'translateX(-50%)' }}>{ax.fmt(ux(cross.x))}</b><b className="lab-read" style={{ right: w - m.l + 3, top: cross.y, transform: 'translateY(-50%)' }}>{ay.fmt(uy(cross.y))}</b>
      </span>}
      {zoom && <button type="button" className="sx-btn absolute z-20 !min-h-[36px] !text-[14px]" style={{ right: m.r + 10, top: m.t + 10 }} onClick={() => setZoom(null)}><ZoomOut className="w-4 h-4" />Całość</button>}
    </div>
  );
}

function Table({ ents, kind, s }: { ents: Entity[]; kind: Kind; s: S }) {
  const cols = AXES[kind].slice(0, s.phone ? 7 : 13);
  const [by, setBy] = useState(cols[0].key);
  const [up, setUp] = useState(false);
  const pools = useMemo(() => new Map(cols.map((a) => [a.key, ents.map((e) => a.get(e))])), [cols, ents]);
  const a = cols.find((c) => c.key === by) ?? cols[0];
  const rows = [...ents].sort((p, q) => (up ? 1 : -1) * (a.get(p) - a.get(q)));
  const row = 38;
  const pg = usePager(rows, s.phone ? 12 : Math.max(5, Math.floor((s.h - 182) / row)), `${kind}${by}${up}`);
  const grid = `${s.phone ? 150 : 236}px repeat(${cols.length}, minmax(${s.phone ? 74 : 0}px, 1fr))`;
  return (
    <div className={s.phone ? 'overflow-x-auto mt-4' : 'mt-3'}><div style={{ minWidth: s.phone ? 700 : undefined }}>
      <div className="grid h-[50px] items-end pb-1" style={{ gridTemplateColumns: grid }}><span />{cols.map((c) => <Tip key={c.key} passive tip={<TipText title={c.label}>{c.desc} ({c.unit}){c.low ? '. Mniej znaczy lepiej' : ''}</TipText>} className="sx-words justify-center"><button type="button" aria-pressed={c.key === by} onClick={() => mist(() => { if (c.key === by) setUp(!up); else { setBy(c.key); setUp(false); } })} className="!text-[13px] !whitespace-normal !leading-tight text-center">{c.label}{c.key === by && (up ? <ArrowUp className="inline w-3.5 h-3.5" /> : <ArrowDown className="inline w-3.5 h-3.5" />)}</button></Tip>)}</div>
      {pg.rows.map((e, i) => <div key={idOf(e, kind)} className="grid items-stretch" style={{ gridTemplateColumns: grid, height: row, borderTop: '1px solid var(--line)' }}><span className="flex items-center gap-2.5 pr-3"><Muted className="w-6 text-right tabular-nums">{pg.from + i + 1}</Muted><Dot e={e} kind={kind} size={27} /><span className="flex-1 min-w-0"><Big text={nameOf(e, kind)} max={15} min={8} style={{ color: 'var(--ink)' }} /></span></span>
        {cols.map((c) => { const pr = pctRank(pools.get(c.key)!, c.get(e)); const good = c.low ? 1 - pr : pr; return <span key={c.key} title={`Lepiej niż ${Math.round(good * 100)}%`} className="flex items-center justify-center tabular-nums" style={{ margin: 1, fontWeight: c.key === by ? 700 : 400, background: `color-mix(in srgb, ${good >= 0.5 ? 'var(--win)' : 'var(--loss)'} ${Math.round(Math.abs(good - 0.5) * 2 * 50)}%, transparent)` }}>{c.fmt(c.get(e))}</span>; })}</div>)}
      {pg.pager}
    </div></div>
  );
}

const Pick = ({ v, set, label, kind }: { v: string; set: (k: string) => void; label: string; kind: Kind }) => <label className="inline-flex items-center gap-2"><Muted>{label}</Muted><select value={v} onChange={(e) => set(e.target.value)} className="bg-transparent font-bold text-[16px] py-1 outline-none focus-visible:outline-2" style={{ color: 'var(--ink)', borderBottom: '2px solid var(--accent)' }}>{AXES[kind].map((k) => <option key={k.key} value={k.key} style={{ color: '#111', background: '#fff' }}>{k.label}</option>)}</select></label>;

export function LaboratoriumMapa() { return <Page>{(s, hub) => <Lab s={s} hub={hub} />}</Page>; }
function Lab({ s, hub }: { s: S; hub: Hub }) {
  const [kind, setKind] = useState<Kind>('players');
  const [view, setView] = useState<'plot' | 'table'>('plot');
  const [xy, setXy] = useState<Record<Kind, [string, string]>>({ players: ['gpm', 'hdpm'], teams: ['kills', 'wr'], heroes: ['picks', 'wr'] });
  const [hot, setHot] = useState('');
  const { model } = hub;
  const ents = useMemo<Entity[]>(() => (kind === 'players' ? model.players.filter((p) => p.games >= model.minGames) : kind === 'teams' ? model.teams.filter((t) => t.games.length >= 2) : model.heroes.filter((h) => h.picks >= 2)), [model, kind]);
  const [x, y] = xy[kind];
  const [ax, ay] = [x, y].map((k) => AXES[kind].find((a) => a.key === k)!);
  const set = (nx: string, ny: string) => setXy({ ...xy, [kind]: [nx, ny] });
  const r = useMemo(() => fit(ents.map((e) => ({ x: ax.get(e), y: ay.get(e) }))).r, [ents, ax, ay]);
  const e = ents.find((q) => idOf(q, kind) === hot) ?? [...ents].sort((a, b) => pctRank(ents.map(ax.get), ax.get(b)) + pctRank(ents.map(ay.get), ay.get(b)) - pctRank(ents.map(ax.get), ax.get(a)) - pctRank(ents.map(ay.get), ay.get(a)))[0];
  const W = s.phone ? s.w : s.w * 0.75;
  if (!e) return null;
  const hero = kind === 'players' ? topHero(e as PlayerX) : kind === 'teams' ? topHeroOfTeam(e as TeamX) : (e as HeroX).heroId;
  return (
    <>
      <div className="pt-3 flex flex-wrap items-center gap-x-9 gap-y-1">
        <Words items={KINDS} on={kind} pick={setKind} /><Words items={[['plot', 'Wykres'], ['table', 'Tabela']] as const} on={view} pick={setView} />
        {view === 'plot' && <><Pick label="Oś X" v={x} set={(k) => set(k, y)} kind={kind} /><Pick label="Oś Y" v={y} set={(k) => set(x, k)} kind={kind} /><Words className="lg:ml-auto" items={PRESETS[kind].map(([a, b, l]) => [`${a}|${b}`, l] as const)} on={`${x}|${y}`} pick={(v) => { const [a, b] = v.split('|'); set(a, b); }} /></>}
      </div>
      {view === 'table' ? <Table key={kind} ents={ents} kind={kind} s={s} /> : (
        <div className={s.phone ? 'mt-4' : 'flex-1 min-h-0 flex mt-3'}>
          <Chart key={`${kind}${x}${y}`} ents={ents} kind={kind} ax={ax} ay={ay} w={W} h={s.phone ? 480 : s.h - (s.w < 1500 ? 98 : 64)} hot={idOf(e, kind)} setHot={setHot} phone={s.phone} />
          <div className={s.phone ? 'mt-6' : 'flex-1 min-w-0 pl-9 flex flex-col justify-between pb-4'}>
            <div className="pt-2"><b className="font-logik-extended-bold tabular-nums text-[34px] leading-none" style={MARK}>r = {r.toFixed(2).replace('.', ',').replace('-', '−')}</b><span className="block mt-1.5 text-[15px] font-bold">{strength(r)}</span><Muted className="block text-[13px]">{count(ents.length, 'punkt', 'punkty', 'punktów')} na wykresie</Muted></div>
            <div key={idOf(e, kind)}>
              <Stand heroId={hero} w="100%" h={s.phone ? 200 : s.h * 0.36} big />
              <span className="flex items-center gap-4 mt-5">{kind !== 'heroes' && <Dot e={e} kind={kind} size={60} />}<span className="flex-1 min-w-0"><Big text={nameOf(e, kind)} max={30} min={12} />{kind === 'players' && <span style={MUTED}>{(e as PlayerX).team?.name}</span>}</span></span>
              {[ax, ay].map((a) => <span key={a.key} className="flex items-baseline justify-between gap-4 mt-2.5 pb-2" style={{ borderBottom: '1px solid var(--line)' }}><span className="leading-tight">{a.label}<Muted className="block text-[12.5px]">{a.unit}</Muted></span><b className="font-logik-extended-bold tabular-nums text-[24px]" style={MARK}>{a.fmt(a.get(e))}</b></span>)}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
