'use client';

// Rekordy, Kronika rekordów, Historie and Laboratorium: two new versions of each (WP-98).

import { Pause, Play } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { GROUP_LABEL, METRIC_LIST, type MetricGroup } from '@/features/stats/domain/metrics';
import type { Model, Perf } from '@/features/stats/domain/model';
import { opponentOf, topPerfs } from '@/features/stats/domain/rank';
import { fmtDay } from '@/features/stats/domain/season';
import { buildFacts, pickFacts } from '@/features/stats/domain/teasers';
import { Big, Crest, Face, Figure, H, HeroIcon, heroName, Kicker, MARK, metric, type MetricKey, Muted, MUTED, Page, type PlayerX, Rows, type S, showAvg, Stand, To, topHero, useHub, usePager, usePlaces, Words } from './parts';
import { mist } from '../../mist';

const BY_GROUP: Record<string, MetricKey[]> = {
  combat: ['kills', 'assists', 'kda', 'streak', 'heroDamage', 'hdpm', 'multi', 'score'],
  farm: ['gpm', 'xpm', 'lastHits', 'lhpm', 'denies', 'netWorth', 'neutralKills'],
  vision: ['wards', 'dewards', 'runes', 'stacks', 'heroHealing'],
  objectives: ['towerDamage', 'towerKills', 'roshanKills', 'courierKills'],
};
const REC_GROUPS = (['combat', 'farm', 'vision', 'objectives'] as const).map((g) => [g as string, GROUP_LABEL[g as MetricGroup]] as const);
const about = (p: Perf) => `${heroName(p.heroId)} przeciw ${opponentOf(p)?.name ?? '?'}`;

// -- Rekordy ------------------------------------------------------------------------------------------------

