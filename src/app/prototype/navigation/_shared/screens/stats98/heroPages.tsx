'use client';

// Bohaterowie, Pokój draftu, Meta tygodnia and Konstelacja: two new versions of each (WP-98).

import React, { useMemo, useState } from 'react';
import { ATTR_COLOR, heroAttr } from '@/features/stats/domain/heroes';
import type { HeroX, Model } from '@/features/stats/domain/model';
import { HeroWide } from '../../pieces/basics';
import { contestsIn } from '../overview/data';
import { apart, Big, Crest, Face, H, HeroIcon, heroName, line, MARK, Muted, MUTED, Num, Page, pct, Rows, type Hub, type S, Stand, To, usePager, usePlaces, Versus, wins, Words } from './parts';
import { mist } from '../../mist';

type Sort = 'contest' | 'picks' | 'bans' | 'wr';
const SORTS = [['contest', 'W drafcie'], ['picks', 'Picki'], ['bans', 'Bany'], ['wr', 'Wygrane']] as const;
const ATTRS = [['', 'Wszyscy'], ['str', 'Siła'], ['agi', 'Zręczność'], ['int', 'Inteligencja'], ['all', 'Uniwersalni']] as const;
const sorted = (m: Model, by: Sort, attr: string) => m.heroes.filter((h) => h.contest > 0 && (!attr || heroAttr(h.heroId) === attr) && (by !== 'wr' || h.picks >= (m.games.length > 30 ? 4 : 2))).sort((a, b) => b[by] - a[by] || b.contest - a.contest);
const shown = (h: HeroX, by: Sort) => (by === 'wr' ? pct(h.wr) : `${h[by]}`);

// -- Bohaterowie -----------------------------------------------------------------------------------------------------

/** 2: the wall of portraits without boxes; the pointed hero stands whole beside it. */
export function BohaterowieSciana() { return <Page>{(s, hub) => <Wall s={s} hub={hub} />}</Page>; }
function Wall({ s, hub }: { s: S; hub: Hub }) {
  const at = usePlaces();
  const [by, setBy] = useState<Sort>('contest');
  const [attr, setAttr] = useState('');
  const [id, setId] = useState(0);
  const list = sorted(hub.model, by, attr);
  const h = hub.model.heroById.get(id) ?? list[0];
  const W = s.phone ? s.w : s.w * 0.66;
  const room = s.h - 74;
  let w = s.phone ? (s.w - 16) / 5 : 128;
  if (!s.phone) while (w > 40 && Math.ceil(list.length / Math.floor((W + 5) / (w + 5))) * (w * 0.5625 + 5) > room) w -= 1;
  if (!h) return null;
  return (
    <>
      <div className="pt-3 flex flex-wrap justify-between gap-x-8"><Words items={ATTRS} on={attr} pick={setAttr} /><Words items={SORTS} on={by} pick={setBy} /></div>
      <div className={s.phone ? 'flex flex-col-reverse gap-8 mt-3' : 'flex-1 min-h-0 flex mt-3 gap-12'}>
        <div className="flex flex-wrap content-start shrink-0" style={{ width: W, gap: s.phone ? 4 : 5 }}>{list.map((x, i) => <button key={x.heroId} type="button" title={heroName(x.heroId)} onMouseEnter={() => setId(x.heroId)} onFocus={() => setId(x.heroId)} onClick={() => setId(x.heroId)} className="relative overflow-hidden outline-none" style={{ width: w, height: w * 0.5625, boxShadow: x === h ? '0 0 0 3px var(--accent)' : undefined, zIndex: x === h ? 2 : 1 }}><HeroWide heroId={x.heroId} width={w} style={{ filter: x === h ? undefined : `saturate(${1 - (i / list.length) * 0.75}) brightness(${1 - (i / list.length) * 0.35})` }} />{w > 62 && <b className="absolute right-0 bottom-0 px-1.5 text-white text-[13px] leading-[18px] tabular-nums" style={{ background: 'rgba(0,0,0,.72)' }}>{shown(x, by)}</b>}</button>)}</div>
        <div key={h.heroId} className="sx-fresh flex-1 min-w-0 flex flex-col">
          <Stand heroId={h.heroId} w="100%" h={s.phone ? 260 : s.h * 0.42} big />
          <span className="block mt-5"><Big text={heroName(h.heroId)} max={42} min={18} /></span>
          <div className="mt-3 flex gap-7"><Num v={h.picks} label="picków" max={34} /><Num v={h.bans} label="banów" max={34} /><Num v={h.picks ? pct(h.wr) : '–'} label="wygranych" max={34} style={MARK} /></div>
          <Rows className="mt-4" h={40} rows={[...h.players].sort((a, b) => b.games - a.games).slice(0, s.phone ? 4 : Math.max(2, Math.floor((s.h * 0.58 - 230) / 40))).map((x) => ({ id: x.player.id, player: x.player, name: x.player.name, value: wins(x.wins, x.games - x.wins), to: at.player(x.player) }))} />
        </div>
      </div>
    </>
  );
}

