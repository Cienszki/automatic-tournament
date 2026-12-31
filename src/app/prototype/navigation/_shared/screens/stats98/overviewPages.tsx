'use client';

// Rankingi, Liderzy, Drużyna kolejki and Osiągnięcia: two new versions of each (WP-98).

import React, { useMemo, useState } from 'react';
import { computeAchievements, collectorRanking, TIER_COLOR, type AchievementState } from '@/features/stats/domain/achievements';
import { METRIC_LIST, GROUP_LABEL, type MetricGroup } from '@/features/stats/domain/metrics';
import { rankPlayers, type RankMode } from '@/features/stats/domain/rank';
import { bestSeries, ROLES } from '@/features/stats/domain/season';
import { useIsLight } from '../../context';
import { TEAMS, type Ranks } from '../overview/data';
import { achievementText } from '../overview/words';
import { Stripes } from '../overview/Stripes';
import { Big, Crest, Face, H, heroName, Kicker, MARK, metric, type MetricKey, Muted, MUTED, Page, type PlayerX, ROLE_ITEMS, ROLE_LABEL, Rows, showAvg, Stand, To, topHero, topHeroOfTeam, usePager, usePlaces, Words } from './parts';
import { mist } from '../../mist';

// -- Rankingi ----------------------------------------------------------------------------------------------

const rankName = (key: string) => (key === TEAMS ? 'Drużyny' : ROLE_LABEL[key]);
const rowOf = (r: Ranks['rows'][number], i: number, max: number) => ({ id: r.id, place: i + 1, player: r.player, team: r.team, name: (r.player ?? r.team)?.name ?? '', sub: r.player?.team?.name, value: r.value.toFixed(1), bar: r.value / max });

/** 2: one position at a time, its three best as heroes, everybody else beside them. */
export function RankingiScena() {
  const at = usePlaces();
  const [key, setKey] = useState<string>('Carry');
  return (
    <Page>{(s, hub) => {
      const g = hub.ranks.find((x) => x.key === key) ?? hub.ranks[0];
      const rest = g.rows.slice(3);
      const max = g.rows[0].value;
      const cols = s.phone ? 1 : rest.length > 9 ? 2 : 1;
      const stage = s.phone ? 330 : s.h - 232;
      const rowH = s.phone ? 48 : Math.max(30, Math.min(56, (s.h - 90) / Math.ceil(rest.length / cols)));
      return (
        <>
          <Words items={hub.ranks.map((x) => [x.key, rankName(x.key)] as const)} on={g.key} pick={setKey} className="pt-4" />
          <div className={s.phone ? 'flex flex-col gap-8 pt-4' : 'flex-1 min-h-0 grid gap-x-12 items-center pt-2'} style={s.phone ? undefined : { gridTemplateColumns: cols === 2 ? '52fr 48fr' : '62fr 38fr' }}>
            <div key={g.key} className="flex items-end" style={{ gap: s.phone ? 4 : 12 }}>
              {[1, 0, 2].map((n) => { const r = g.rows[n]; if (!r) return null; const first = n === 0; return (
                <To key={r.id} to={r.team ? at.team(r.team) : at.player(r.player)} className="block min-w-0 text-center" style={{ flex: first ? '1.5 1 0' : '1 1 0' }}>
                  {r.team ? <span className="ov-pop grid place-items-center" style={{ height: stage * (first ? 1 : 0.7) }}><Crest x={r.team} size={Math.min(stage * (first ? 0.62 : 0.4), s.phone ? 130 : 360)} /></span>
                    : <Stand heroId={topHero(r.player)} w="100%" h={stage * (first ? 1 : 0.7)} big={first} wide={1.2} i={first ? 0 : 3} />}
                  <span className="block mt-4"><Big text={r.value.toFixed(1)} max={first ? (s.phone ? 46 : 72) : s.phone ? 28 : 40} style={first ? MARK : undefined} className="!leading-none" /></span>
                  <span className="mt-2 flex items-center justify-center gap-3">{r.player && !s.phone && <Face p={r.player} size={first ? 52 : 40} />}<span className="min-w-0" style={{ width: s.phone ? '100%' : '62%' }}><Big text={(r.player ?? r.team)!.name} max={first ? 26 : 19} className="ov-name" /><Muted className="block text-[13px]">{r.player?.team?.name ?? ' '}</Muted></span></span>
                </To>); })}
            </div>
            <Rows rows={rest.map((r, i) => rowOf(r, i + 3, max))} h={rowH} cols={cols} gap={28} />
          </div>
        </>
      );
    }}</Page>
  );
}