/** 2: a gallery: each record's hero stands whole on the page beside its number. */
export function RekordyGaleria() {
  const at = usePlaces();
  const [group, setGroup] = useState('combat');
  return (
    <Page>{(s, hub) => {
      const list = BY_GROUP[group].map((key) => ({ key, top: topPerfs(hub.model, key, 4) })).filter((x) => x.top[0] && metric(x.key).get(x.top[0]) > 0);
      const cols = s.phone ? 1 : list.length > 6 ? 4 : list.length > 4 ? 3 : 2;
      const lines = Math.ceil(list.length / cols);
      const h = s.phone ? 230 : (s.h - 60) / lines;
      return (
        <>
          <Words items={REC_GROUPS} on={group} pick={setGroup} className="pt-3" />
          <div key={group} className={s.phone ? 'mt-2' : 'flex-1 min-h-0 grid gap-x-10'} style={s.phone ? undefined : { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {list.map(({ key, top: [p, ...chase] }, i) => (
              <div key={key} className="relative min-w-0" style={{ height: h, borderBottom: i < list.length - cols || s.phone ? '1px solid var(--line)' : undefined }}>
                <span className="absolute right-0 bottom-3 top-3" style={{ width: '52%' }}><Stand heroId={p.heroId} w="100%" h="100%" i={i} wide={1.1} big={cols < 4} /></span>
                <To to={at.match(p.game.matchId)} className="absolute inset-y-0 left-0 flex flex-col justify-center" style={{ width: '52%' }}>
                  <H>{metric(key).label}</H>
                  <Big text={metric(key).fmt(metric(key).get(p))} max={Math.min(cols < 4 ? 92 : 62, h * 0.34)} style={MARK} className="!leading-none" />
                  <span className="flex items-center gap-2.5 mt-2"><Face p={p.player} size={h < 230 ? 36 : 48} /><span className="flex-1 min-w-0"><Big text={p.player?.name ?? ''} max={20} min={10} className="ov-name" />{h > 200 && <Muted className="block text-[13px] leading-tight">{opponentOf(p) ? `przeciw ${opponentOf(p)!.name}` : ''}</Muted>}</span></span>
                  {h > 250 && <span className="mt-3 flex gap-3">{chase.map((c, k) => <span key={k} title={c.player?.name} className="inline-flex items-center gap-1.5 text-[13px]"><Face p={c.player} size={22} />{metric(key).fmt(metric(key).get(c))}</span>)}</span>}
                </To>
              </div>
            ))}
          </div>
        </>
      );
    }}</Page>
  );
}

/** 3: all records as one table; each line shows how close the chasers are, the chosen one its hero. */
export function RekordyPoscig() {
  const at = usePlaces();
  const [key, setKey] = useState<MetricKey>('kills');
  return (
    <Page>{(s, hub) => {
      const list = (['kills', 'assists', 'kda', 'streak', 'heroDamage', 'gpm', 'xpm', 'lastHits', 'netWorth', 'wards', 'dewards', 'stacks', 'heroHealing', 'towerDamage', 'score'] as MetricKey[]).map((k) => ({ k, top: topPerfs(hub.model, k, 5) })).filter((x) => x.top[0]);
      const cur = list.find((x) => x.k === key) ?? list[0];
      const p = cur.top[0];
      const row = s.phone ? 58 : (s.h - 30) / list.length;
      return (
        <div className={s.phone ? 'flex flex-col gap-6' : 'flex-1 min-h-0 grid gap-x-14 pt-4'} style={s.phone ? undefined : { gridTemplateColumns: 'minmax(0, 1fr) 34%' }}>
          <ol>{list.map(({ k, top }) => { const m = metric(k); const best = m.get(top[0]); const low = m.get(top[top.length - 1]) * 0.94; return (
            <li key={k} className="sx-li" data-on={k === cur.k ? '' : undefined} style={{ height: row }}>
              <button type="button" className="sx-row" onClick={() => setKey(k)} onMouseEnter={() => !s.phone && setKey(k)}>
                <span style={{ width: s.phone ? 104 : '19%' }} className="shrink-0 leading-tight">{m.label}</span>
                <span className="font-logik-extended-bold tabular-nums shrink-0 text-right" style={{ width: 82, fontSize: 21, color: k === cur.k ? 'var(--mark)' : 'var(--ink)' }}>{m.fmt(best)}</span>
                <span className="relative flex-1 h-full mx-6"><span className="absolute inset-x-0 top-1/2 h-px" style={{ background: 'var(--line-strong)' }} />{[...top].reverse().map((x, i) => { const v = Math.max(0, Math.min(1, (m.get(x) - low) / Math.max(1e-6, best - low))); const first = x === top[0]; const d = Math.min(row - 6, first ? 36 : 26); return <span key={i} title={`${x.player?.name}: ${m.fmt(m.get(x))}`} className="absolute top-1/2" style={{ left: `${v * 100}%`, width: d, height: d, transform: 'translate(-50%, -50%)' }}><Face p={x.player} size={d} ring={first ? 'var(--accent)' : 'var(--surface)'} /></span>; })}</span>
                {!s.phone && <span className="shrink-0 w-[18%]"><Big text={top[0].player?.name ?? ''} max={16} min={9} style={{ color: 'var(--ink)' }} /></span>}
              </button>
            </li>); })}</ol>
          <div key={cur.k} className="sx-fresh relative min-w-0 flex flex-col">
            <Stand heroId={p.heroId} w="100%" h={s.phone ? 260 : s.h * 0.56} big />
            <div className="mt-4 flex items-center gap-4"><Face p={p.player} size={76} /><To to={at.player(p.player)} className="flex-1 min-w-0"><Big text={p.player?.name ?? ''} max={34} className="ov-name" /><span className="block">{p.team?.name}</span></To></div>
            <To to={at.match(p.game.matchId)} className="block mt-3"><span className="ov-name" style={MUTED}>{about(p)}, {fmtDay(p.game.start)}</span></To>
          </div>
        </div>
      );
    }}</Page>
  );
}

// -- Kronika ---------------------------------------------------------------------------------------------------

/** Every time a record fell: the performances that beat all before them. */
function fallsOf(model: Model, key: MetricKey): Perf[] {
  const m = metric(key);
  let best = 0;
  return [...model.perfs].filter((p) => p.player && (!m.parsedOnly || p.parsed) && Number.isFinite(m.get(p))).sort((a, b) => a.game.start - b.game.start || m.get(b) - m.get(a)).filter((p) => { if (m.get(p) <= best) return false; best = m.get(p); return true; });
}
const CHRON: MetricKey[] = ['kills', 'assists', 'kda', 'streak', 'heroDamage', 'gpm', 'xpm', 'lastHits', 'netWorth', 'wards', 'dewards', 'stacks', 'heroHealing', 'towerDamage', 'score'];

/** 2: the staircase alone, across the whole page, today's holder on its last step. */
export function KronikaSchody() {
  const at = usePlaces();
  const [key, setKey] = useState<MetricKey>('kills');
  return (
    <Page>{(s, hub) => {
      const m = metric(key);
      const falls = fallsOf(hub.model, key).slice(s.phone ? -5 : -9);
      const last = falls[falls.length - 1];
      const top = m.get(last);
      const floor = m.get(falls[0]) * 0.6;
      const H0 = s.phone ? 420 : s.h - 134;
      const fig = H0 * 0.44;
      const stepH = (v: number) => (H0 - fig) * (0.16 + 0.84 * ((v - floor) / Math.max(1e-6, top - floor)));
      return (
        <>
          <Words items={CHRON.map((k) => [k, metric(k).label] as const)} on={key} pick={setKey} className={s.phone ? 'sx-scroll' : 'pt-3 sx-scroll !gap-x-5'} />
          <div key={key} className={s.phone ? 'flex items-end mt-4' : 'flex-1 min-h-0 flex items-end'} style={{ gap: 3 }}>
            {falls.map((p, i) => { const end = p === last; const h = stepH(m.get(p)); return (
              <To key={i} to={at.match(p.game.matchId)} className="relative block min-w-0" style={{ flex: end ? '2.3 1 0' : '1 1 0' }} title={about(p)}>
                {end ? <Stand heroId={p.heroId} w="100%" h={fig} big wide={1.1} /> : <span className="ov-up flex flex-col items-center pb-2" style={{ ['--i' as string]: i }}><Face p={p.player} size={s.phone ? 38 : 58} /></span>}
                <span className="ov-rise relative block" style={{ height: h, ['--i' as string]: i, background: `linear-gradient(180deg, color-mix(in srgb, var(--accent) ${end ? 90 : 26 + (i / falls.length) * 40}%, #14141a), color-mix(in srgb, var(--accent) ${end ? 40 : 12 + (i / falls.length) * 16}%, #0e0e13))` }}>
                  <span className="absolute inset-x-2 top-3 text-white text-center"><Big text={m.fmt(m.get(p))} max={end ? 72 : 30} min={11} style={{ color: '#fff' }} className="!leading-none" />{end && h > 170 && <span className="block mt-2"><Big text={p.player?.name ?? ''} max={28} style={{ color: '#fff' }} className="ov-name" /><span className="text-[14px] text-white/75">{p.team?.name}</span></span>}</span>
                </span>
                <span className="block mt-2 text-center" style={{ height: 44 }}>{!end && <Big text={p.player?.name ?? ''} max={14} min={8} style={{ color: 'var(--ink)' }} className="ov-name" />}<Muted className="block text-[13px]">{fmtDay(p.game.start)}</Muted></span>
              </To>); })}
          </div>
        </>
      );
    }}</Page>
  );
}

/** 3: the whole season on one line per record: whose it was, and for how long. */
export function KronikaOs() {
  const at = usePlaces();
  return (
    <Page>{(s, hub) => {
      const starts = hub.model.games.map((g) => g.start);
      const [a, b] = [Math.min(...starts), Math.max(...starts)];
      const rows = CHRON.map((k) => ({ k, falls: fallsOf(hub.model, k) })).filter((r) => r.falls.length);
      const row = s.phone ? 60 : (s.h - 50) / rows.length;
      const x = (at0: number) => ((at0 - a) / Math.max(1, b - a)) * 100;
      const color = (i: number, n: number) => `color-mix(in srgb, var(--accent) ${20 + (80 * (i + 1)) / n}%, transparent)`;
      return (
        <div className={s.phone ? 'overflow-x-auto' : 'flex-1 min-h-0 pt-3'}><div style={{ minWidth: s.phone ? 760 : undefined }}>
          <div className="flex text-[13px] h-6" style={MUTED}><span className="w-[274px] shrink-0" /><span className="flex-1 relative">{hub.slices.map((p) => { const st = Math.min(...p.perfs.map((q) => q.game.start)); return <span key={p.key} className="absolute" style={{ left: `${x(st)}%` }}>{p.short}</span>; })}</span><span className="w-[210px] shrink-0" /></div>
          {rows.map(({ k, falls }) => { const m = metric(k); const last = falls[falls.length - 1]; const d = Math.min(32, row - 10); return (
            <div key={k} className="sx-li flex items-center" style={{ height: row }}>
              <span className="w-[166px] shrink-0">{m.label}</span><span className="w-[72px] mr-[36px] shrink-0 text-right font-logik-extended-bold tabular-nums text-[19px]" style={MARK}>{m.fmt(m.get(last))}</span>
              <span className="relative flex-1 h-full">
                {falls.map((p, i) => { const from = x(p.game.start); const to = i < falls.length - 1 ? x(falls[i + 1].game.start) : 100; return <React.Fragment key={i}><span className="absolute top-1/2 h-[5px] -mt-[2px]" style={{ left: `${from}%`, width: `${Math.max(0.3, to - from)}%`, background: color(i, falls.length) }} /><To to={at.match(p.game.matchId)} title={`${p.player?.name}: ${m.fmt(m.get(p))}, ${about(p)}`} className="absolute top-1/2 hover:z-10" style={{ left: `${from}%`, width: i === falls.length - 1 ? d + 4 : d - 4, transform: 'translate(-50%, -50%)', opacity: i > 0 && from - x(falls[i - 1].game.start) < 1 && i < falls.length - 1 ? 0 : 1 }}><Face p={p.player} size={i === falls.length - 1 ? d + 4 : d - 4} ring="var(--surface)" /></To></React.Fragment>; })}
              </span>
              <To to={at.player(last.player)} className="w-[180px] ml-[30px] shrink-0"><Big text={last.player?.name ?? ''} max={17} min={9} className="ov-name" style={{ color: 'var(--ink)' }} /></To>
            </div>); })}
        </div></div>
      );
    }}</Page>
  );
}

// -- Historie ---------------------------------------------------------------------------------------------------------

const useStories = () => { const hub = useHub(); return useMemo(() => pickFacts(buildFacts(hub.model), 16).filter((f) => f.id !== 'achlit'), [hub]); };
type Story = ReturnType<typeof useStories>[number];
function Who({ f, size }: { f: Story; size: number }) { return f.player ? <Face p={f.player} size={size} /> : f.team ? <Crest x={f.team} size={size} /> : null; }

/** 2: the story fills the page itself, no frame; bars on top, keys and a click move on. */
export function HistorieScena() {
  const list = useStories();
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => { if (held) return; const id = window.setTimeout(() => setI((x) => (x + 1) % list.length), 6000); return () => window.clearTimeout(id); }, [i, held, list.length]);
  const f = list[i];
  return (
    <Page>{(s) => (
      <div className={s.phone ? 'relative' : 'relative flex-1 min-h-0 flex flex-col pt-4 pb-3'}>
        <div className="flex gap-1.5 items-center">{list.map((x, k) => <button key={x.id} type="button" aria-label={x.kicker} onClick={() => mist(() => setI(k))} className="flex-1 py-2"><span className="block h-[3px] relative overflow-hidden" style={{ background: 'var(--line-strong)' }}>{k < i && <span className="absolute inset-0" style={{ background: 'var(--accent)' }} />}{k === i && <span key={`${i}${held}`} className="absolute inset-0 origin-left" style={{ background: 'var(--accent)', animation: held ? undefined : 'ov-draw 6s linear both' }} />}</span></button>)}
          <button type="button" className="sx-quiet ml-2" aria-label={held ? 'Wznów' : 'Zatrzymaj'} onClick={() => setHeld(!held)}>{held ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}</button></div>
        <button type="button" key={f.id} onClick={() => mist(() => setI((i + 1) % list.length))} className={s.phone ? 'relative block w-full text-left' : 'relative flex-1 min-h-0 block w-full text-left'} style={{ height: s.phone ? 560 : undefined }}>
          {f.heroId ? <span className="ov-side absolute" style={s.phone ? { right: '-6%', bottom: 0, width: '92%', height: 300 } : { right: '2%', top: '2%', bottom: 8, width: '48%' }}><span className="ov-floor" style={{ left: '14%', right: '14%', bottom: -10, height: 36 }} /><Figure heroId={f.heroId} className="ov-shade" /></span>
            : <span className="ov-side absolute grid place-items-center" style={{ right: 0, top: 0, bottom: 0, width: '46%' }}><Who f={f} size={s.phone ? 150 : 320} /></span>}
          <span className="ov-up relative flex flex-col justify-center h-full" style={{ width: s.phone ? '100%' : '56%', justifyContent: s.phone ? 'flex-start' : 'center' }}>
            <Big text={f.kicker} max={s.phone ? 20 : 30} min={13} style={{ color: 'var(--ink-heading)' }} />
            <Big text={f.big} max={s.phone ? 96 : Math.min(260, s.h * 0.34)} style={MARK} className="!leading-[1]" />
            <span className="flex items-center gap-4 mt-2"><Who f={f} size={s.phone ? 56 : 88} /><span className="flex-1 min-w-0"><Big text={f.title} max={s.phone ? 26 : 44} min={15} lines={2} />{f.sub && <span className="block mt-1" style={{ ...MUTED, fontSize: s.phone ? 15 : 18 }}>{f.sub}</span>}</span></span>
          </span>
        </button>
      </div>
    )}</Page>
  );
}

/** 3: the season's front page: one headline and everything else that happened, all at once. */
export function HistorieGazeta() {
  const list = useStories();
  const [id, setId] = useState('');
  return (
    <Page>{(s, hub) => {
      const f = list.find((x) => x.id === id) ?? list[0];
      const n = s.phone ? 12 : s.low ? 9 : 12;
      return (
        <div className={s.phone ? '' : 'flex-1 min-h-0 flex flex-col pt-4 pb-2'}>
          <div className="flex items-end justify-between pb-3" style={{ borderBottom: '3px double var(--line-strong)' }}><div className="flex-1"><Big text="Kurier turniejowy" max={s.phone ? 32 : 54} min={20} style={{ color: 'var(--ink-title)' }} /></div>{!s.phone && <Muted className="text-right">{hub.last?.label}<br />{hub.model.games.length} rozegranych gier</Muted>}</div>
          <div className={s.phone ? '' : 'flex-1 min-h-0 grid gap-x-10'} style={s.phone ? undefined : { gridTemplateColumns: '42% minmax(0, 1fr)' }}>
            <article key={f.id} className="relative min-w-0 pt-4 flex flex-col" style={s.phone ? undefined : { borderRight: '1px solid var(--line-strong)', paddingRight: 36 }}>
              <Big text={f.title} max={s.phone ? 34 : 52} min={18} lines={2} />
              <p className="mt-1 text-[17px]" style={MUTED}>{f.sub}</p>
              <span className={s.phone ? 'relative block' : 'relative flex-1 min-h-0 block'} style={{ height: s.phone ? 260 : undefined }}>
                {f.heroId ? <span className="absolute inset-y-2 right-0" style={{ width: '60%' }}><Stand heroId={f.heroId} w="100%" h="100%" big /></span> : <span className="absolute right-6 top-1/2 -translate-y-1/2"><Who f={f} size={s.phone ? 130 : 220} /></span>}
                <span className="absolute left-0 bottom-4" style={{ width: '42%' }}><H>{f.kicker}</H><Big text={f.big} max={s.phone ? 60 : 110} style={MARK} className="!leading-none" /></span>
              </span>
            </article>
            <ul className={s.phone ? 'mt-6' : 'grid grid-cols-3 gap-x-8'} style={s.phone ? undefined : { gridTemplateRows: `repeat(${n / 3}, minmax(0, 1fr))` }}>
              {list.filter((x) => x !== f).slice(0, n).map((x) => (
                <li key={x.id} className="sx-li min-w-0"><button type="button" onClick={() => mist(() => setId(x.id))} className="sx-row !items-center py-2"><Who f={x} size={s.low ? 36 : 48} /><span className="flex-1 min-w-0"><Muted className="block text-[13px]">{x.kicker}</Muted><Big text={x.big} max={26} style={MARK} className="!leading-tight" /><span className="block font-bold leading-tight text-[15px]">{x.title}</span>{!s.low && x.sub && <Muted className="block text-[13px] leading-snug">{x.sub}</Muted>}</span></button></li>
              ))}
            </ul>
          </div>
        </div>
      );
    }}</Page>
  );
}

// -- Laboratorium ----------------------------------------------------------------------------------------------------------

const LAB: MetricKey[] = METRIC_LIST.map((m) => m.key).filter((k) => !['lhpm', 'obsPlaced', 'senPlaced', 'rampages', 'multi', 'buybacks', 'courierKills', 'roshanKills', 'towerKills'].includes(k));
const PAIRS: [MetricKey, MetricKey, string][] = [['gpm', 'hdpm', 'Farma i obrażenia'], ['deaths', 'kills', 'Śmierci i zabójstwa'], ['wards', 'dewards', 'Wizja'], ['kp', 'score', 'Udział i punkty']];
const labPeople = (model: Model, x: MetricKey, y: MetricKey) => model.players.filter((p) => p.games >= model.minGames && p.agg[x].avg != null && p.agg[y].avg != null);
function Axis({ v, set, label }: { v: MetricKey; set: (k: MetricKey) => void; label: string }) {
  return <label className="inline-flex items-center gap-2"><Muted>{label}</Muted><select value={v} onChange={(e) => set(e.target.value as MetricKey)} className="bg-transparent font-bold text-[16px] py-1 outline-none focus-visible:outline-2" style={{ color: 'var(--ink)', borderBottom: '2px solid var(--accent)' }}>{LAB.map((k) => <option key={k} value={k} style={{ color: '#111', background: '#fff' }}>{metric(k).label}</option>)}</select></label>;
}

/** 2: the chart on the open page; faces step aside, the pointed one is told about beside it. */
export function LaboratoriumMapa() { return <Page>{(s, hub) => <LabMap s={s} model={hub.model} />}</Page>; }
function LabMap({ s, model }: { s: S; model: Model }) {
  const at = usePlaces();
  const [x, setX] = useState<MetricKey>('gpm');
  const [y, setY] = useState<MetricKey>('hdpm');
  const [hot, setHot] = useState('');
  const W = s.phone ? s.w : s.w * 0.72;
  const Hh = s.phone ? 460 : s.h - 88;
  const d = s.phone ? 26 : 38;
  const pts = useMemo(() => {
    const ps = labPeople(model, x, y);
    const [xs, ys] = [ps.map((p) => p.agg[x].avg!), ps.map((p) => p.agg[y].avg!)];
    const sc = (v: number, all: number[]) => (v - Math.min(...all)) / Math.max(1e-9, Math.max(...all) - Math.min(...all));
    const out = ps.map((p, i) => ({ p, x: d + sc(xs[i], xs) * (W - d * 2.4), y: Hh - 30 - d / 2 - sc(ys[i], ys) * (Hh - 40 - d) }));
    // Faces that would cover each other step aside a little.
    for (let k = 0; k < 40; k++) for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const dx = out[j].x - out[i].x; const dy = out[j].y - out[i].y; const r = Math.hypot(dx, dy) || 0.01; const need = d * 0.92 - r; if (need > 0) { const ux = (dx / r) * need * 0.25; const uy = (dy / r) * need * 0.25; out[i].x -= ux; out[i].y -= uy; out[j].x += ux; out[j].y += uy; } }
    return out;
  }, [model, x, y, W, Hh, d]);
  const best = [...pts].sort((a, b) => b.x - b.y - (a.x - a.y))[0]?.p;
  const p: PlayerX | undefined = pts.find((q) => q.p.id === hot)?.p ?? best;
  return (
    <>
      <div className="pt-3 flex flex-wrap items-center gap-x-8 gap-y-1"><Axis v={x} set={setX} label="W prawo" /><Axis v={y} set={setY} label="W górę" /><Words className="ml-auto" items={PAIRS.map(([a, b, l]) => [`${a}|${b}`, l] as const)} on={`${x}|${y}`} pick={(v) => { const [a, b] = v.split('|') as [MetricKey, MetricKey]; setX(a); setY(b); }} /></div>
      <div className={s.phone ? 'mt-4' : 'flex-1 min-h-0 flex mt-3'}>
        <div className="relative shrink-0" style={{ width: W, height: Hh, borderLeft: '1px solid var(--line-strong)', borderBottom: '1px solid var(--line-strong)' }}>
          <span className="absolute left-3 top-0 font-bold" style={{ color: 'var(--ink-heading)' }}>{metric(y).label}</span><span className="absolute right-0 bottom-1 font-bold" style={{ color: 'var(--ink-heading)' }}>{metric(x).label}</span>
          {pts.map((q) => <To key={q.p.id} to={at.player(q.p)} title={q.p.name} onMouseEnter={() => setHot(q.p.id)} onFocus={() => setHot(q.p.id)} className="absolute" style={{ left: q.x, top: q.y, transform: `translate(-50%, -50%) scale(${q.p === p ? 1.45 : 1})`, zIndex: q.p === p ? 5 : 1, transition: 'transform 140ms' }}><Face p={q.p} size={d} ring={q.p === p ? 'var(--accent)' : 'var(--surface)'} /></To>)}
        </div>
        {p && <div key={p.id} className={s.phone ? 'mt-6' : 'flex-1 min-w-0 pl-10 flex flex-col justify-end pb-6'}>
          <Stand heroId={topHero(p)} w="100%" h={s.phone ? 200 : s.h * 0.42} big />
          <span className="flex items-center gap-4 mt-5"><Face p={p} size={64} /><span className="flex-1 min-w-0"><Big text={p.name} max={30} /><Muted>{p.team?.name}</Muted></span></span>
          {[x, y].map((k) => <span key={k} className="flex items-baseline justify-between gap-4 mt-3 pb-2" style={{ borderBottom: '1px solid var(--line)' }}><span>{metric(k).label}</span><b className="font-logik-extended-bold tabular-nums text-[24px]" style={MARK}>{showAvg(k, p.agg[k].avg!)}</b></span>)}
        </div>}
      </div>
    </>
  );
}

