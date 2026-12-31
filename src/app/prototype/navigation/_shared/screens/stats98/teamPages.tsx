'use client';

// Ranking Elo, Odciski drużyn and Kolekcja bohaterów: two new versions of each (WP-98).

import React, { useMemo, useState } from 'react';
import { heroAttr, ATTR_COLOR, type HeroAttr } from '@/features/stats/domain/heroes';
import type { Model, TeamX } from '@/features/stats/domain/model';
import { pctRank } from '@/features/stats/domain/rank';
import { fmtDay, winProb } from '@/features/stats/domain/season';
import { getHeroData, heroIdToName } from '@/lib/hero-mapping';
import { useIsLight } from '../../context';
import { HeroWide } from '../../pieces/basics';
import { apart, Big, Crest, H, HeroIcon, heroName, MARK, Muted, MUTED, Num, Page, pct, Rows, type Hub, type S, Stand, To, topHeroOfTeam, usePlaces, useTeamColor, useTeamPick, Versus, wins, Words } from './parts';
import { TeamPick } from './fan';
import { mist } from '../../mist';

// -- Elo ------------------------------------------------------------------------------------------------------------

function useDuel(hub: Hub) {
  const [a, setA] = useState(hub.elo[0]?.team.id ?? '');
  const [b, setB] = useState(hub.elo[1]?.team.id ?? '');
  /** A click moves the earlier choice out. */
  const pick = (id: string) => { if (id === a || id === b) return; setA(b); setB(id); };
  const of = (id: string) => hub.elo.find((x) => x.team.id === id) ?? hub.elo[0];
  return { a: of(a), b: of(b), pick };
}
function Odds({ a, b, w }: { a: Hub['elo'][number]; b: Hub['elo'][number]; w: number }) {
  const color = useTeamColor();
  const p = winProb(a.rating, b.rating);
  const d = Math.min(92, w * 0.17);
  return (
    <div><div className="flex items-center gap-4"><Crest x={a.team} size={d} /><span className="flex-1 flex justify-between font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: Math.min(52, (w - 2 * d - 56) / 7) }}><span>{pct(p)}</span><span>{pct(1 - p)}</span></span><Crest x={b.team} size={d} /></div>
      <div className="mt-3"><Versus a={p} h={7} ca={color(a.team.id)} cb={color(b.team.id)} /></div>
      <div className="flex justify-between gap-6 mt-2"><span className="flex-1 min-w-0"><Big text={a.team.name} max={18} min={9} /></span><span className="flex-1 min-w-0 text-right"><Big text={b.team.name} max={18} min={9} /></span></div></div>
  );
}

/** A game after midnight belongs to the evening before. */
const NIGHT = 5 * 3600;
/** The rating after every day of games, the same days for all: a team that did not play goes straight on, and
 *  every line reaches today. A long season goes by its rounds or weeks. */
function daysOf(hub: Hub) {
  const dayOf = (at: number) => fmtDay(at - NIGHT);
  const last = new Map<string, number>();
  for (const g of [...hub.model.games].sort((p, q) => p.start - q.start)) last.set(dayOf(g.start), g.start);
  if (last.size > 10 && hub.elo[0]?.ends) return { labels: hub.slices.map((x) => x.short), data: hub.elo.map((l) => l.ends!) };
  const stops = [...last.values()];
  return { labels: [...last.keys()], data: hub.elo.map((l) => [1500, ...stops.map((at) => l.points.filter((p, i) => i === 0 || p.at <= at).at(-1)!.r)]) };
}
/** Lines at (nearly) one height run side by side, `gap` apart, around the height they share. */
function lanes(ys: number[], gap: number): number[] {
  const blocks: { ids: number[]; sum: number }[] = [];
  const top = (b: (typeof blocks)[number]) => b.sum / b.ids.length - ((b.ids.length - 1) / 2) * gap;
  for (const i of ys.map((_, k) => k).sort((p, q) => ys[p] - ys[q] || p - q)) {
    let b = { ids: [i], sum: ys[i] };
    while (blocks.length && top(blocks[blocks.length - 1]) + blocks[blocks.length - 1].ids.length * gap > top(b)) { const up = blocks.pop()!; b = { ids: [...up.ids, ...b.ids], sum: up.sum + b.sum }; }
    blocks.push(b);
  }
  const out = [...ys];
  for (const b of blocks) b.ids.forEach((i, k) => { out[i] = top(b) + k * gap; });
  return out;
}