/** 3: three heroes lead the page; under and beside them the table of everyone, readable at a glance. */
export function BohaterowieRanking() { return <Page>{(s, hub) => <Ranking s={s} hub={hub} />}</Page>; }
function Ranking({ s, hub }: { s: S; hub: Hub }) {
  const [by, setBy] = useState<Sort>('contest');
  const [attr, setAttr] = useState('');
  const list = sorted(hub.model, by, attr);
  const row = 40;
  const per = s.phone ? 12 : Math.max(8, Math.floor((s.h - 116) / row));
  const pg = usePager(list, per, by + attr);
  const games = Math.max(1, hub.model.games.length);
  const max = Math.max(...list.map((h) => h.contest), 1);
  const stage = s.phone ? 240 : s.h - 286;
  return (
    <div className={s.phone ? 'flex flex-col gap-6' : 'flex-1 min-h-0 grid gap-x-14 pt-3 pb-6'} style={s.phone ? undefined : { gridTemplateColumns: '46% minmax(0, 1fr)' }}>
      <div className="flex flex-col"><Words items={ATTRS} on={attr} pick={setAttr} />
        <div key={by + attr} className="flex-1 flex items-end gap-2">{[1, 0, 2].map((n) => { const h = list[n]; if (!h) return <span key={n} className="flex-1" />; return <span key={h.heroId} className="block min-w-0 text-center" style={{ flex: n ? '1 1 0' : '1.45 1 0' }}><Stand heroId={h.heroId} w="100%" h={stage * (n ? 0.62 : 1)} big={!n} wide={1.25} i={n * 2} /><span className="block mt-4"><Big text={shown(h, by)} max={n ? 38 : 70} style={n ? undefined : MARK} className="!leading-none" /><span className="block mt-1.5"><Big text={heroName(h.heroId)} max={n ? 18 : 26} min={10} /></span></span></span>; })}</div></div>
      <div className="min-w-0"><div className="flex justify-between"><Words items={SORTS} on={by} pick={setBy} />{!s.phone && pg.pager}</div>
        <ol className="mt-2">{pg.rows.map((h, i) => <li key={h.heroId} className="sx-li" style={{ height: row }}><span className="sx-row"><Muted className="w-6 text-right">{pg.from + i + 1}</Muted><HeroIcon heroId={h.heroId} size={30} /><span style={{ width: s.phone ? 104 : 160 }}><Big text={heroName(h.heroId)} max={16} min={9} style={{ color: 'var(--ink)' }} /></span><span className="flex-1 flex h-[8px]" title={`${h.picks} picków, ${h.bans} banów`}><span style={{ width: `${(h.picks / max) * 100}%`, background: 'var(--mark)' }} /><span style={{ width: `${(h.bans / max) * 100}%`, background: 'var(--line-strong)' }} /></span>{!s.phone && <span className="w-12 text-right tabular-nums">{Math.round((h.contest / games) * 100)}%</span>}<b className="w-14 text-right font-logik-extended-bold tabular-nums" style={{ color: h.picks ? (h.wr >= 0.5 ? 'var(--win)' : 'var(--loss)') : 'var(--ink-muted)' }}>{h.picks ? pct(h.wr) : '–'}</b></span></li>)}</ol>
        <p className="mt-2 text-[13px] flex gap-5" style={MUTED}><span><span className="inline-block w-3 h-2 mr-1.5" style={{ background: 'var(--mark)' }} />picki</span><span><span className="inline-block w-3 h-2 mr-1.5" style={{ background: 'var(--line-strong)' }} />bany</span><span className="ml-auto">wygrane</span></p>{s.phone && pg.pager}</div>
    </div>
  );
}

// -- Pokój draftu -----------------------------------------------------------------------------------------------------------