/** 3: all positions at once, each led by its best player's hero. */
export function RankingiKolumny() {
  const at = usePlaces();
  return (
    <Page>{(s, hub) => {
      const list = [hub.ranks.find((r) => r.key === TEAMS)!, ...hub.ranks.filter((r) => r.key !== TEAMS)].filter(Boolean);
      const longest = Math.max(...list.map((g) => g.rows.length)) - 1;
      const row = s.phone ? 44 : Math.max(23, Math.min(38, (s.h * 0.6) / longest));
      const fig = s.phone ? 220 : Math.max(130, s.h - longest * row - 142);
      return (
        <div className={s.phone ? 'flex flex-col gap-12' : 'flex-1 min-h-0 grid grid-cols-6 pt-3'} style={s.phone ? undefined : { columnGap: s.w < 1450 ? 22 : 32 }}>
          {list.map((g, k) => { const top = g.rows[0]; return (
            <section key={g.key} className="min-w-0">
              <H className="mb-1">{rankName(g.key)}</H>
              <To to={top.team ? at.team(top.team) : at.player(top.player)} className="block">
                <span className="relative block" style={{ height: fig }}>
                  {top.team ? <span className="absolute inset-0 grid place-items-center"><Crest x={top.team} size={Math.min(fig * 0.62, 190)} /></span> : <Stand heroId={topHero(top.player)} w="100%" h={fig} i={k} wide={1.25} melt />}
                </span>
                <span className="flex items-end gap-2 mt-2 pb-2" style={{ borderBottom: '2px solid var(--accent)' }}><span className="flex-1 min-w-0"><Big text={(top.player ?? top.team)!.name} max={20} min={9} className="ov-name" /></span><span className="font-logik-extended-bold tabular-nums text-[28px] leading-none" style={MARK}>{top.value.toFixed(1)}</span></span>
              </To>
              <Rows rows={g.rows.slice(1).map((r, i) => ({ ...rowOf(r, i + 1, top.value), place: s.w < 1450 && !s.phone ? undefined : i + 2, sub: undefined, bar: undefined }))} h={row} />
            </section>); })}
        </div>
      );
    }}</Page>
  );
}

// -- Liderzy --------------------------------------------------------------------------------------------------

const GROUPS: MetricGroup[] = ['special', 'combat', 'farm', 'vision', 'objectives'];
const LEAD_KEYS: MetricKey[] = ['score', 'multi', 'kills', 'assists', 'deaths', 'kda', 'kp', 'heroDamage', 'streak', 'gpm', 'xpm', 'lastHits', 'denies', 'netWorth', 'wards', 'dewards', 'stacks', 'runes', 'heroHealing', 'towerDamage', 'roshanKills', 'courierKills'];
const valueOf = (key: MetricKey, mode: RankMode, v: number) => (mode === 'avg' ? showAvg(key, v) : metric(key).fmt(v));
const MODES = [['avg', 'Średnio'], ['total', 'Łącznie'], ['best', 'W jednej grze']] as const;