/** 3: two rankings side by side, a line for each player from one to the other. */
export function LaboratoriumDrabiny() { return <Page>{(s, hub) => <Slopes s={s} model={hub.model} />}</Page>; }
function Slopes({ s, model }: { s: S; model: Model }) {
  const [x, setX] = useState<MetricKey>('gpm');
  const [y, setY] = useState<MetricKey>('hdpm');
  const [hot, setHot] = useState('');
  const ps = labPeople(model, x, y);
  const order = (k: MetricKey) => [...ps].sort((a, b) => (metric(k).better === 'low' ? 1 : -1) * (a.agg[k].avg! - b.agg[k].avg!));
  const row = s.phone ? 36 : 34;
  const n = s.phone ? 14 : Math.max(8, Math.floor((s.h - 110) / row));
  const [L, R] = [order(x), order(y)];
  const side = (list: PlayerX[], k: MetricKey, right?: boolean) => <ol>{list.slice(0, n).map((p, i) => <li key={p.id} className="sx-li" data-on={hot === p.id ? '' : undefined} style={{ height: row }} onMouseEnter={() => setHot(p.id)} onMouseLeave={() => setHot('')}><span className="sx-row" style={{ flexDirection: right ? 'row-reverse' : 'row', textAlign: right ? 'right' : 'left' }}>{!s.phone && <span className="font-logik-extended-bold tabular-nums w-14 text-[16px]">{showAvg(k, p.agg[k].avg!)}</span>}<span className="flex-1 min-w-0"><Big text={p.name} max={16} min={8} style={{ color: 'var(--ink)' }} /></span><Face p={p} size={28} /><Muted className="w-6 text-center">{i + 1}</Muted></span></li>)}</ol>;
  const mid = s.phone ? 70 : s.w * 0.34;
  return (
    <>
      <div className="pt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-2"><Axis v={x} set={setX} label="Z lewej" /><Words items={PAIRS.map(([a, b, l]) => [`${a}|${b}`, l] as const)} on={`${x}|${y}`} pick={(v) => { const [a, b] = v.split('|') as [MetricKey, MetricKey]; setX(a); setY(b); }} /><Axis v={y} set={setY} label="Z prawej" /></div>
      <div className="grid mt-4" style={{ gridTemplateColumns: `minmax(0, 1fr) ${mid}px minmax(0, 1fr)` }}>
        {side(L, x)}
        <svg width={mid} height={n * row} aria-hidden>{L.slice(0, n).map((p, i) => { const j = R.indexOf(p); const inside = j < n; const y1 = i * row + row / 2; const y2 = inside ? j * row + row / 2 : n * row + 40; const lit = hot === p.id; return <path key={p.id} d={`M4 ${y1}C${mid * 0.45} ${y1} ${mid * 0.55} ${y2} ${mid - 4} ${y2}`} fill="none" stroke={lit ? 'var(--mark)' : j < i ? 'var(--win)' : j > i ? 'var(--loss)' : 'var(--ink-muted)'} strokeWidth={lit ? 4 : 2} opacity={hot && !lit ? 0.12 : lit ? 1 : 0.5} />; })}</svg>
        {side(R, y, true)}
      </div>
    </>
  );
}
export { HeroIcon, Kicker, Rows, usePager };