export interface Count { heroId: number; n: number; wins: number }
export interface Step { i: number; pick: boolean; first: boolean; no: number; heroes: Count[]; total: number }
export function draftOf(model: Model) {
  const games = model.games.filter((g) => g.pb.length >= 10);
  const steps: { picks: number; first: number; total: number; m: Map<number, Count> }[] = [];
  const seen = new Map<number, { sum: number; n: number; pick: number }>();
  let wonFirst = 0;
  for (const g of games) {
    const pb = [...g.pb].sort((a, b) => a[3] - b[3]);
    const firstTeam = pb[0][2];
    const firstPick = pb.find((x) => x[1]);
    if (firstPick && (firstPick[2] === 0) === g.radiantWin) wonFirst++;
    pb.forEach(([h, pick, team], i) => { const s = steps[i] ??= { picks: 0, first: 0, total: 0, m: new Map() }; s.total++; if (pick) s.picks++; if (team === firstTeam) s.first++; const c = s.m.get(h) ?? { heroId: h, n: 0, wins: 0 }; c.n++; if ((team === 0) === g.radiantWin) c.wins++; s.m.set(h, c); const f = seen.get(h) ?? { sum: 0, n: 0, pick: 0 }; f.sum += i; f.n++; if (pick) f.pick++; seen.set(h, f); });
  }
  let [np, nb] = [0, 0];
  const list: Step[] = steps.filter((s) => s.total >= games.length / 2).map((s, i) => { const pick = s.picks > s.total / 2; return { i, pick, first: s.first > s.total / 2, no: pick ? ++np : ++nb, total: s.total, heroes: [...s.m.values()].filter((c) => c.heroId).sort((a, b) => b.n - a.n) }; });
  return { games: games.length, steps: list, firstWr: games.length ? wonFirst / games.length : 0, order: [...seen].filter(([h, f]) => h && f.n >= Math.max(2, games.length * 0.08)).map(([heroId, f]) => ({ heroId, at: f.sum / f.n, n: f.n, pick: f.pick / f.n })).sort((a, b) => a.at - b.at) };
}

/** 2: the draft told step by step: choose a step, see who is taken there. */
export function DraftKroki() { return <Page>{(s, hub) => <Steps s={s} hub={hub} />}</Page>; }
function Steps({ s, hub }: { s: S; hub: Hub }) {
  const d = useMemo(() => draftOf(hub.model), [hub]);
  const [i, setI] = useState(() => Math.max(0, d.steps.findIndex((x) => x.pick)));
  const st = d.steps[i];
  if (!st) return <p className="pt-10" style={MUTED}>Brak zapisanych draftów.</p>;
  const cell = s.phone ? 46 : (s.w - 4 * (d.steps.length - 1)) / d.steps.length;
  const [a, ...rest] = st.heroes;
  const strip = (first: boolean) => <div className="flex" style={{ gap: 4 }}>{d.steps.map((x) => <button key={x.i} type="button" disabled={x.first !== first} aria-pressed={x === st} onClick={() => setI(x.i)} onMouseEnter={() => !s.phone && x.first === first && setI(x.i)} title={`${x.pick ? 'Pick' : 'Ban'} ${x.no}`} className="relative shrink-0 overflow-hidden outline-none" style={{ width: cell, height: s.phone ? 62 : s.low ? 64 : 84, visibility: x.first === first ? 'visible' : 'hidden', borderBottom: `4px solid ${x === st ? 'var(--mark)' : x.pick ? 'var(--accent)' : 'var(--line-strong)'}` }}><HeroWide heroId={x.heroes[0]?.heroId ?? 0} width="100%" style={{ height: '100%', aspectRatio: 'auto', filter: x.pick ? undefined : 'grayscale(1) brightness(.6)', opacity: x === st ? 1 : 0.8 }} /></button>)}</div>;
  const teamWord = st.first ? 'drużyny zaczynającej' : 'drużyny odpowiadającej';
  return (
    <>
      <div className={s.phone ? 'overflow-x-auto' : 'pt-4'}><div style={{ width: s.phone ? d.steps.length * 50 : undefined }}><div className="mb-1.5"><Muted>Zaczynają</Muted>{strip(true)}</div>{strip(false)}<Muted>Odpowiadają</Muted></div></div>
      <div key={st.i} className={s.phone ? 'sx-fresh mt-6' : 'sx-fresh flex-1 min-h-0 grid gap-x-12 items-end pb-3'} style={s.phone ? undefined : { gridTemplateColumns: '34% 24% minmax(0, 1fr)' }}>
        <Stand heroId={a?.heroId ?? 0} w="100%" h={s.phone ? 260 : s.h - (s.low ? 250 : 296)} big />
        <div className="self-center"><Big text={`${st.pick ? 'Pick' : 'Ban'} ${st.no}`} max={s.phone ? 40 : 60} /><Muted className="text-[16px]">{teamWord}</Muted>{a && <div className="mt-6"><Big text={heroName(a.heroId)} max={30} min={14} /><b className="font-logik-extended-bold leading-none block mt-1" style={{ ...MARK, fontSize: 64 }}>{pct(a.n / st.total)}</b><Muted>draftów</Muted></div>}</div>
        <div className="min-w-0 self-center"><Rows h={s.low ? 36 : 42} rows={rest.slice(0, s.phone ? 6 : Math.max(4, Math.floor((s.h - 390) / 42))).map((c) => ({ id: String(c.heroId), hero: c.heroId, name: heroName(c.heroId), value: `${c.n}×`, bar: c.n / (a?.n || 1) }))} /><p className="mt-4">Drużyna z pierwszym pickiem wygrywa <b style={MARK}>{pct(d.firstWr)}</b> gier</p></div>
      </div>
    </>
  );
}