/** 2: every team's line in its own colour; two chosen ones stand out and show their odds. */
export function EloLinie() { return <Page>{(s, hub) => <Lines s={s} hub={hub} />}</Page>; }
function Lines({ s, hub }: { s: S; hub: Hub }) {
  const color = useTeamColor();
  const { a, b, pick } = useDuel(hub);
  const [hot, setHot] = useState('');
  const W = s.phone ? s.w : s.w * 0.74;
  const Hh = s.phone ? 480 : s.h - 24;
  const { labels, data } = useMemo(() => daysOf(hub), [hub]);
  const steps = Math.max(...data.map((d) => d.length)) - 1;
  const all = data.flat();
  const [lo, hi] = [Math.min(...all) - 8, Math.max(...all) + 8];
  const side = s.phone ? 92 : 250;
  const x = (k: number) => 40 + (k / Math.max(1, steps)) * (W - side - 112);
  const y = (v: number) => Hh - 34 - ((v - lo) / (hi - lo)) * (Hh - 54);
  const gap = Math.min(40, (Hh - 40) / hub.elo.length);
  // All start at one point, then each has its own lane.
  const at = Array.from({ length: steps + 1 }, (_, k) => lanes(data.map((d) => y(d[k])), k ? (s.phone ? 4 : 9) : 0));
  const ys = apart(hub.elo.map((l) => y(l.rating)), gap, gap / 2, Hh - 34);
  const lit = (id: string) => (hot ? hot === id : id === a.team.id || id === b.team.id);
  const step = hi - lo > 240 ? 100 : hi - lo > 110 ? 50 : 20;
  return (
    <div className={s.phone ? 'flex flex-col gap-8' : 'flex-1 min-h-0 flex gap-10 pt-4'}>
      <div className="relative shrink-0" style={{ width: W, height: Hh }} onMouseLeave={() => setHot('')}>
        <svg aria-hidden width={W} height={Hh} className="absolute inset-0 overflow-visible">
          {Array.from({ length: 12 }, (_, k) => Math.ceil(lo / step) * step + k * step).filter((v) => v < hi).map((v) => <g key={v}><line x1={40} x2={x(steps)} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={32} y={y(v) + 4} fontSize={12} textAnchor="end" fill="var(--ink-muted)">{v}</text></g>)}
          {labels.map((text, k) => (s.phone ? k === 0 || k === labels.length - 1 : labels.length < 11 || k % 2 === 1) && <text key={k} x={x(k + 1)} y={Hh - 8} fontSize={13} textAnchor="middle" fill="var(--ink-muted)">{text}</text>)}
          {hub.elo.map((l, i) => { const on = lit(l.team.id); const [ex, ey] = [x(steps), at[steps][i]]; const c = color(l.team.id); return (
            <g key={l.team.id} opacity={on ? 1 : hot ? 0.25 : 0.6} style={{ transition: 'opacity 160ms' }}>
              <path d={at.map((row, k) => `${k ? 'L' : 'M'}${x(k)} ${row[i]}`).join('')} strokeLinejoin="round" fill="none" stroke={c} strokeWidth={on ? 6 : s.phone ? 2 : 3} strokeLinecap="round" />
              {/* The data ends in its dot. The label's thin grey pointer starts away from it. */}
              <circle cx={ex} cy={ey} r={on ? 8 : 5} fill={c} stroke="var(--surface)" strokeWidth={2} />
              <path d={`M${ex + 15} ${ey}L${W - side - 14} ${ys[i]}h12`} fill="none" stroke="var(--ink-muted)" strokeWidth={1} strokeDasharray="1.5 4" />
            </g>); })}
        </svg>
        {hub.elo.map((l, i) => <button key={l.team.id} type="button" title={l.team.name} aria-pressed={l === a || l === b} onClick={() => mist(() => pick(l.team.id))} onMouseEnter={() => setHot(l.team.id)} className="absolute flex items-center gap-2.5 text-left" style={{ left: W - side + 6, width: side - 6, top: ys[i] - gap / 2, height: gap, opacity: lit(l.team.id) ? 1 : 0.72 }}><Crest x={l.team} size={Math.min(32, gap - 4)} />{!s.phone && <span className="flex-1 min-w-0"><Big text={l.team.name} max={15} min={8} style={{ color: 'var(--ink)' }} /></span>}<b className="tabular-nums font-logik-extended-bold text-[15px]">{Math.round(l.rating)}</b></button>)}
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-between pb-4"><div><Odds a={a} b={b} w={s.phone ? s.w : s.w * 0.26 - 40} /></div><Upsets hub={hub} n={s.low ? 3 : 5} /></div>
    </div>
  );
}
function Upsets({ hub, n }: { hub: Hub; n: number }) {
  const at = usePlaces();
  const list = useMemo(() => {
    const r = new Map<string, number>(); const seen = new Set<string>(); const out: { w: TeamX; l: TeamX; p: number; id: string }[] = [];
    for (const g of [...hub.model.games].sort((x, y) => x.start - y.start)) {
      const [a, b] = [r.get(g.radiant) ?? 1500, r.get(g.dire) ?? 1500]; const p = winProb(a, b); const won = g.radiantWin ? 1 : 0;
      const m = g.match; if (m?.winnerId && !seen.has(m.id)) { seen.add(m.id); const w = hub.model.teamById.get(m.winnerId); const l = hub.model.teamById.get(m.winnerId === m.teamA ? m.teamB : m.teamA); if (w && l) out.push({ w, l, id: m.id, p: m.winnerId === g.radiant ? p : 1 - p }); }
      r.set(g.radiant, a + 32 * (won - p)); r.set(g.dire, b - 32 * (won - p));
    }
    return out.filter((x) => x.p < 0.495).sort((x, y) => x.p - y.p).slice(0, n);
  }, [hub, n]);
  if (!list.length) return null;
  return <div><H className="mb-1">Największe niespodzianki</H>{list.map((u) => <To key={u.id} to={at.match(u.id)} className="sx-li flex items-center gap-3 h-[46px]"><Crest x={u.w} size={32} /><span className="flex-1 min-w-0"><Big text={u.w.name} max={15} min={9} className="ov-name" style={{ color: 'var(--ink)' }} /><Muted className="block text-[13px]"><Big text={`pokonali ${u.l.name}`} max={13} min={8} style={{ ...MUTED, fontFamily: 'inherit', fontWeight: 400 }} /></Muted></span><b className="tabular-nums" style={MARK}>{pct(u.p)}</b></To>)}</div>;
}