/** 2: the statistic, three heroes on the page, the next ones beside them. */
export function LiderzyPodium() {
  const at = usePlaces();
  const [key, setKey] = useState<MetricKey>('score');
  const [mode, setMode] = useState<RankMode>('avg');
  const [role, setRole] = useState('');
  return (
    <Page>{(s, hub) => {
      const rows = rankPlayers(hub.model, key, mode).filter((r) => !role || r.player.role === role);
      const stage = s.phone ? 300 : s.h - 250;
      const per = s.phone ? 10 : Math.max(6, Math.floor((s.h - 84) / 44));
      const stats = s.phone ? <Words items={LEAD_KEYS.map((k) => [k, metric(k).label] as const)} on={key} pick={setKey} className="sx-scroll" /> : (
        <div className="flex flex-col justify-between py-1">
          {GROUPS.map((g) => <div key={g}><H>{GROUP_LABEL[g]}</H><Words items={LEAD_KEYS.filter((k) => metric(k).group === g).map((k) => [k, metric(k).label] as const)} on={key} pick={setKey} className="!gap-x-4 !gap-y-0" /></div>)}
        </div>
      );
      return (
        <div className={s.phone ? 'flex flex-col gap-6' : 'flex-1 min-h-0 grid gap-x-10 pt-4 pb-3'} style={s.phone ? undefined : { gridTemplateColumns: '23% minmax(0, 1fr) 25%' }}>
          {stats}
          <div className="min-w-0 flex flex-col">
            <div className="flex flex-wrap items-end justify-between gap-x-8"><div className={s.phone ? 'w-full mb-2' : 'min-w-0 flex-1'}><Big text={metric(key).label} max={s.phone ? 30 : 46} min={16} /></div><Words items={MODES} on={mode} pick={setMode} /></div>
            <div key={`${key}${mode}${role}`} className="flex-1 flex items-end mt-2" style={{ gap: s.phone ? 4 : 12 }}>
              {[1, 0, 2].map((n) => { const r = rows[n]; if (!r) return <span key={n} className="flex-1" />; const first = n === 0; return (
                <To key={r.player.id} to={at.player(r.player)} className="block min-w-0 text-center" style={{ flex: first ? '1.35 1 0' : '1 1 0' }}>
                  <Stand heroId={mode === 'best' && r.perf ? r.perf.heroId : topHero(r.player)} w="100%" h={stage * (first ? 1 : 0.7)} wide={1.2} i={first ? 0 : 3} big={first} />
                  <span className="block mt-3"><Big text={valueOf(key, mode, r.value)} max={first ? (s.phone ? 40 : 64) : s.phone ? 26 : 38} style={first ? MARK : undefined} className="!leading-none" /></span>
                  <span className="mt-2 flex items-center justify-center gap-3">{!s.phone && <Face p={r.player} size={first ? 48 : 38} />}<span className="min-w-0" style={{ width: s.phone ? '100%' : '58%' }}><Big text={r.player.name} max={first ? 23 : 18} className="ov-name" /><Muted className="block text-[13px]">{r.player.team?.name ?? ' '}</Muted></span></span>
                </To>); })}
            </div>
          </div>
          <List key={`${key}${mode}${role}`} rows={rows} per={per} mode={mode} stat={key} role={role} setRole={setRole} />
        </div>
      );
    }}</Page>
  );
}
function List({ rows, per, mode, stat, role, setRole }: { rows: ReturnType<typeof rankPlayers>; per: number; mode: RankMode; stat: MetricKey; role: string; setRole: (r: string) => void }) {
  const p = usePager(rows.slice(3), per);
  return (
    <div className="min-w-0 flex flex-col">
      <Words items={ROLE_ITEMS.map(([v, l]) => [v, v ? l.replace(' support', ' sup.') : 'Każda pozycja'] as const)} on={role} pick={setRole} className="!gap-x-3 text-[13px]" />
      <Rows className="mt-2 flex-1 content-start" h={40} rows={p.rows.map((r, i) => ({ id: r.player.id, place: p.from + i + 4, player: r.player, name: r.player.name, sub: r.player.team?.name, value: valueOf(stat, mode, r.value) }))} />
      {p.pager}
    </div>
  );
}

/** 3: every statistic at once: who leads it, and who is second and third. */
export function LiderzyTablica() {
  const at = usePlaces();
  const [mode, setMode] = useState<RankMode>('avg');
  const [role, setRole] = useState('');
  return (
    <Page>{(s, hub) => {
      const cells = LEAD_KEYS.slice(0, 20).map((key) => ({ key, rows: rankPlayers(hub.model, key, mode).filter((r) => !role || r.player.role === role).slice(0, 3) })).filter((c) => c.rows.length);
      return (
        <>
          <div className="flex flex-wrap justify-between gap-x-10 pt-3"><Words items={MODES} on={mode} pick={setMode} /><Words items={ROLE_ITEMS} on={role} pick={setRole} /></div>
          <div className={s.phone ? 'grid grid-cols-1 gap-x-6 mt-4' : 'flex-1 min-h-0 grid grid-cols-5 grid-rows-4 gap-x-10 mt-2'}>
            {cells.map(({ key, rows: [a, ...next] }) => (
              <div key={key} className="min-w-0 flex flex-col justify-center" style={{ borderTop: '1px solid var(--line)', padding: s.phone ? '14px 0' : undefined }}>
                <To to={at.player(a.player)} className="flex items-center gap-3">
                  <Face p={a.player} size={s.low ? 48 : s.h > 850 ? 84 : 64} />
                  <span className="flex-1 min-w-0"><span className="block text-[13px] leading-tight" style={MUTED}>{metric(key).label}</span><Big text={valueOf(key, mode, a.value)} max={s.low ? 26 : s.h > 850 ? 44 : 34} style={MARK} className="!leading-[1.05]" /><Big text={a.player.name} max={17} min={9} className="ov-name" /></span>
                </To>
                {(!s.low || s.phone) && <span className="flex gap-4 mt-2 text-[13px]">{next.map((r, i) => <To key={r.player.id} to={at.player(r.player)} className="flex-1 min-w-0 flex gap-1.5"><Muted>{i + 2}.</Muted><span className="min-w-0 flex-1"><Big text={r.player.name} max={13} min={8} className="ov-name !font-semibold" style={{ fontFamily: 'inherit', color: 'var(--ink)' }} /></span><b className="tabular-nums">{valueOf(key, mode, r.value)}</b></To>)}</span>}
              </div>
            ))}
          </div>
        </>
      );
    }}</Page>
  );
}