/** 3: when heroes go: each stands on the draft's line at the moment it is usually taken. */
export function DraftKolejnosc() { return <Page>{(s, hub) => <Order s={s} hub={hub} />}</Page>; }
function Order({ s, hub }: { s: S; hub: Hub }) {
  const d = useMemo(() => draftOf(hub.model), [hub]);
  const [hot, setHot] = useState(0);
  const W = s.phone ? 900 : s.w;
  const N = Math.max(1, d.steps.length);
  const x = (i: number) => 20 + ((i + 0.5) / N) * (W - 40);
  const top = d.order.slice(0, s.phone ? 40 : 60);
  const size = s.phone ? 38 : s.low ? 40 : 54;
  const half = s.phone ? 170 : (s.h - 218) / 2;
  const placed = useMemo(() => { const out: { heroId: number; n: number; pick: number; at: number; x: number; y: number }[] = []; for (const h of [...d.order].sort((a, b) => b.n - a.n).slice(0, 60)) { const up = h.pick >= 0.5; const px = x(h.at); let k = 0; while (k * size + size < half && out.some((o) => (o.y < 0) === up && Math.abs(o.x - px) < size && Math.abs(Math.abs(o.y) - (k * size + size / 2 + 14)) < size - 1)) k++; if (k * size + size < half) out.push({ ...h, x: px, y: (up ? -1 : 1) * (k * size + size / 2 + 14) }); } return out; }, [d, W, half]); // eslint-disable-line react-hooks/exhaustive-deps
  const h = hub.model.heroById.get(hot) ?? hub.model.heroById.get([...top].sort((p, q) => q.n - p.n)[0]?.heroId ?? 0);
  const o = d.order.find((q) => q.heroId === h?.heroId);
  if (!h || !o) return <p className="pt-10" style={MUTED}>Brak zapisanych draftów.</p>;
  const stepNow = d.steps[Math.round(o.at)];
  return (
    <>
      <div key={h.heroId} className="sx-fresh flex items-end gap-6 pt-2" style={{ height: 168 }}><Stand heroId={h.heroId} w={170} h={156} /><span className="flex-1 min-w-0 pb-2"><Big text={heroName(h.heroId)} max={s.phone ? 26 : 44} min={15} /><Muted className="text-[16px]">zwykle około: {stepNow ? `${stepNow.pick ? 'pick' : 'ban'} ${stepNow.no}` : '–'}</Muted></span>{!s.phone && <span className="flex gap-10 pb-3"><Num v={h.bans} label="banów" max={36} /><Num v={h.picks} label="picków" max={36} /><Num v={h.picks ? pct(h.wr) : '–'} label="wygranych" max={36} style={MARK} /></span>}</div>
      <div className={s.phone ? 'overflow-x-auto' : ''}><div className="relative" style={{ width: W, height: half * 2 + 30 }}>
        <Muted className="absolute left-0 top-0">Częściej wybierani</Muted><Muted className="absolute left-0 bottom-0">Częściej banowani</Muted>
        <span className="absolute inset-x-0" style={{ top: half + 14, borderTop: '2px solid var(--accent)' }} />
        {d.steps.map((q) => <span key={q.i} className="absolute text-[12px] tabular-nums font-bold" style={{ left: x(q.i), top: half + 5, transform: 'translateX(-50%)', padding: '0 4px', background: q.pick ? 'var(--accent)' : 'var(--surface)', color: q.pick ? '#fff' : 'var(--ink-muted)' }}>{q.pick ? 'P' : 'B'}{q.no}</span>)}
        {placed.map((q) => <button key={q.heroId} type="button" title={heroName(q.heroId)} onMouseEnter={() => setHot(q.heroId)} onClick={() => setHot(q.heroId)} className="absolute" style={{ left: q.x, top: half + 14 + q.y, transform: `translate(-50%, -50%) scale(${q.heroId === h.heroId ? 1.35 : 1})`, zIndex: q.heroId === h.heroId ? 3 : 1, transition: 'transform 140ms' }}><HeroIcon heroId={q.heroId} size={size - 6} /></button>)}
      </div></div>
    </>
  );
}