/** 3: a ladder: each team stands at the height of its rating; two clicks set up a match. */
export function EloDrabina() { return <Page>{(s, hub) => <Ladder s={s} hub={hub} />}</Page>; }
function Ladder({ s, hub }: { s: S; hub: Hub }) {
  const color = useTeamColor();
  const { a, b, pick } = useDuel(hub);
  const row = s.phone ? 46 : Math.min(76, (s.h - 30) / hub.elo.length);
  const [lo, hi] = [hub.elo[hub.elo.length - 1].rating, hub.elo[0].rating];
  const list = <ol>{hub.elo.map((l, i) => { const before = l.points[Math.max(0, l.points.length - 4)].r; const ch = Math.round(l.rating - before); const on = l === a || l === b; return (
    <li key={l.team.id} className="sx-li" data-on={on ? '' : undefined} style={{ height: row }}><button type="button" aria-pressed={on} onClick={() => mist(() => pick(l.team.id))} className="sx-row"><Muted className="w-6 text-right">{i + 1}</Muted><Crest x={l.team} size={Math.min(38, row - 6)} /><span style={{ width: s.phone ? 118 : 200 }}><Big text={l.team.name} max={18} min={9} style={{ color: 'var(--ink)' }} /></span><span className="flex-1 h-[8px]" style={{ background: 'linear-gradient(90deg, var(--line), transparent)' }}><span className="block h-full origin-left" style={{ width: `${12 + 88 * ((l.rating - lo) / Math.max(1, hi - lo))}%`, background: color(l.team.id) }} /></span><span className="w-12 text-right tabular-nums text-[13px]" style={{ color: ch >= 0 ? 'var(--win)' : 'var(--loss)' }}>{ch > 0 ? `+${ch}` : ch < 0 ? `−${-ch}` : '0'}</span><b className="w-14 text-right font-logik-extended-bold tabular-nums text-[20px]" style={i ? undefined : MARK}>{Math.round(l.rating)}</b></button></li>); })}</ol>;
  return (
    <div className={s.phone ? 'flex flex-col-reverse gap-8' : 'flex-1 min-h-0 grid gap-x-14 pt-4'} style={s.phone ? undefined : { gridTemplateColumns: '56% minmax(0, 1fr)' }}>
      {list}
      <div className="min-w-0 flex flex-col justify-center gap-8" key={`${a.team.id}${b.team.id}`}>
        {!s.phone && <div className="grid grid-cols-2 gap-4"><Stand heroId={topHeroOfTeam(a.team)} w="100%" h={s.h * 0.42} /><Stand heroId={topHeroOfTeam(b.team)} w="100%" h={s.h * 0.42} className="[&_img]:-scale-x-100" /></div>}
        <Odds a={a} b={b} w={s.phone ? s.w : s.w * 0.44 - 56} />
      </div>
    </div>
  );
}