// -- Drużyna kolejki ---------------------------------------------------------------------------------------------

function useSlice(hub: ReturnType<typeof import('./parts').useHub>) {
  const [key, setKey] = useState(hub.last?.key ?? '');
  const slice = hub.slices.find((x) => x.key === key) ?? hub.last;
  const best = useMemo(() => (slice ? bestSeries(slice.perfs) : []), [slice]);
  return { slice, setKey, best, five: ROLES.flatMap((role) => { const entry = best.find((e) => e.player.role === role); return entry ? [{ role: role as string, entry }] : []; }) };
}

/** 2: the approved stripes for any round, and who was next at each position. */
export function DruzynaPasy() { return <Page>{(s, hub) => <Pasy s={s} hub={hub} />}</Page>; }
function Pasy({ s, hub }: { s: import('./parts').S; hub: import('./parts').Hub }) {
  const x = useSlice(hub);
  const n = s.phone ? 3 : s.low ? 2 : 4;
  return (
    <>
      <Words items={hub.slices.map((p) => [p.key, p.label] as const)} on={x.slice?.key ?? ''} pick={x.setKey} className="pt-3 sx-scroll" />
      <div key={x.slice?.key} className={s.phone ? '' : 'flex-1 min-h-0 flex flex-col'}><Stripes picks={x.five} phone={s.phone} /></div>
      <div className={s.phone ? 'grid gap-8 mt-8' : 'grid grid-cols-5 gap-x-8 pt-5 pb-3'}>
        {ROLES.map((role) => <div key={role} className="min-w-0"><H className="mb-1">{ROLE_LABEL[role]}</H><Rows h={36} rows={x.best.filter((e) => e.player.role === role).slice(1, n + 1).map((e, i) => ({ id: e.player.id, place: i + 2, player: e.player, name: e.player.name, value: e.avg.toFixed(1) }))} /></div>)}
      </div>
    </>
  );
}