// -- Meta ----------------------------------------------------------------------------------------------------------------------------

interface Wave { heroId: number; share: number[]; last: number; change: number }
function wavesOf(hub: Hub): Wave[] {
  const cuts = hub.slices.map((sl) => ({ n: Math.max(1, new Set(sl.perfs.map((p) => p.game)).size), by: new Map(contestsIn(sl).map((c) => [c.heroId, c.n])) }));
  return hub.model.heroes.map((h) => { const share = cuts.map((c) => Math.min(1, (c.by.get(h.heroId) ?? 0) / c.n)); const last = share[share.length - 1] ?? 0; const before = share.slice(-3, -1); return { heroId: h.heroId, share, last, change: before.length ? last - before.reduce((a, b) => a + b, 0) / before.length : 0 }; });
}

/** 2: the round's hero on the open page between those that rise and those that fall. */
export function MetaScena() { return <Page>{(s, hub) => <MetaStage s={s} hub={hub} />}</Page>; }
function MetaStage({ s, hub }: { s: S; hub: Hub }) {
  const [key, setKey] = useState(hub.last?.key ?? '');
  const i = Math.max(0, hub.slices.findIndex((x) => x.key === key));
  const slice = hub.slices[i];
  const waves = useMemo(() => wavesOf(hub).map((w) => { const before = w.share.slice(Math.max(0, i - 2), i); return { ...w, now: w.share[i], change: before.length ? w.share[i] - before.reduce((a, b) => a + b, 0) / before.length : 0, prev: before.length > 0 }; }), [hub, i]);
  const c = slice ? contestsIn(slice)[0] : undefined;
  if (!slice || !c) return null;
  const n = s.phone ? 5 : Math.max(5, Math.min(9, Math.floor((s.h - 130) / 50)));
  const up = [...waves].sort((a, b) => b.change - a.change).filter((w) => w.change > 0).slice(0, n);
  const down = [...waves].sort((a, b) => a.change - b.change).filter((w) => w.change < 0).slice(0, n);
  const col = (list: typeof up, title: string, good: boolean) => <div className="min-w-0 self-start"><H className="mb-1 text-[18px]">{title}</H>{list.length ? <Rows h={50} rows={list.map((w) => ({ id: String(w.heroId), hero: w.heroId, name: heroName(w.heroId), sub: `${pct(w.now)} draftów`, value: <span style={{ color: good ? 'var(--win)' : 'var(--loss)' }}>{good ? '+' : '−'}{Math.round(Math.abs(w.change) * 100)}</span> }))} /> : <Rows h={50} rows={contestsIn(slice).slice(good ? 1 : 1 + n, good ? 1 + n : 1 + 2 * n).map((x) => ({ id: String(x.heroId), hero: x.heroId, name: heroName(x.heroId), value: `${x.n}×` }))} />}</div>;
  const prev = waves[0]?.prev;
  return (
    <>
      <Words items={hub.slices.map((x) => [x.key, x.label] as const)} on={slice.key} pick={setKey} className="pt-3 sx-scroll" />
      <div key={slice.key} className={s.phone ? 'flex flex-col gap-8 mt-4' : 'flex-1 min-h-0 grid gap-x-10 pt-4 pb-2'} style={s.phone ? undefined : { gridTemplateColumns: '1fr minmax(0, 1.5fr) 1fr' }}>
        {!s.phone && col(up, prev ? 'Rosną' : 'Najczęściej w drafcie', true)}
        <div className="min-w-0 text-center flex flex-col"><Stand heroId={c.heroId} w="100%" h={s.phone ? 300 : s.h - 262} big wide={1} /><span className="block mt-5"><Big text={heroName(c.heroId)} max={52} min={20} /></span><span className="flex justify-center gap-10 mt-3"><Num v={`${c.n}×`} label="w drafcie" max={38} style={MARK} /><Num v={c.bans} label="banów" max={38} /><Num v={wins(c.wins, c.picks - c.wins)} label="gry" max={38} /></span></div>
        {s.phone && col(up, prev ? 'Rosną' : 'Najczęściej w drafcie', true)}{col(down, prev ? 'Spadają' : 'Następni', false)}
      </div>
    </>
  );
}