// -- Odciski ----------------------------------------------------------------------------------------------------------------

interface Trait { key: string; label: string; get: (t: TeamX) => number; fmt: (v: number) => string; low?: boolean }
const clock = (v: number) => (v > 0 && v < 9e8 ? `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}` : '–');
const k1 = (v: number) => `${(v / 1000).toFixed(1)}k`;
const TRAITS: Trait[] = [
  { key: 'kills', label: 'Zabójstwa', get: (t) => t.avg.kills, fmt: (v) => v.toFixed(1) }, { key: 'deaths', label: 'Śmierci', get: (t) => t.avg.deaths, fmt: (v) => v.toFixed(1), low: true },
  { key: 'dmg', label: 'Obrażenia', get: (t) => t.avg.heroDamage, fmt: k1 }, { key: 'fb', label: 'Pierwsza krew', get: (t) => t.avg.fbRate ?? 0, fmt: pct },
  { key: 'gpm', label: 'Złoto', get: (t) => t.avg.gpm, fmt: (v) => String(Math.round(v)) }, { key: 'tempo', label: 'Czas wygranej', get: (t) => t.avg.winDuration ?? 9e9, fmt: clock, low: true },
  { key: 'bld', label: 'Oblężenia', get: (t) => t.avg.towerDamage, fmt: k1 }, { key: 'rosh', label: 'Roshany', get: (t) => t.avg.roshans, fmt: (v) => v.toFixed(1) },
  { key: 'wards', label: 'Wardy', get: (t) => t.avg.wards, fmt: (v) => v.toFixed(0) }, { key: 'dew', label: 'Dewardy', get: (t) => t.avg.dewards, fmt: (v) => v.toFixed(1) },
  { key: 'stk', label: 'Stacki', get: (t) => t.avg.stacks, fmt: (v) => v.toFixed(1) }, { key: 'heal', label: 'Leczenie', get: (t) => t.avg.heroHealing, fmt: k1 },
];
const active = (m: Model) => m.teams.filter((t) => t.games.length);
const shareOf = (teams: TeamX[], t: TeamX, x: Trait) => { const r = pctRank(teams.map(x.get), x.get(t)); return x.low ? 1 - r : r; };
const placeOf = (teams: TeamX[], t: TeamX, x: Trait) => teams.filter((q) => (x.low ? x.get(q) < x.get(t) : x.get(q) > x.get(t))).length + 1;