/** 3: five whole heroes on one line; under them every round's five, so the season reads at once. */
export function DruzynaPiatka() { return <Page>{(s, hub) => <Piatka s={s} hub={hub} />}</Page>; }
function Piatka({ s, hub }: { s: import('./parts').S; hub: import('./parts').Hub }) {
  const at = usePlaces();
  const x = useSlice(hub);
  const all = useMemo(() => hub.slices.map((p) => { const b = bestSeries(p.perfs); return { p, five: ROLES.map((r) => b.find((e) => e.player.role === r)) }; }).reverse(), [hub]);
  const row = s.low ? 34 : 42;
  const pg = usePager(all, s.phone ? 6 : s.low ? 3 : 5);
  const foot = pg.rows.length * row + 34;
  const stage = s.phone ? 230 : s.h - foot - 150;
  const top = Math.max(...x.five.map((f) => f.entry.avg));
  return (
    <>
      <div className="pt-3 flex items-baseline gap-4"><div style={{ width: s.phone ? '100%' : '50%' }}><Big text={x.slice?.label ?? ''} max={s.phone ? 28 : 40} /></div></div>
      <div key={x.slice?.key} className={s.phone ? 'grid grid-cols-2 gap-x-3 gap-y-8 mt-4' : 'flex-1 min-h-0 grid grid-cols-5 gap-x-4 items-end pb-5'}>
        {x.five.map(({ role, entry: e }, i) => (
          <To key={role} to={at.player(e.player)} className="block min-w-0">
            <Stand heroId={e.best.heroId} w="100%" h={stage} wide={1.2} i={i} />
            <span className="flex items-center gap-3 mt-3"><Face p={e.player} size={s.phone || s.w < 1450 ? 44 : 60} /><span className="flex-1 min-w-0"><Muted className="block text-[13px] whitespace-nowrap">{ROLE_LABEL[role]}</Muted><Big text={e.player.name} max={22} min={10} className="ov-name" /></span><span className="font-logik-extended-bold tabular-nums" style={{ fontSize: s.phone || s.w < 1450 ? 24 : 34, ...(e.avg === top ? MARK : {}) }}>{e.avg.toFixed(1)}</span></span>
          </To>
        ))}
      </div>
      <ol style={{ borderTop: '1px solid var(--line-strong)' }} className={s.phone ? 'mt-10' : ''}>
        {pg.rows.map(({ p, five }) => (
          <li key={p.key} className="sx-li" data-on={p.key === x.slice?.key ? '' : undefined} style={{ height: row }}>
            <button type="button" className="sx-row" onClick={() => mist(() => x.setKey(p.key))}>
              <span className="font-bold shrink-0" style={{ width: s.phone ? 74 : '13%' }}>{s.phone ? p.short : p.label}</span>
              <span className="flex-1 grid grid-cols-5 gap-x-4">{five.map((e, i) => <span key={i} className="flex items-center gap-2 min-w-0">{e && <><Face p={e.player} size={28} />{!s.phone && <span className="flex-1 min-w-0"><Big text={e.player.name} max={14} min={8} style={{ color: 'var(--ink)', fontFamily: 'inherit' }} /></span>}{!s.phone && <b className="tabular-nums">{e.avg.toFixed(1)}</b>}</>}</span>)}</span>
            </button>
          </li>
        ))}
      </ol>
      {pg.pager}
    </>
  );
}

// -- Osiągnięcia ----------------------------------------------------------------------------------------------------

const useMetal = () => (useIsLight() ? ['#9a5a2a', '#6b7685', '#a67c00'] : TIER_COLOR);
const topTier = (a: AchievementState) => (a.byTier[2] ? 2 : a.byTier[1] ? 1 : 0) as 0 | 1 | 2;
export function RingOf({ a, d, children }: { a: AchievementState; d: number; children?: React.ReactNode }) {
  const metal = useMetal();
  const c = 2 * Math.PI * 46;
  return (
    <span className="relative inline-grid place-items-center shrink-0" style={{ width: d, height: d }}>
      <svg aria-hidden width={d} height={d} viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">{a.byTier.map((n, k) => <circle key={k} cx={50} cy={50} r={46} fill="none" strokeWidth={5} stroke={n ? metal[k] : 'var(--line-strong)'} strokeDasharray={`${c / 3 - 2.6} ${c}`} strokeDashoffset={-(c / 3) * k - 1.3} />)}</svg>
      {children}
    </span>
  );
}

/** Circles packed along a spiral stretched to the box, then scaled to fill it: always the same places. */
function packed(radii: number[], w: number, h: number, gap: number): { x: number; y: number; r: number }[] {
  const aspect = Math.max(0.6, Math.min(2.4, w / Math.max(1, h)));
  const out: { x: number; y: number; r: number }[] = [];
  radii.forEach((r, i) => {
    for (let k = 0; k < 40000 && i; k++) {
      const [x, y] = [Math.cos(k * 0.09) * k * 0.012 * Math.sqrt(aspect), (Math.sin(k * 0.09) * k * 0.012) / Math.sqrt(aspect)];
      if (out.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r + gap)) { out.push({ x, y, r }); return; }
    }
    out.push({ x: 0, y: 0, r });
  });
  const edge = (f: (p: (typeof out)[number]) => number, m: typeof Math.min) => m(...out.map(f));
  const [x0, x1, y0, y1] = [edge((p) => p.x - p.r, Math.min), edge((p) => p.x + p.r, Math.max), edge((p) => p.y - p.r, Math.min), edge((p) => p.y + p.r, Math.max)];
  const k = Math.min(w / (x1 - x0), h / (y1 - y0));
  // What the shape leaves free on a side is shared out, so the medals use the whole box.
  const [sx, sy] = [w / (x1 - x0), h / (y1 - y0)];
  return out.map((p) => ({ x: (p.x - (x0 + x1) / 2) * (k + (sx - k) * 0.8) + w / 2, y: (p.y - (y0 + y1) / 2) * (k + (sy - k) * 0.8) + h / 2, r: p.r * k }));
}