/** 3: the season's waves: the ten most wanted heroes through every round. */
export function MetaFale() { return <Page>{(s, hub) => <Waves s={s} hub={hub} />}</Page>; }
function Waves({ s, hub }: { s: S; hub: Hub }) {
  const all = useMemo(() => wavesOf(hub), [hub]);
  const [hot, setHot] = useState(0);
  const N = hub.slices.length;
  const top = useMemo(() => [...all].sort((a, b) => b.share.reduce((x, y) => x + y, 0) - a.share.reduce((x, y) => x + y, 0)).slice(0, 10).sort((a, b) => b.last - a.last), [all]);
  const W = s.phone ? s.w : s.w * 0.75;
  const Hh = s.phone ? 420 : s.h - 24;
  const right = s.phone ? 44 : 190;
  const x = (i: number) => 44 + (N < 2 ? 0 : (i / (N - 1)) * (W - 74 - right));
  const y = (v: number) => Hh - 40 - v * (Hh - 70);
  const ys = apart(top.map((w) => y(w.last)), s.phone ? 34 : 42, 20, Hh - 44);
  const w = top.find((q) => q.heroId === hot) ?? top[0];
  if (!w) return null;
  const hue = (id: number) => `color-mix(in srgb, ${ATTR_COLOR[heroAttr(id)]} 82%, var(--ink))`;
  const h = hub.model.heroById.get(w.heroId)!;
  return (
    <div className={s.phone ? '' : 'flex-1 min-h-0 flex pt-4 gap-10'}>
      <div className="relative shrink-0" style={{ width: W, height: Hh }}>
        <svg aria-hidden width={W} height={Hh} className="absolute inset-0 overflow-visible">{[0, 0.25, 0.5, 0.75, 1].map((v) => <g key={v}><line x1={44} x2={W - right} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={36} y={y(v) + 4} fontSize={12} textAnchor="end" fill="var(--ink-muted)">{v * 100}%</text></g>)}{hub.slices.map((sl, i) => (N < 9 || i % 2 === (N - 1) % 2) && <text key={sl.key} x={x(i)} y={Hh - 12} fontSize={13} textAnchor="middle" fill="var(--ink-muted)">{sl.short}</text>)}
          <path d={`${line(w.share.map((v, i) => [x(i), y(v)] as const))}L${x(N - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={hue(w.heroId)} opacity={0.16} />
          {top.map((q, i) => <g key={q.heroId} opacity={q === w ? 1 : 0.34} style={{ transition: 'opacity 160ms' }}><path d={line(q.share.map((v, k) => [x(k), y(v)] as const))} fill="none" stroke={hue(q.heroId)} strokeWidth={q === w ? 6 : 3} strokeLinecap="round" />{N === 1 && <circle cx={x(0)} cy={y(q.last)} r={5} fill={hue(q.heroId)} />}<path d={`M${x(N - 1)} ${y(q.last)}L${W - right + 6} ${ys[i]}`} stroke={hue(q.heroId)} strokeWidth={2} /></g>)}</svg>
        {top.map((q, i) => <button key={q.heroId} type="button" onMouseEnter={() => setHot(q.heroId)} onClick={() => setHot(q.heroId)} className="absolute flex items-center gap-2 text-left" style={{ left: W - right + 10, width: right - 10, top: ys[i] - 17, height: 34, opacity: q === w ? 1 : 0.7 }}><HeroIcon heroId={q.heroId} size={32} />{!s.phone && <span className="flex-1 min-w-0"><Big text={heroName(q.heroId)} max={15} min={8} style={{ color: 'var(--ink)' }} /></span>}</button>)}
      </div>
      <div key={w.heroId} className={s.phone ? 'sx-fresh mt-6' : 'sx-fresh flex-1 min-w-0 flex flex-col justify-end pb-8'}><Stand heroId={w.heroId} w="100%" h={s.phone ? 230 : s.h * 0.5} big /><span className="block mt-5"><Big text={heroName(w.heroId)} max={36} min={15} /></span><span className="flex gap-8 mt-3"><Num v={pct(w.last)} label={hub.unit === 'week' ? 'w tym tygodniu' : 'w tej rundzie'} style={MARK} max={34} /><Num v={pct(h.contestRate > 1 ? 1 : h.contestRate)} label="w sezonie" max={34} /></span></div>
    </div>
  );
}

// -- Konstelacja ---------------------------------------------------------------------------------------------------------------------------

interface Pair { n: number; w: number }
function pairsOf(model: Model) {
  const withs = new Map<string, Pair>(); const against = new Map<string, Pair>();
  const add = (m: Map<string, Pair>, k: string, win: boolean) => { const p = m.get(k) ?? { n: 0, w: 0 }; p.n++; if (win) p.w++; m.set(k, p); };
  for (const g of model.games) for (const a of g.perfs) for (const b of g.perfs) if (a !== b && a.heroId && b.heroId) add(a.radiant === b.radiant ? withs : against, `${a.heroId}|${b.heroId}`, a.win);
  return { withs, against };
}
const strength = (p: Pair) => (p.w + 1) / (p.n + 2);

/** 2: one hero in the middle, the best company on the left, the hardest rivals on the right. */
export function KonstelacjaBohater() { return <Page>{(s, hub) => <Company s={s} hub={hub} />}</Page>; }
function Company({ s, hub }: { s: S; hub: Hub }) {
  const pairs = useMemo(() => pairsOf(hub.model), [hub]);
  const most = [...hub.model.heroes].sort((a, b) => b.picks - a.picks).slice(0, s.phone ? 14 : 30);
  const [id, setId] = useState(most[0]?.heroId ?? 0);
  const h = hub.model.heroById.get(id);
  if (!h) return null;
  const of = (m: Map<string, Pair>, best: boolean) => [...m].filter(([k]) => k.startsWith(`${id}|`)).map(([k, p]) => ({ id: Number(k.split('|')[1]), p })).sort((a, b) => (best ? strength(b.p) - strength(a.p) : strength(a.p) - strength(b.p)) || b.p.n - a.p.n);
  const n = s.phone ? 5 : Math.max(4, Math.min(8, Math.floor((s.h - 190) / 62)));
  const col = (list: ReturnType<typeof of>, title: string, right?: boolean) => <div className="min-w-0 self-center"><H className={right || s.phone ? 'text-[19px] mb-1' : 'text-[19px] mb-1 text-right'}>{title}</H>{list.slice(0, n).map((x) => <button key={x.id} type="button" onClick={() => setId(x.id)} className="sx-li w-full flex items-center gap-4" style={{ height: 60, flexDirection: right || s.phone ? 'row' : 'row-reverse', textAlign: right || s.phone ? 'left' : 'right' }}><HeroWide heroId={x.id} width={78} /><span className="flex-1 min-w-0"><Big text={heroName(x.id)} max={18} min={9} style={{ color: 'var(--ink)' }} /><Muted className="text-[13px]">{x.p.n === 1 ? '1 gra' : `gry: ${x.p.n}`}</Muted></span><b className="font-logik-extended-bold tabular-nums text-[24px]" style={{ color: strength(x.p) >= 0.5 ? 'var(--win)' : 'var(--loss)' }}>{wins(x.p.w, x.p.n - x.p.w)}</b></button>)}</div>;
  return (
    <>
      <div className="pt-3 sx-crests !gap-x-2 !flex-nowrap overflow-x-auto [scrollbar-width:none]">{most.map((x) => <button key={x.heroId} type="button" title={heroName(x.heroId)} aria-pressed={x.heroId === id} onClick={() => mist(() => setId(x.heroId))} className="shrink-0"><HeroIcon heroId={x.heroId} size={34} /></button>)}</div>
      <div key={id} className={s.phone ? 'mt-4 flex flex-col gap-8' : 'flex-1 min-h-0 grid gap-x-10'} style={s.phone ? undefined : { gridTemplateColumns: '1fr minmax(0, 1.25fr) 1fr' }}>
        {!s.phone && col(of(pairs.withs, true), 'Najlepiej u boku')}
        <div className="min-w-0 text-center flex flex-col justify-end pb-4"><Stand heroId={id} w="100%" h={s.phone ? 280 : s.h - 226} big wide={1.15} /><span className="block mt-5"><Big text={heroName(id)} max={46} min={18} /></span><span className="flex justify-center gap-10 mt-2"><Num v={h.picks} label="picków" max={32} /><Num v={pct(h.wr)} label="wygranych" max={32} style={MARK} /></span></div>
        {s.phone && col(of(pairs.withs, true), 'Najlepiej u boku', true)}{col(of(pairs.against, false), 'Najtrudniejsi rywale', true)}
      </div>
    </>
  );
}

/** 3: a table of pairs: the most picked heroes against each other, green wins, red loses. */
export function KonstelacjaSiatka() { return <Page>{(s, hub) => <Grid s={s} hub={hub} />}</Page>; }
function Grid({ s, hub }: { s: S; hub: Hub }) {
  const [mode, setMode] = useState<'withs' | 'against'>('withs');
  const [hot, setHot] = useState<[number, number] | null>(null);
  const pairs = useMemo(() => pairsOf(hub.model), [hub]);
  const n = s.phone ? 9 : 16;
  const hs = [...hub.model.heroes].sort((a, b) => b.picks - a.picks).slice(0, n);
  const head = s.phone ? 30 : 40;
  const ch = s.phone ? 34 : (s.h - 74 - head) / n;
  const cw = s.phone ? (s.w - 34) / n : Math.min((s.w * 0.7 - 190) / n, 62);
  const m = pairs[mode];
  const cur = hot ?? (() => { const best = [...m].filter(([k]) => k.split('|').every((z) => hs.some((h) => h.heroId === Number(z)))).sort((a, b) => strength(b[1]) - strength(a[1]) || b[1].n - a[1].n)[0]; return best ? (best[0].split('|').map(Number) as [number, number]) : null; })();
  const p = cur && m.get(`${cur[0]}|${cur[1]}`);
  return (
    <>
      <Words items={[['withs', 'W jednej drużynie'], ['against', 'Przeciw sobie']] as const} on={mode} pick={(v) => { setMode(v); setHot(null); }} className="pt-3" />
      <div className={s.phone ? 'mt-4' : 'flex-1 min-h-0 flex mt-3 gap-12'}>
        <div className="shrink-0"><div className="flex" style={{ height: head, paddingLeft: s.phone ? 34 : 190 }}>{hs.map((h) => <span key={h.heroId} title={heroName(h.heroId)} className="grid place-items-center" style={{ width: cw, opacity: cur && cur[1] !== h.heroId ? 0.6 : 1 }}><HeroIcon heroId={h.heroId} size={Math.min(32, cw - 4)} /></span>)}</div>
          {hs.map((a) => <div key={a.heroId} className="flex items-center" style={{ height: ch }}><span className="flex items-center gap-2.5 shrink-0 pr-3" style={{ width: s.phone ? 34 : 190 }}><HeroIcon heroId={a.heroId} size={Math.min(28, ch - 4)} />{!s.phone && <span className="flex-1 min-w-0"><Big text={heroName(a.heroId)} max={15} min={8} style={{ color: cur?.[0] === a.heroId ? 'var(--mark)' : 'var(--ink)' }} /></span>}</span>{hs.map((b) => { const q = m.get(`${a.heroId}|${b.heroId}`); const r = q ? strength(q) : 0.5; return <button key={b.heroId} type="button" disabled={!q} aria-label={`${heroName(a.heroId)}, ${heroName(b.heroId)}`} onMouseEnter={() => q && setHot([a.heroId, b.heroId])} onClick={() => setHot([a.heroId, b.heroId])} className="grid place-items-center tabular-nums outline-none" style={{ width: cw - 2, height: ch - 2, margin: 1, fontSize: 13, color: '#fff', background: a === b ? 'var(--line-strong)' : q ? `color-mix(in srgb, ${r >= 0.5 ? 'var(--win)' : 'var(--loss)'} ${Math.round(38 + Math.min(1, Math.abs(r - 0.5) * 3.4) * 48)}%, #17171d)` : 'var(--wash)', outline: cur?.[0] === a.heroId && cur[1] === b.heroId ? '3px solid var(--mark)' : undefined }}>{q && !s.phone ? wins(q.w, q.n - q.w) : ''}</button>; })}</div>)}</div>
        {cur && p && <div className={s.phone ? 'mt-8' : 'flex-1 min-w-0 flex flex-col justify-center'} key={cur.join()}><span className="flex"><Stand heroId={cur[0]} w="52%" h={s.phone ? 200 : s.h * 0.4} wide={1.2} /><Stand heroId={cur[1]} w="48%" h={s.phone ? 200 : s.h * 0.4} wide={1.2} className="[&_img]:-scale-x-100" /></span><span className="block mt-6"><Big text={heroName(cur[0])} max={30} min={14} /><Muted>{mode === 'withs' ? 'razem z' : 'przeciw'}</Muted><Big text={heroName(cur[1])} max={30} min={14} /></span><b className="font-logik-extended-bold block mt-4 leading-none" style={{ ...MARK, fontSize: 72 }}>{wins(p.w, p.n - p.w)}</b><span className="mt-4 block"><Versus a={p.w / p.n} ca="var(--win)" cb="var(--loss)" /></span></div>}
      </div>
    </>
  );
}
export { Crest, Face, To };