/** 2: the wheel in the team's own colour, and in words what it does best and worst. */
export function OdciskiKolo() { return <Page>{(s, hub) => <Wheel s={s} hub={hub} />}</Page>; }
function Wheel({ s, hub }: { s: S; hub: Hub }) {
  const at = usePlaces();
  const color = useTeamColor();
  const [t, pick] = useTeamPick();
  const [hot, setHot] = useState(-1);
  if (!t) return null;
  const teams = active(hub.model);
  const d = s.phone ? Math.min(s.w, 380) : Math.min(s.h - (s.low ? 106 : 130), s.w * 0.46);
  const [R, r0, c] = [d / 2 - (s.phone ? 66 : 84), d * 0.12, d / 2];
  const step = (Math.PI * 2) / TRAITS.length;
  const pt = (a: number, r: number) => `${(c + Math.cos(a) * r).toFixed(1)} ${(c + Math.sin(a) * r).toFixed(1)}`;
  const arc = (i: number, r: number) => { const [a, b] = [i * step - Math.PI / 2 + 0.02, (i + 1) * step - Math.PI / 2 - 0.02]; return `M${pt(a, r0)}L${pt(a, r)}A${r} ${r} 0 0 1 ${pt(b, r)}L${pt(b, r0)}A${r0} ${r0} 0 0 0 ${pt(a, r0)}Z`; };
  const list = TRAITS.map((x) => ({ x, v: shareOf(teams, t, x), place: placeOf(teams, t, x) })).sort((a, b) => b.v - a.v);
  const facts = (rows: typeof list, title: string) => <div className="min-w-0"><H>{title}</H>{rows.map(({ x, place }) => <div key={x.key} className="sx-li flex items-baseline gap-3 py-2.5" onMouseEnter={() => setHot(TRAITS.indexOf(x))} onMouseLeave={() => setHot(-1)}><b className="font-logik-extended-bold text-[22px] w-12" style={MARK}>{place}.</b><span className="flex-1 text-[16px]">{x.label}</span><span className="tabular-nums">{x.fmt(x.get(t))}</span></div>)}</div>;
  return (
    <>
      <TeamPick on={t.id} pick={pick} phone={s.phone} H={s.low ? 78 : 96} className="mt-3" />
      <div key={t.id} className={s.phone ? 'mt-4 flex flex-col gap-6 items-center' : 'flex-1 min-h-0 grid items-center gap-x-12'} style={s.phone ? undefined : { gridTemplateColumns: `${d}px minmax(0, 1fr)` }}>
        <span className="relative ov-pop" style={{ width: d, height: d }}>
          <svg width={d} height={d} className="overflow-visible" onMouseLeave={() => setHot(-1)}>
            {[0.33, 0.66, 1].map((k) => <circle key={k} cx={c} cy={c} r={r0 + (R - r0) * k} fill="none" stroke="var(--line-strong)" />)}
            {TRAITS.map((x, i) => { const v = shareOf(teams, t, x); const a = (i + 0.5) * step - Math.PI / 2; const [lx, ly] = [c + Math.cos(a) * (R + 14), c + Math.sin(a) * (R + 14)]; return <g key={x.key} onMouseEnter={() => setHot(i)}><path d={arc(i, R)} fill="transparent" /><path d={arc(i, r0 + (R - r0) * Math.max(0.05, v))} fill={color(t.id)} opacity={hot < 0 || hot === i ? 0.45 + v * 0.55 : 0.2} style={{ transition: 'opacity 150ms' }} /><text x={lx} y={ly} textAnchor={Math.abs(Math.cos(a)) < 0.3 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end'} dominantBaseline="middle" fontSize={s.phone ? 11 : 14} fontWeight={hot === i ? 700 : 400} fill="var(--ink)">{s.phone && x.label.includes(' ') ? x.label.split(' ').map((w, k) => <tspan key={k} x={lx} dy={k ? 12 : 0}>{w}</tspan>) : x.label}</text></g>; })}
          </svg>
          <span className="absolute inset-0 grid place-items-center pointer-events-none">{hot < 0 ? <Crest x={t} size={r0 * 1.35} /> : <b className="font-logik-extended-bold text-[20px]">{TRAITS[hot].fmt(TRAITS[hot].get(t))}</b>}</span>
        </span>
        <div className="min-w-0 w-full">
          <To to={at.team(t)} className="flex items-center gap-5"><span className="flex-1 min-w-0"><Big text={t.name} max={s.phone ? 34 : 60} min={18} className="ov-name" /></span>{!s.phone && <Stand heroId={topHeroOfTeam(t)} w={s.h * 0.34} h={s.h * 0.3} />}</To>
          <div className="mt-6 flex gap-10"><Num v={wins(t.wins, t.losses)} label="gry" max={36} /><Num v={wins(t.radiant.wins, t.radiant.games - t.radiant.wins)} label="jako Radiant" max={36} /><Num v={wins(t.dire.wins, t.dire.games - t.dire.wins)} label="jako Dire" max={36} /></div>
          <div className="mt-7 grid grid-cols-2 gap-x-10">{facts(list.slice(0, s.low ? 3 : 4), 'Najmocniejsi')}{facts(list.slice(s.low ? -3 : -4).reverse(), 'Najsłabsi')}</div>
        </div>
      </div>
    </>
  );
}

/** 3: all teams against all traits: the darker, the better in the tournament. Sorted by any trait. */
export function OdciskiTabela() { return <Page>{(s, hub) => <Traits s={s} hub={hub} />}</Page>; }
function Traits({ s, hub }: { s: S; hub: Hub }) {
  const at = usePlaces();
  const color = useTeamColor();
  const light = useIsLight();
  const [by, setBy] = useState(TRAITS[0].key);
  const teams = active(hub.model);
  const x = TRAITS.find((q) => q.key === by)!;
  const sorted = [...teams].sort((a, b) => (x.low ? x.get(a) - x.get(b) : x.get(b) - x.get(a)));
  const row = s.phone ? 40 : Math.min(80, (s.h - 74) / teams.length);
  const cols = `${s.phone ? 150 : 230}px repeat(${TRAITS.length}, minmax(${s.phone ? 74 : 0}px, 1fr))`;
  return (
    <div className={s.phone ? 'overflow-x-auto' : 'flex-1 min-h-0 pt-3'}><div style={{ minWidth: s.phone ? 1050 : undefined }}>
      <div className="grid h-[46px] items-end" style={{ gridTemplateColumns: cols }}><span />{TRAITS.map((q) => <span key={q.key} className="sx-words justify-center"><button type="button" aria-pressed={q.key === by} onClick={() => mist(() => setBy(q.key))} className="!text-[13px] !whitespace-normal !leading-tight text-center">{q.label}</button></span>)}</div>
      {sorted.map((t) => <div key={t.id} className="grid items-stretch" style={{ gridTemplateColumns: cols, height: row, borderTop: '1px solid var(--line)' }}><To to={at.team(t)} className="flex items-center gap-3 pr-4"><Crest x={t} size={Math.min(34, row - 6)} /><span className="flex-1 min-w-0"><Big text={t.name} max={16} min={8} className="ov-name" style={{ color: 'var(--ink)' }} /></span></To>{TRAITS.map((q) => { const v = shareOf(teams, t, q); return <span key={q.key} title={`${placeOf(teams, t, q)}. miejsce`} className="flex items-center justify-center tabular-nums" style={{ margin: 1, background: `color-mix(in srgb, ${color(t.id)} ${Math.round(v * v * 78)}%, transparent)`, fontWeight: v > 0.85 ? 700 : 400, color: v > (light ? 0.9 : 0.72) ? '#fff' : 'var(--ink)', textShadow: v > (light ? 0.9 : 0.72) ? '0 1px 3px rgba(0,0,0,.7)' : undefined }}>{q.fmt(q.get(t))}</span>; })}</div>)}
    </div></div>
  );
}

// -- Kolekcja -------------------------------------------------------------------------------------------------------------------

const ALL_HEROES = Object.keys(heroIdToName).map(Number).filter((id) => getHeroData(id)).sort((a, b) => heroName(a).localeCompare(heroName(b)));
const ATTRS: [HeroAttr, string][] = [['str', 'Siła'], ['agi', 'Zręczność'], ['int', 'Inteligencja'], ['all', 'Uniwersalni']];

/** 2: the team's album: heroes it has played light up, the favourite stands beside. */
export function KolekcjaAlbum() { return <Page>{(s, hub) => <Album s={s} hub={hub} />}</Page>; }
function Album({ s, hub }: { s: S; hub: Hub }) {
  const [t, pick] = useTeamPick();
  if (!t) return null;
  const own = new Map(t.heroPicks.map((h) => [h.heroId, h]));
  const rank = [...active(hub.model)].sort((a, b) => b.heroPicks.length - a.heroPicks.length);
  const W = s.phone ? s.w : s.w * 0.73;
  const room = s.phone ? 9999 : s.h - (s.low ? 116 : 132);
  let w = s.phone ? Math.floor((s.w - 24) / 6) : 96;
  const lines = (z: number) => ATTRS.reduce((n, [a]) => n + Math.ceil(ALL_HEROES.filter((h) => heroAttr(h) === a).length / Math.floor((W - 6) / (z + 4))), 0);
  if (!s.phone) while (w > 40 && lines(w) * (w * 0.5625 + 4) + 4 * 26 > room) w -= 1;
  const fav = t.heroPicks[0];
  return (
    <>
      <TeamPick teams={rank} on={t.id} pick={pick} phone={s.phone} H={s.low ? 72 : 88} value={(x) => String(x.heroPicks.length)} className="mt-3" />
      <div key={t.id} className={s.phone ? 'mt-5' : 'flex-1 min-h-0 flex mt-3 gap-10'}>
        <div style={{ width: W }} className="shrink-0">{ATTRS.map(([a, label]) => { const hs = ALL_HEROES.filter((h) => heroAttr(h) === a); return <div key={a} className="mb-1"><span className="flex items-baseline gap-2 h-[22px]"><b style={{ color: `color-mix(in srgb, ${ATTR_COLOR[a]} 70%, var(--ink))` }}>{label}</b><Muted className="tabular-nums">{hs.filter((h) => own.has(h)).length} z {hs.length}</Muted></span><span className="flex flex-wrap gap-[4px]">{hs.map((h) => { const u = own.get(h); return <span key={h} title={u ? `${heroName(h)}: ${wins(u.wins, u.games - u.wins)}` : heroName(h)} className="relative" style={{ width: w, height: w * 0.5625, opacity: u ? 1 : 0.2, filter: u ? undefined : 'grayscale(1)' }}><HeroWide heroId={h} width={w} />{u && u.games > 1 && <b className="absolute right-0 bottom-0 px-1 text-[12px] leading-[16px] text-white" style={{ background: 'rgba(0,0,0,.72)' }}>{u.games}</b>}</span>; })}</span></div>; })}</div>
        <div className={s.phone ? 'mt-6' : 'flex-1 min-w-0 flex flex-col justify-end pb-6'}>{fav && <Stand heroId={fav.heroId} w="100%" h={s.phone ? 240 : s.h * 0.44} big />}<span className="block mt-5"><Big text={t.name} max={32} min={14} /></span><span className="flex items-baseline gap-2 mt-1"><b className="font-logik-extended-bold leading-none" style={{ ...MARK, fontSize: 72 }}>{t.heroPicks.length}</b><Muted className="text-[17px]">z {ALL_HEROES.length} bohaterów</Muted></span>{fav && <span className="mt-3">Najczęściej <b>{heroName(fav.heroId)}</b>, {wins(fav.wins, fav.games - fav.wins)}</span>}</div>
      </div>
    </>
  );
}

/** 3: a race of collections: each team's heroes in the order it first played them. */
export function KolekcjaWyscig() { return <Page>{(s, hub) => <Race s={s} hub={hub} />}</Page>; }
function Race({ s, hub }: { s: S; hub: Hub }) {
  const at = usePlaces();
  const color = useTeamColor();
  const [hot, setHot] = useState(0);
  const rows = useMemo(() => active(hub.model).map((t) => { const seen = new Set<number>(); for (const g of [...t.games].sort((a, b) => a.start - b.start)) for (const p of g.perfs) if (p.tid === t.id && p.heroId) seen.add(p.heroId); return { t, heroes: [...seen] }; }).sort((a, b) => b.heroes.length - a.heroes.length), [hub]);
  const unique = useMemo(() => { const n = new Map<number, number>(); for (const r of rows) for (const h of r.heroes) n.set(h, (n.get(h) ?? 0) + 1); return n; }, [rows]);
  const row = s.phone ? 56 : Math.min(62, (s.h - 60) / rows.length);
  const max = rows[0]?.heroes.length ?? 1;
  const room = s.w - (s.phone ? 60 : 300);
  const d = s.phone ? 26 : Math.min(row - 10, (room - 20) / max - 3, 40);
  return (
    <div className={s.phone ? '' : 'flex-1 min-h-0 pt-3'} onMouseLeave={() => setHot(0)}>
      <p className="h-[34px]" style={MUTED}>{hot ? <><b style={{ color: 'var(--ink)' }}>{heroName(hot)}</b>, {unique.get(hot) === 1 ? 'tylko jedna drużyna' : `${unique.get(hot)} drużyn`}</> : 'Bohaterowie w kolejności, w jakiej drużyny po nich sięgały. Podkreśleni byli tylko w jednej drużynie.'}</p>
      {rows.map(({ t, heroes }, i) => <div key={t.id} className="flex items-center gap-4" style={{ minHeight: row, borderTop: '1px solid var(--line)' }}><To to={at.team(t)} className="flex items-center gap-3 shrink-0" style={{ width: s.phone ? 44 : 200 }}><Crest x={t} size={Math.min(38, row - 8)} />{!s.phone && <span className="flex-1 min-w-0"><Big text={t.name} max={16} min={8} className="ov-name" style={{ color: 'var(--ink)' }} /></span>}</To>{!s.phone && <b className="w-10 text-right font-logik-extended-bold text-[22px]" style={i ? undefined : MARK}>{heroes.length}</b>}<span className={s.phone ? 'flex flex-wrap gap-1 py-2' : 'flex gap-[3px]'}>{heroes.map((h) => <span key={h} onMouseEnter={() => setHot(h)} style={{ opacity: hot && hot !== h ? 0.25 : 1, borderBottom: `3px solid ${unique.get(h) === 1 ? color(t.id) : 'transparent'}`, transition: 'opacity 120ms' }}><HeroIcon heroId={h} size={d} /></span>)}</span></div>)}
    </div>
  );
}
export { Rows, Words };