/** 2: the medals scattered and floating, the rarer the larger; the chosen one opened beside. */
export function OsiagnieciaGablota() { return <Page>{(s, hub) => <Cabinet s={s} hub={hub} />}</Page>; }
function Cabinet({ s, hub }: { s: import('./parts').S; hub: import('./parts').Hub }) {
  const metal = useMetal();
  const [id, setId] = useState('');
  const list = useMemo(() => [...computeAchievements(hub.model)].sort((a, b) => a.unlocks.length - b.unlocks.length), [hub]);
  const start = useMemo(() => [...list].filter((x) => x.unlocks.length).sort((a, b) => topTier(b) - topTier(a) || a.byTier[topTier(a)] - b.byTier[topTier(b)])[0] ?? list[0], [list]);
  const a = list.find((x) => x.a.id === id) ?? start;
  const u = a.unlocks[0];
  const W = s.phone ? s.w : s.w * 0.68;
  const H0 = s.phone ? 680 : s.h - 26;
  const spots = useMemo(() => packed(list.map((x) => 1 + 0.75 * (1 - Math.min(1, x.unlocks.length / Math.max(1, hub.model.players.length * 0.35)))), W, H0, 0.1), [list, W, H0, hub]);
  const show = (v: number) => (v >= 10000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)));
  const lines = s.phone ? 5 : Math.max(3, Math.floor((s.h * 0.58 - 176) / 42));
  const detail = (
    <div key={a.a.id} className="sx-fresh min-w-0 flex flex-col" style={{ height: s.phone ? undefined : '100%' }}>
      {u && <Stand heroId={u.perf?.heroId || topHero(u.player)} w="100%" h={s.phone ? 230 : Math.max(170, s.h * 0.42)} wide={1.1} big />}
      <div className="mt-4"><Big text={a.a.name} max={34} min={16} /></div>
      <Kicker>{achievementText(a.a, topTier(a))}</Kicker>
      <div className="grid grid-cols-3 gap-4 mt-3">{([0, 1, 2] as const).map((k) => <span key={k} className="block pt-1.5 text-[13px] leading-tight" style={{ borderTop: `3px solid ${a.byTier[k] ? metal[k] : 'var(--line-strong)'}` }}><b className="tabular-nums text-[16px]">{a.byTier[k]}</b> {['brąz', 'srebro', 'złoto'][k]}<Muted className="block">od {show(a.a.thresholds[k])}</Muted></span>)}</div>
      <Rows className="mt-2" h={42} rows={a.unlocks.slice(0, lines).map((x) => ({ id: x.player.id, player: x.player, name: x.player.name, sub: x.perf ? heroName(x.perf.heroId) : x.player.team?.name, value: <span style={{ color: metal[x.tier] }}>{show(x.value)}</span> }))} />
      {!u && <Muted>Nikt jeszcze go nie zdobył</Muted>}
    </div>
  );
  return (
    <div className={s.phone ? 'flex flex-col gap-8' : 'flex-1 min-h-0 flex gap-12 pt-3'}>
      {s.phone && detail}
      <ul className="relative shrink-0" style={{ width: W, height: H0 }}>
        {list.map((x, i) => { const p = spots[i]; const name = 20; const d = Math.max(s.phone ? 44 : 60, p.r * 2 - name - 6); const best = x.unlocks[0]; return (
          <li key={x.a.id} className="absolute ov-pop" style={{ left: p.x - Math.max(d, 100) / 2, top: p.y - (d + name) / 2, width: Math.max(d, 100), ['--i' as string]: i / 2 }}>
            <button type="button" aria-pressed={x === a} onClick={() => setId(x.a.id)} onMouseEnter={() => !s.phone && setId(x.a.id)} className="sx-float w-full flex flex-col items-center outline-none focus-visible:outline-2" style={{ ['--t' as string]: `${5 + (i % 5)}s`, ['--f' as string]: i % 2 ? 1 : -1, animationDelay: `${-(i * 1.3) % 7}s` }}>
              <span className="grid place-items-center rounded-full transition-transform duration-200" style={{ transform: x === a ? 'scale(1.09)' : undefined, background: x === a ? 'radial-gradient(closest-side, var(--accent-wash) 80%, transparent)' : undefined }}><RingOf a={x} d={d}>{best ? <Face p={best.player} size={d * 0.76} /> : <Muted>–</Muted>}</RingOf></span>
              <span className="block w-full mt-1 text-center"><Big text={x.a.name} max={14} min={9} style={{ color: x === a ? 'var(--mark)' : 'var(--ink)' }} /></span>
            </button>
          </li>); })}
      </ul>
      {!s.phone && <div className="flex-1 min-w-0">{detail}</div>}
    </div>
  );
}

/** 3: who has what: the collectors down the side, the achievements across, a medal where they meet. */
export function OsiagnieciaKolekcjonerzy() {
  return <Page>{(s, hub) => <Medals s={s} states={computeAchievements(hub.model)} />}</Page>;
}
function Medals({ s, states }: { s: import('./parts').S; states: AchievementState[] }) {
  const at = usePlaces();
  const metal = useMetal();
  const [col, setCol] = useState<number | null>(null);
  const rank = useMemo(() => collectorRanking(states), [states]);
  const head = s.phone ? 128 : 136;
  const row = s.phone ? 44 : 42;
  const p = usePager(rank, s.phone ? 12 : Math.max(5, Math.floor((s.h - head - 60) / row)));
  const tier = (pl: PlayerX, a: AchievementState) => a.unlocks.find((u) => u.player.id === pl.id);
  return (
    <div className={s.phone ? 'overflow-x-auto' : 'flex-1 min-h-0 pt-2'}>
      <div style={{ minWidth: s.phone ? 860 : undefined }}>
        <div className="grid items-end" style={{ gridTemplateColumns: `220px repeat(${states.length}, minmax(0, 1fr)) 62px`, height: head }} onMouseLeave={() => setCol(null)}>
          <span className="pb-2 pr-6 self-end">{col !== null ? <><Big text={states[col].a.name} max={19} min={11} /><Muted className="block text-[13px] leading-tight">{achievementText(states[col].a, topTier(states[col]))}</Muted></> : <Muted>Brąz, srebro i złoto</Muted>}</span>
          {states.map((a, i) => <span key={a.a.id} onMouseEnter={() => setCol(i)} className="h-full flex items-end pb-2 cursor-default" style={{ color: col === i ? 'var(--mark)' : 'var(--ink-muted)' }}><span className="block text-[13px] whitespace-nowrap origin-bottom-left" style={{ transform: 'translateX(18px) rotate(-52deg)' }}>{a.a.name}</span></span>)}
          <span className="text-right pb-2 text-[13px]" style={MUTED}>punkty</span>
        </div>
        <ol style={{ borderTop: '1px solid var(--line-strong)' }}>
          {p.rows.map((r, k) => (
            <li key={r.player.id} className="sx-li grid items-center" style={{ height: row, gridTemplateColumns: `220px repeat(${states.length}, minmax(0, 1fr)) 62px` }}>
              <To to={at.player(r.player)} className="sx-row pr-4"><span className="w-5 text-right" style={MUTED}>{p.from + k + 1}</span><Face p={r.player} size={30} /><span className="flex-1 min-w-0"><Big text={r.player.name} max={16} min={9} className="ov-name" style={{ color: 'var(--ink)' }} /></span></To>
              {states.map((a, i) => { const u = tier(r.player, a); return <span key={a.a.id} onMouseEnter={() => setCol(i)} title={u ? `${a.a.name}: ${Math.round(u.value)}` : a.a.name} className="h-full grid place-items-center relative" style={{ background: col === i ? 'var(--wash)' : undefined }}><span className="rounded-full" style={u ? { width: 12 + u.tier * 4, height: 12 + u.tier * 4, background: metal[u.tier] } : { width: 4, height: 4, background: 'var(--line-strong)' }} /></span>; })}
              <span className="text-right font-logik-extended-bold tabular-nums text-[19px]" style={p.from + k === 0 ? MARK : undefined}>{r.points}</span>
            </li>
          ))}
        </ol>
        {p.pager}
      </div>
    </div>
  );
}
export { topHeroOfTeam };
