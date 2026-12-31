'use client';

// Dossier, Giełda, Lista tierów, Bliźniacy and Wyścig: two new versions of each (WP-98).

import { Pause, Play } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import type { Model, Perf, PlayerX } from '@/features/stats/domain/model';
import { opponentOf, pctRank, rankPlayers } from '@/features/stats/domain/rank';
import { fmtDay, profiles, qualified, ROLES, SUBJECTS } from '@/features/stats/domain/season';
import { ATTR_COLOR, heroAttr } from '@/features/stats/domain/heroes';
import { HeroWide } from '../../pieces/basics';
import { apart, Big, Crest, Face, H, HeroIcon, heroName, line, MARK, metric, type MetricKey, Muted, MUTED, Num, Page, pct, PersonPick, ROLE_ITEMS, ROLE_LABEL, Rows, type Hub, type S, showAvg, Stand, To, topHero, usePager, usePerson, usePlaces, useTeamColor, Versus, wins, Words } from './parts';
import { mist } from '../../mist';

const scoredOf = (p: PlayerX) => p.perfs.filter((x) => Number.isFinite(x.score));
const KDA = (p: Perf) => `${p.kills}/${p.deaths}/${p.assists}`;

// -- Dossier ---------------------------------------------------------------------------------------------------

const SHOWN: MetricKey[] = ['score', 'kda', 'kp', 'gpm', 'heroDamage', 'lastHits', 'wards', 'towerDamage'];
function standing(hub: Hub, p: PlayerX) {
  const peers = hub.model.players.filter((x) => x.role === p.role && x.games >= Math.min(hub.model.minGames, p.games));
  return SHOWN.flatMap((k) => { const v = p.agg[k].avg; if (v == null) return []; const pool = peers.map((x) => x.agg[k].avg).filter((x): x is number => x != null); return [{ k, v, share: pctRank(pool, v), place: pool.filter((x) => x > v).length + 1, of: pool.length }]; });
}

/** 2: the player as a poster: name, hero and numbers against others of the position. */
export function DossierPlakat() { return <Page>{(s, hub) => <Poster s={s} hub={hub} />}</Page>; }
function Poster({ s, hub }: { s: S; hub: Hub }) {
  const [p, pick] = usePerson();
  if (!p) return null;
  const st = standing(hub, p).slice(0, s.phone ? 8 : 2 * Math.max(2, Math.min(4, Math.floor((s.h - 480) / 42))));
  const games = [...p.perfs].sort((a, b) => b.game.start - a.game.start);
  return (
    <>
      <div className="pt-3"><PersonPick p={p} pick={pick} phone={s.phone} /></div>
      <div key={p.id} className={s.phone ? 'mt-4' : 'relative flex-1 min-h-0'}>
        <span className={s.phone ? 'block' : 'absolute right-0 top-0'} style={s.phone ? undefined : { width: '44%', bottom: s.low ? 96 : 116 }}><Stand heroId={topHero(p)} w="100%" h={s.phone ? 280 : '100%'} big /></span>
        <div className={s.phone ? 'relative mt-4' : 'relative h-full flex flex-col'} style={{ width: s.phone ? '100%' : '56%' }}>
          <div className={s.phone ? '' : 'flex-1 min-h-0 flex flex-col justify-center'}>
            <div className="flex items-center gap-5"><Face p={p} size={s.phone ? 72 : 112} /><span className="flex-1 min-w-0"><Big text={p.name} max={s.phone ? 40 : Math.min(84, s.h * 0.11)} min={18} /><span className="flex items-center gap-2 text-[16px]"><Crest x={p.team} size={24} />{[p.team?.name, p.role && ROLE_LABEL[p.role]].filter(Boolean).join(', ')}</span></span></div>
            <div className="mt-5 flex gap-10"><Num v={p.agg.score.avg?.toFixed(1) ?? '–'} label="pkt na grę" max={s.phone ? 40 : 60} style={MARK} /><Num v={wins(p.wins, p.losses)} label="gry" max={s.phone ? 40 : 60} /><Num v={p.heroes.length} label="bohaterów" max={s.phone ? 40 : 60} /></div>
            <ul className={s.phone ? 'mt-6' : 'mt-5 grid grid-cols-2 gap-x-10 pr-10'}>{st.map((x) => <li key={x.k} className="relative flex items-baseline gap-3 py-2" style={{ borderBottom: '1px solid var(--line)' }}><span className="flex-1">{metric(x.k).label}</span><b className="font-logik-extended-bold tabular-nums text-[18px]">{showAvg(x.k, x.v)}</b><span className="w-16 text-right text-[13px] tabular-nums" style={x.place <= 3 ? MARK : MUTED}>{x.place}. z {x.of}</span><span aria-hidden className="sx-bar" style={{ width: `${Math.max(3, x.share * 100)}%` }} /></li>)}</ul>
          </div>
        </div>
        <div className={s.phone ? 'mt-8 sx-words sx-scroll' : 'absolute inset-x-0 bottom-2 flex'} style={{ borderTop: '1px solid var(--line-strong)' }}><Games list={games} n={s.phone ? 12 : Math.max(6, Math.floor(s.w / 150))} h={s.low ? 86 : 104} /></div>
      </div>
    </>
  );
}
function Games({ list, n, h }: { list: Perf[]; n: number; h: number }) {
  const at = usePlaces();
  return <>{list.slice(0, n).map((g) => <To key={g.idx} to={at.match(g.game.matchId)} className="block min-w-[112px] pt-2 pr-3" style={{ flex: '1 1 0', maxWidth: 190, height: h }}><HeroWide heroId={g.heroId} width="100%" style={{ height: h - 58, aspectRatio: 'auto', borderTop: `3px solid ${g.win ? 'var(--win)' : 'var(--loss)'}` }} /><span className="flex justify-between mt-1 tabular-nums"><b>{KDA(g)}</b>{Number.isFinite(g.score) && <Muted>{g.score.toFixed(1)}</Muted>}</span><span className="block text-[13px]"><Big text={opponentOf(g)?.name ?? ''} max={13} min={8} style={{ ...MUTED, fontFamily: 'inherit', fontWeight: 400 }} /></span></To>)}</>;
}

/** 3: the season game by game: a column for each, its hero under it, the pool of heroes beside. */
export function DossierSezon() { return <Page>{(s, hub) => <Season s={s} hub={hub} />}</Page>; }
function Season({ s, hub }: { s: S; hub: Hub }) {
  const at = usePlaces();
  const [p, pick] = usePerson();
  const [key, setKey] = useState<MetricKey>('score');
  if (!p) return null;
  const m = metric(key);
  const games = p.perfs.filter((g) => Number.isFinite(m.get(g))).slice(s.phone ? -8 : -18);
  const max = Math.max(1e-6, ...games.map((g) => m.get(g)));
  const avg = p.agg[key].avg ?? 0;
  const H0 = s.phone ? 260 : s.h - (s.w < 1450 ? 350 : 300);
  // The first rounds: a few games, so each stands with its hero.
  const few = !s.phone && games.length <= 4;
  const room = few ? H0 * 0.5 : H0 - 34;
  return (
    <>
      <div className="pt-3"><PersonPick p={p} pick={pick} phone={s.phone} /></div>
      <div key={p.id} className={s.phone ? 'mt-4 flex flex-col gap-8' : 'flex-1 min-h-0 grid gap-x-12 pt-4 pb-3'} style={s.phone ? undefined : { gridTemplateColumns: 'minmax(0, 1fr) 27%' }}>
        <div className="min-w-0 flex flex-col">
          <div className="flex items-end gap-5"><Face p={p} size={s.phone ? 60 : 84} /><span className="flex-1 min-w-0"><Big text={p.name} max={s.phone ? 32 : 52} min={16} /><Muted>{[p.team?.name, p.role && ROLE_LABEL[p.role]].filter(Boolean).join(', ')}</Muted></span><Num v={showAvg(key, avg)} label="średnio" max={s.phone ? 32 : 52} style={MARK} /></div>
          <Words className="mt-3" items={(['score', 'kills', 'deaths', 'assists', 'gpm', 'heroDamage', 'lastHits', 'wards'] as MetricKey[]).map((k) => [k, metric(k).label] as const)} on={key} pick={setKey} />
          <div className="relative flex items-end mt-6" style={{ height: H0 + 76, gap: s.phone ? 5 : 10 }}>
            <span className="absolute inset-x-0" style={{ bottom: 76 + (avg / max) * room, borderTop: '1px dashed var(--ink-muted)', opacity: few ? 0 : 1 }} />
            {games.map((g, i) => <To key={g.idx} to={at.match(g.game.matchId)} title={`${heroName(g.heroId)} przeciw ${opponentOf(g)?.name ?? '?'}, ${fmtDay(g.game.start)}, ${KDA(g)}`} className="relative flex flex-col justify-end min-w-0" style={{ flex: '1 1 0', maxWidth: few ? 300 : 96, height: '100%' }}>
              {few && <Stand heroId={g.heroId} w="100%" h={H0 * 0.42} wide={1.2} i={i * 2} />}
              <span className="text-center font-logik-extended-bold tabular-nums" style={{ fontSize: s.phone ? 12 : 17 }}>{key === 'score' ? g.score.toFixed(1) : m.fmt(m.get(g))}</span>
              <span className="ov-rise block mt-1" style={{ ['--i' as string]: i / 2, height: Math.max(3, (m.get(g) / max) * room), background: `linear-gradient(180deg, ${g.win ? 'var(--accent)' : 'var(--ink-muted)'}, color-mix(in srgb, ${g.win ? 'var(--accent)' : 'var(--ink-muted)'} 45%, transparent))` }} />
              <span className="flex flex-col items-center pt-2" style={{ height: 76 }}><HeroIcon heroId={g.heroId} size={s.phone ? 26 : 36} /><Muted className="text-[12px] mt-1 whitespace-nowrap">{g.win ? 'wygrana' : 'porażka'}</Muted></span>
            </To>)}
          </div>
        </div>
        <div className="min-w-0 flex flex-col"><Stand heroId={topHero(p)} w="100%" h={s.phone ? 220 : s.h * 0.34} big /><H className="mt-5">Bohaterowie</H><Rows h={42} rows={p.heroes.filter((x) => x.heroId).slice(0, s.phone ? 5 : Math.max(3, Math.floor((s.h * 0.66 - 170) / 42))).map((x) => ({ id: String(x.heroId), hero: x.heroId, name: heroName(x.heroId), value: wins(x.wins, x.games - x.wins), bar: x.games / p.games }))} /></div>
      </div>
    </>
  );
}

// -- Giełda --------------------------------------------------------------------------------------------------------

interface Stock { p: PlayerX; prices: number[]; games: Perf[]; now: number; change: number }
/** The price is the player's form: each game moves it 35% of the way to that game's points. */
function stocksOf(model: Model): Stock[] {
  return model.players.flatMap((p) => {
    const games = scoredOf(p);
    if (games.length < 2) return [];
    let v = games[0].score;
    const prices = games.map((g, i) => (i ? (v += 0.35 * (g.score - v)) : v));
    const was = prices[Math.max(0, prices.length - 4)];
    return [{ p, prices, games, now: v, change: was > 0.5 ? (v - was) / was : 0 }];
  }).sort((a, b) => b.now - a.now);
}
const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(0)}%`;
const upDown = (v: number) => ({ color: v >= 0 ? 'var(--win)' : 'var(--loss)' });
const Spark = ({ v, w, h, c }: { v: number[]; w: number; h: number; c: string }) => { const [lo, hi] = [Math.min(...v), Math.max(...v)]; return <svg aria-hidden width={w} height={h} className="shrink-0 overflow-visible"><path d={line(v.map((x, i) => [(i / Math.max(1, v.length - 1)) * w, h - 2 - ((x - lo) / Math.max(1e-6, hi - lo)) * (h - 4)] as const))} fill="none" stroke={c} strokeWidth={2} /></svg>; };

/** 2: one player's line across the page, the market's list beside it. */
export function GieldaNotowania() { return <Page>{(s, hub) => <Market s={s} hub={hub} />}</Page>; }
function Market({ s, hub }: { s: S; hub: Hub }) {
  const at = usePlaces();
  const all = useMemo(() => stocksOf(hub.model), [hub]);
  const [id, setId] = useState('');
  const [sort, setSort] = useState<'now' | 'up' | 'down'>('now');
  const list = useMemo(() => [...all].sort((a, b) => (sort === 'now' ? b.now - a.now : sort === 'up' ? b.change - a.change : a.change - b.change)), [all, sort]);
  const row = 42;
  const pg = usePager(list, s.phone ? 10 : Math.max(6, Math.floor((s.h - 96) / row)), sort);
  const x = all.find((q) => q.p.id === id) ?? list[0];
  if (!x) return null;
  const W = s.phone ? s.w : s.w * 0.62;
  const Hh = s.phone ? 280 : s.h - 218;
  const vals = [...x.prices, ...x.games.map((g) => g.score)];
  const [lo, hi] = [Math.min(...vals) * 0.92, Math.max(...vals) * 1.04];
  const px = (i: number) => 40 + (i / Math.max(1, x.prices.length - 1)) * (W - 100);
  const py = (v: number) => Hh - 44 - ((v - lo) / (hi - lo)) * (Hh - 74);
  const path = line(x.prices.map((v, i) => [px(i), py(v)] as const));
  return (
    <div className={s.phone ? 'flex flex-col gap-8' : 'flex-1 min-h-0 flex gap-12 pt-4'}>
      <div key={x.p.id} style={{ width: W }} className="shrink-0">
        <To to={at.player(x.p)} className="flex items-end gap-5"><Face p={x.p} size={s.phone ? 64 : 100} /><span className="flex-1 min-w-0"><Big text={x.p.name} max={s.phone ? 30 : 48} min={16} className="ov-name" /><Muted>{x.p.team?.name}</Muted></span><span className="text-right"><span className="block font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: s.phone ? 38 : 64 }}>{x.now.toFixed(1)}</span><b style={upDown(x.change)}>{signed(x.change)}</b> <Muted>w 3 grach</Muted></span></To>
        <svg width={W} height={Hh} className="mt-5 overflow-visible"><defs><linearGradient id="sx-g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".42" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
          {[0.25, 0.5, 0.75].map((k) => { const v = lo + (hi - lo) * k; return <g key={k}><line x1={0} x2={W} y1={py(v)} y2={py(v)} stroke="var(--line)" /><text x={0} y={py(v) - 5} fontSize={12} fill="var(--ink-muted)">{v.toFixed(0)}</text></g>; })}
          <path d={`${path}L${px(x.prices.length - 1)} ${Hh - 44}L${px(0)} ${Hh - 44}Z`} fill="url(#sx-g)" className="ov-fade" /><path d={path} fill="none" stroke="var(--mark)" strokeWidth={4} strokeLinecap="round" />
          {x.games.map((g, i) => <g key={g.idx}><line x1={px(i)} x2={px(i)} y1={py(x.prices[i])} y2={py(g.score)} stroke="var(--ink-muted)" strokeDasharray="2 4" /><circle cx={px(i)} cy={py(g.score)} r={5} fill={g.win ? 'var(--win)' : 'var(--loss)'}><title>{`${heroName(g.heroId)}: ${g.score.toFixed(1)} pkt`}</title></circle></g>)}
        </svg>
        <div className="relative h-8 -mt-10">{x.games.map((g, i) => <span key={g.idx} title={heroName(g.heroId)} className="absolute" style={{ left: px(i) - 14 }}><HeroIcon heroId={g.heroId} size={Math.min(28, (W - 100) / x.games.length - 2)} /></span>)}</div>
      </div>
      <div className="flex-1 min-w-0 flex flex-col">
        <Words items={[['now', 'Najdrożsi'], ['up', 'Rosną'], ['down', 'Spadają']] as const} on={sort} pick={setSort} />
        <ol className="mt-2">{pg.rows.map((q) => <li key={q.p.id} className="sx-li" data-on={q === x ? '' : undefined} style={{ height: row }}><button type="button" className="sx-row" onClick={() => mist(() => setId(q.p.id))}><Face p={q.p} size={32} /><span className="flex-1 min-w-0"><Big text={q.p.name} max={16} min={9} style={{ color: 'var(--ink)' }} /></span><Spark v={q.prices} w={56} h={20} c={q.change >= 0 ? 'var(--win)' : 'var(--loss)'} /><span className="w-11 text-right tabular-nums" style={upDown(q.change)}>{signed(q.change)}</span><b className="w-12 text-right font-logik-extended-bold tabular-nums text-[17px]">{q.now.toFixed(1)}</b></button></li>)}</ol>
        {pg.pager}
      </div>
    </div>
  );
}

/** Tiles whose areas follow the values, row by row, as square as they can be. */
function treemap<T>(items: { v: number; x: T }[], X: number, Y: number, W: number, Hh: number): { x: T; l: number; t: number; w: number; h: number }[] {
  const out: { x: T; l: number; t: number; w: number; h: number }[] = [];
  let list = [...items].sort((a, b) => b.v - a.v);
  let [l, t, w, h] = [X, Y, W, Hh];
  while (list.length && w > 1 && h > 1) {
    const total = list.reduce((a, b) => a + b.v, 0);
    const scale = (w * h) / total;
    const short = Math.min(w, h);
    let n = 1;
    const worst = (k: number) => { const sum = list.slice(0, k).reduce((a, b) => a + b.v, 0) * scale; const thick = sum / short; return Math.max(...list.slice(0, k).map((i) => { const side = (i.v * scale) / thick; return Math.max(side / thick, thick / side); })); };
    while (n < list.length && worst(n + 1) <= worst(n)) n++;
    const sum = list.slice(0, n).reduce((a, b) => a + b.v, 0) * scale;
    const thick = sum / short;
    let at = 0;
    for (const i of list.slice(0, n)) { const side = (i.v * scale) / thick; out.push(w >= h ? { x: i.x, l, t: t + at, w: thick, h: side } : { x: i.x, l: l + at, t, w: side, h: thick }); at += side; }
    if (w >= h) { l += thick; w -= thick; } else { t += thick; h -= thick; }
    list = list.slice(n);
  }
  return out;
}

/** 3: the market's map: size is the price, colour the last three games. */
export function GieldaMapa() { return <Page>{(s, hub) => <Heat s={s} hub={hub} />}</Page>; }
function Heat({ s, hub }: { s: S; hub: Hub }) {
  const at = usePlaces();
  const [role, setRole] = useState('');
  const all = useMemo(() => stocksOf(hub.model).filter((x) => !role || x.p.role === role), [hub, role]);
  const Hh = s.phone ? 720 : s.h - 64;
  const groups = role ? [role] : [...ROLES];
  const gw = s.phone ? s.w : (s.w - 14 * (groups.length - 1)) / groups.length;
  return (
    <>
      <div className="pt-3 flex flex-wrap justify-between gap-x-8"><Words items={ROLE_ITEMS} on={role} pick={setRole} /><Muted className="py-1.5">Większe pole to lepsza forma, kolor to ostatnie 3 gry</Muted></div>
      <div className={s.phone ? 'flex flex-col gap-8 mt-3' : 'flex gap-[14px] mt-2'}>
        {groups.map((g) => { const list = all.filter((x) => x.p.role === g).slice(0, role ? 60 : 16); const top = s.phone ? 300 : Hh - 26; return (
          <section key={g} style={{ width: gw }}><H className="h-[26px]">{ROLE_LABEL[g]}</H><div className="relative" style={{ height: top }}>
            {treemap(list.map((x) => ({ v: Math.max(1, x.now) ** 1.7, x })), 0, 0, gw, top).map(({ x, l, t, w, h }) => { const k = Math.min(1, Math.abs(x.change) / 0.4); const c = x.change >= 0 ? 'var(--win)' : 'var(--loss)'; const big = w > 92 && h > 96; return (
              <To key={x.p.id} to={at.player(x.p)} title={`${x.p.name}: ${x.now.toFixed(1)}, ${signed(x.change)}`} className="ov-fade absolute overflow-hidden text-white flex flex-col items-center justify-center text-center transition-[filter] hover:brightness-125" style={{ left: l, top: t, width: w - 3, height: h - 3, padding: 4, background: `color-mix(in srgb, ${c} ${Math.round(18 + k * 52)}%, #17171d)` }}>
                {big && <Face p={x.p} size={Math.min(56, h * 0.34)} />}
                <Big text={x.p.name} max={big ? 19 : 14} min={7} style={{ color: '#fff' }} className="ov-name mt-1" />
                {h > 42 && <span className="tabular-nums text-[13px]"><b>{x.now.toFixed(1)}</b> {w > 84 && signed(x.change)}</span>}
              </To>); })}
          </div></section>); })}
      </div>
    </>
  );
}

// -- Lista tierów ------------------------------------------------------------------------------------------------------

const TIERS = ['S', 'A', 'B', 'C', 'D'] as const;
const CUT = [0.92, 0.75, 0.5, 0.25];
interface Tiered { id: string; name: string; tier: number; hero?: number; player?: PlayerX }
function tiersOf(model: Model, kind: 'heroes' | 'players'): Tiered[] {
  const put = <T,>(list: T[], v: (x: T) => number, make: (x: T) => Omit<Tiered, 'tier'>) => { const all = list.map(v); return [...list].sort((a, b) => v(b) - v(a)).map((x) => { const r = pctRank(all, v(x)); const i = CUT.findIndex((c) => r >= c); return { ...make(x), tier: i < 0 ? 4 : i }; }); };
  if (kind === 'players') return put(qualified(model), (p) => p.agg.score.avg ?? 0, (p) => ({ id: p.id, name: p.name, player: p, hero: topHero(p) }));
  const hs = model.heroes.filter((h) => h.contest >= 3);
  const most = Math.max(1, ...hs.map((h) => h.contest));
  return put(hs, (h) => 0.6 * ((h.wins + 3) / (h.picks + 6)) + 0.24 * (h.contest / most), (h) => ({ id: String(h.heroId), name: heroName(h.heroId), hero: h.heroId }));
}
const TIER_KIND = [['heroes', 'Bohaterowie'], ['players', 'Gracze']] as const;

/** 2: the best tier stands whole on the page; the rest on open shelves under it. */
export function TieryPolki() {
  const at = usePlaces();
  const [kind, setKind] = useState<'heroes' | 'players'>('heroes');
  return (
    <Page>{(s, hub) => {
      const list = tiersOf(hub.model, kind);
      const best = list.filter((x) => x.tier === 0).slice(0, s.phone ? 4 : 9);
      const stage = s.phone ? 150 : s.h * 0.42;
      const shelf = s.phone ? 0 : (s.h - stage - 116) / 4;
      return (
        <>
          <Words items={TIER_KIND} on={kind} pick={setKind} className="pt-3" />
          <div className="flex items-end gap-6 pb-3 mt-1" style={{ borderBottom: '2px solid var(--accent)' }}>
            <span className="font-logik-extended-bold leading-none shrink-0" style={{ ...MARK, fontSize: s.phone ? 64 : 150, width: s.phone ? 48 : 130 }}>S</span>
            <div className="flex-1 min-w-0 flex">{best.map((x, i) => <To key={x.id} to={x.player ? at.player(x.player) : undefined} className="block min-w-0 text-center" style={{ flex: '1 1 0' }}><Stand heroId={x.hero ?? 0} w="100%" h={stage - 40} wide={1.25} i={i} /><span className="flex items-center justify-center gap-2 mt-3 px-1">{x.player && !s.phone && <Face p={x.player} size={28} />}<span className="min-w-0 flex-1"><Big text={x.name} max={17} min={8} className="ov-name" /></span></span></To>)}</div>
          </div>
          {TIERS.slice(1).map((letter, k) => { const own = list.filter((x) => x.tier === k + 1); const room = s.w - 110; const base = kind === 'players' ? 1 : 1.78; let h = s.phone ? 38 : Math.min(shelf - 14, 64); if (!s.phone) while (h > 22 && Math.ceil((own.length * (h * base + 8)) / room) * (h + 6) > shelf - 8) h -= 1; return (
            <div key={letter} className="flex items-center gap-6" style={{ minHeight: shelf || 60, borderBottom: '1px solid var(--line)', padding: s.phone ? '10px 0' : undefined }}><span className="font-logik-extended-bold text-[40px] leading-none shrink-0" style={{ width: s.phone ? 34 : 60, color: 'var(--ink-heading)' }}>{letter}</span><span className="flex flex-wrap" style={{ gap: '6px 8px' }}>{own.map((x) => x.player ? <To key={x.id} to={at.player(x.player)} title={x.name}><Face p={x.player} size={h} /></To> : <span key={x.id} title={x.name}><HeroWide heroId={x.hero ?? 0} width={h * 1.78} /></span>)}</span></div>); })}
        </>
      );
    }}</Page>
  );
}

/** 3: why a hero is in its tier: how often it is wanted against how often it wins. */
export function TieryMapa() { return <Page>{(s, hub) => <TierMap s={s} hub={hub} />}</Page>; }
function TierMap({ s, hub }: { s: S; hub: Hub }) {
  const [hot, setHot] = useState(0);
  const tier = useMemo(() => new Map(tiersOf(hub.model, 'heroes').map((x) => [Number(x.id), x.tier])), [hub]);
  const min = hub.model.games.length > 30 ? 4 : 2;
  const hs = hub.model.heroes.filter((h) => h.picks >= min);
  const W = s.phone ? s.w : s.w * 0.7;
  const Hh = s.phone ? 440 : s.h - 50;
  const most = Math.max(1, ...hs.map((h) => h.contestRate));
  const d = s.phone ? 26 : 40;
  const pts = useMemo(() => { const out = hs.map((h) => ({ h, x: 30 + Math.sqrt(h.contestRate / most) * (W - 80), y: Hh - 34 - h.wr * (Hh - 76) })); for (let k = 0; k < 60; k++) for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const dx = out[j].x - out[i].x || 0.1; const dy = out[j].y - out[i].y || 0.1; const r = Math.hypot(dx, dy); const need = d * 1.02 - r; if (need > 0) { out[i].x -= (dx / r) * need * 0.3; out[i].y -= (dy / r) * need * 0.3; out[j].x += (dx / r) * need * 0.3; out[j].y += (dy / r) * need * 0.3; } } for (const o of out) { o.x = Math.max(d / 2, Math.min(W - d / 2, o.x)); o.y = Math.max(d / 2, Math.min(Hh - d / 2, o.y)); } return out; }, [hs, most, W, Hh, d]);
  const h = hub.model.heroById.get(hot) ?? hs[0];
  if (!h) return null;
  const corner = (text: string, st: React.CSSProperties) => <span className="absolute text-[15px] font-bold" style={{ color: 'var(--ink-heading)', opacity: 0.75, ...st }}>{text}</span>;
  return (
    <div className={s.phone ? '' : 'flex-1 min-h-0 flex pt-4'}>
      <div className="relative shrink-0" style={{ width: W, height: Hh }}>
        <span className="absolute inset-x-0" style={{ top: Hh - 34 - 0.5 * (Hh - 76), borderTop: '1px solid var(--line-strong)' }} /><span className="absolute inset-y-0" style={{ left: 30 + Math.sqrt(0.4) * (W - 80), borderLeft: '1px solid var(--line-strong)' }} />
        {corner('Ukryte perełki', { left: 0, top: 0 })}{corner('Chcą ich wszyscy i wygrywają', { right: 0, top: 0 })}{corner('Rzadko i bez skutku', { left: 0, bottom: 0 })}{corner('Przeceniani', { right: 0, bottom: 0 })}
        {pts.map((q) => <button key={q.h.heroId} type="button" title={heroName(q.h.heroId)} onMouseEnter={() => setHot(q.h.heroId)} onClick={() => setHot(q.h.heroId)} className="absolute" style={{ left: q.x, top: q.y, transform: `translate(-50%, -50%) scale(${q.h === h ? 1.4 : 1})`, zIndex: q.h === h ? 4 : 1, transition: 'transform 140ms' }}><HeroIcon heroId={q.h.heroId} size={d - 4} /></button>)}
      </div>
      <div key={h.heroId} className={s.phone ? 'sx-fresh mt-8' : 'sx-fresh flex-1 min-w-0 pl-12 flex flex-col'}>
        <Stand heroId={h.heroId} w="100%" h={s.phone ? 240 : s.h * 0.55} big />
        <div className="mt-5 flex items-center gap-4"><span className="font-logik-extended-bold text-[56px] leading-none" style={MARK}>{TIERS[tier.get(h.heroId) ?? 4]}</span><span className="flex-1 min-w-0"><Big text={heroName(h.heroId)} max={34} min={15} /></span></div>
        <div className="mt-5 flex gap-8"><Num v={pct(h.wr)} label="wygranych" /><Num v={h.picks} label="picków" /><Num v={h.bans} label="banów" /></div>
      </div>
    </div>
  );
}

// -- Bliźniacy ---------------------------------------------------------------------------------------------------------------

type Prof = Record<string, number>;
const alike = (a: Prof, b: Prof) => 1 - Math.sqrt(SUBJECTS.reduce((q, x) => q + ((a[x.key] ?? 0.5) - (b[x.key] ?? 0.5)) ** 2, 0) / SUBJECTS.length);
function useTwins(hub: Hub) {
  const [chosen, pick] = usePerson();
  const prof = useMemo(() => profiles(hub.model, false), [hub]);
  const p = chosen && prof.has(chosen.id) ? chosen : hub.model.playerById.get([...prof.keys()][0]);
  const me = p && prof.get(p.id);
  const near = useMemo(() => (p && me ? [...prof].filter(([id]) => id !== p.id).flatMap(([id, r]) => { const q = hub.model.playerById.get(id); return q ? [{ q, r, s: alike(me, r) }] : []; }).sort((a, b) => b.s - a.s) : []), [p, me, prof, hub]);
  return { p, me, near, pick, prof };
}

/** 2: the two stand face to face, every trait measured between them. */
export function BlizniacyLustro() { return <Page>{(s, hub) => <Mirror s={s} hub={hub} />}</Page>; }
function Mirror({ s, hub }: { s: S; hub: Hub }) {
  const at = usePlaces();
  const { p, me, near, pick } = useTwins(hub);
  const [alt, setAlt] = useState('');
  if (!p || !me || !near.length) return null;
  const twin = near.find((x) => x.q.id === alt) ?? near[0];
  const far = near[near.length - 1];
  const stage = s.phone ? 200 : s.h - 262;
  const person = (q: PlayerX, right?: boolean) => <To to={at.player(q)} className="block min-w-0"><Stand heroId={topHero(q)} w="100%" h={stage} big className={right ? '[&_img]:-scale-x-100' : ''} /><span className="flex items-center gap-3 mt-4" style={{ flexDirection: right ? 'row-reverse' : 'row', textAlign: right ? 'right' : 'left' }}><Face p={q} size={s.phone ? 44 : 68} ring={right ? 'var(--b)' : 'var(--mark)'} /><span className="flex-1 min-w-0"><Big text={q.name} max={30} min={12} className="ov-name" /><Muted className="block">{[q.team?.name, q.role && ROLE_LABEL[q.role]].filter(Boolean).join(', ')}</Muted></span></span></To>;
  const mid = (
    <div className="flex flex-col justify-center">
      <span className="text-center"><span className="font-logik-extended-bold leading-none" style={{ ...MARK, fontSize: s.phone ? 58 : 84 }}>{pct(twin.s)}</span><Muted className="block mb-4">wspólnego stylu</Muted></span>
      {SUBJECTS.map((x) => <div key={x.key} className="grid items-center gap-3 py-[5px]" style={{ gridTemplateColumns: '1fr 118px 1fr' }}><span className="flex justify-end h-[7px]"><span style={{ width: `${Math.max(3, me[x.key] * 100)}%`, background: 'var(--mark)', transition: 'width 300ms' }} /></span><span className="text-center text-[14px] leading-tight">{x.name}</span><span className="flex h-[7px]"><span style={{ width: `${Math.max(3, twin.r[x.key] * 100)}%`, background: 'var(--b)', transition: 'width 300ms' }} /></span></div>)}
    </div>
  );
  return (
    <>
      <div className="pt-3"><PersonPick p={p} pick={(id) => { setAlt(''); pick(id); }} phone={s.phone} /></div>
      <div key={`${p.id}${twin.q.id}`} className={s.phone ? 'mt-6 grid grid-cols-2 gap-4' : 'flex-1 min-h-0 grid gap-x-8 items-center'} style={s.phone ? undefined : { gridTemplateColumns: '1fr minmax(0, 1.1fr) 1fr' }}>{person(p)}{!s.phone && mid}{person(twin.q, true)}{s.phone && <div className="col-span-2">{mid}</div>}</div>
      <div className={s.phone ? 'mt-6' : 'flex items-center gap-8 py-3'} style={{ borderTop: '1px solid var(--line-strong)' }}>
        <div className="flex flex-wrap gap-x-7 flex-1">{near.slice(0, s.phone ? 4 : 6).map((x) => <button key={x.q.id} type="button" aria-pressed={x === twin} onClick={() => mist(() => setAlt(x.q.id))} className="flex items-center gap-2.5 min-h-[44px]"><Face p={x.q} size={34} ring={x === twin ? 'var(--b)' : undefined} /><span className="text-left"><b className="block leading-tight">{x.q.name}</b><Muted className="text-[13px]">{pct(x.s)}</Muted></span></button>)}</div>
        <button type="button" onClick={() => mist(() => setAlt(far.q.id))} className="flex items-center gap-2.5 min-h-[44px]"><Muted>Przeciwieństwo</Muted><Face p={far.q} size={34} ring={far === twin ? 'var(--b)' : undefined} /><b>{far.q.name}</b></button>
      </div>
    </>
  );
}

/** 3: everybody on one map of styles: the closer two stand, the more alike they play. */
export function BlizniacyMapa() { return <Page>{(s, hub) => <StyleMap s={s} hub={hub} />}</Page>; }
function StyleMap({ s, hub }: { s: S; hub: Hub }) {
  const { p, near, pick, prof } = useTwins(hub);
  const W = s.phone ? s.w : s.w * 0.72;
  const Hh = s.phone ? 460 : s.h - 34;
  const d = s.phone ? 26 : 40;
  const pts = useMemo(() => {
    const raw = [...prof].flatMap(([id, r]) => { const q = hub.model.playerById.get(id); return q ? [{ q, x: (r.gpm + r.xpm + r.towerDamage - r.wards * 1.5) / 3, y: (r.kda + r.deaths + r.kp - r.hdpm * 0.6) / 3 }] : []; });
    const sc = (k: 'x' | 'y') => { const v = raw.map((q) => q[k]); const [a, b] = [Math.min(...v), Math.max(...v)]; return (z: number) => (z - a) / Math.max(1e-6, b - a); };
    const [fx, fy] = [sc('x'), sc('y')];
    const out = raw.map((q) => ({ q: q.q, x: 40 + fx(q.x) * (W - 90), y: Hh - 50 - fy(q.y) * (Hh - 100) }));
    for (let k = 0; k < 60; k++) for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const dx = out[j].x - out[i].x || 0.1; const dy = out[j].y - out[i].y || 0.1; const r = Math.hypot(dx, dy); const need = d * 1.04 - r; if (need > 0) { out[i].x -= (dx / r) * need * 0.3; out[i].y -= (dy / r) * need * 0.3; out[j].x += (dx / r) * need * 0.3; out[j].y += (dy / r) * need * 0.3; } }
    return out;
  }, [prof, hub, W, Hh, d]);
  if (!p) return null;
  const me = pts.find((q) => q.q === p);
  const close = near.slice(0, 5);
  const label = (t: string, st: React.CSSProperties) => <span className="absolute font-bold" style={{ color: 'var(--ink-heading)', ...st }}>{t}</span>;
  return (
    <div className={s.phone ? '' : 'flex-1 min-h-0 flex pt-4'}>
      <div className="relative shrink-0" style={{ width: W, height: Hh }}>
        <span className="absolute inset-x-0 top-1/2" style={{ borderTop: '1px solid var(--line)' }} /><span className="absolute inset-y-0 left-1/2" style={{ borderLeft: '1px solid var(--line)' }} />
        {label('Wspierają', { left: 0, top: '50%', marginTop: 6 })}{label('Farmią', { right: 0, top: '50%', marginTop: 6 })}{label('Grają z drużyną', { left: '50%', top: 0, marginLeft: 10 })}{label('Szukają walki', { left: '50%', bottom: 0, marginLeft: 10 })}
        {me && <svg aria-hidden className="absolute inset-0" width={W} height={Hh}>{close.map((c, i) => { const q = pts.find((z) => z.q === c.q); return q && <line key={c.q.id} className="ov-fade" x1={me.x} y1={me.y} x2={q.x} y2={q.y} stroke="var(--b)" strokeWidth={i ? 2 : 5} />; })}</svg>}
        {pts.map((q) => { const on = q.q === p; const nearBy = close.some((c) => c.q === q.q); return <button key={q.q.id} type="button" title={q.q.name} onClick={() => mist(() => pick(q.q.id))} className="absolute" style={{ left: q.x, top: q.y, transform: `translate(-50%, -50%) scale(${on ? 1.7 : nearBy ? 1.15 : 1})`, opacity: on || nearBy ? 1 : 0.5, zIndex: on ? 5 : nearBy ? 4 : 1, transition: 'transform 200ms, opacity 200ms' }}><Face p={q.q} size={d - 4} ring={on ? 'var(--mark)' : nearBy ? 'var(--b)' : undefined} /></button>; })}
      </div>
      <div key={p.id} className={s.phone ? 'mt-8' : 'flex-1 min-w-0 pl-12 flex flex-col justify-end pb-4'}>
        <Stand heroId={topHero(p)} w="100%" h={s.phone ? 200 : s.h * 0.4} big /><span className="block mt-4"><Big text={p.name} max={38} min={15} /></span><Muted>gra najbardziej jak</Muted>
        <Rows className="mt-2" h={46} pick={pick} rows={close.map((c) => ({ id: c.q.id, player: c.q, name: c.q.name, sub: c.q.team?.name, value: pct(c.s) }))} />
      </div>
    </div>
  );
}

// -- Wyścig -----------------------------------------------------------------------------------------------------------------------

const RACE: MetricKey[] = ['score', 'kills', 'assists', 'heroDamage', 'lastHits', 'wards'];
interface Lane { p: PlayerX; sums: number[] }
function lanesOf(hub: Hub, key: MetricKey): Lane[] {
  const m = metric(key);
  return hub.model.players.map((p) => { let t = 0; return { p, sums: [0, ...hub.slices.map((sl) => (t += sl.perfs.filter((q) => q.pid === p.id && Number.isFinite(m.get(q))).reduce((a, q) => a + m.get(q), 0)))] }; });
}

/** 2: a track: every face runs its own lane as the rounds pass. */
export function WyscigTor() { return <Page>{(s, hub) => <Track s={s} hub={hub} />}</Page>; }
function Track({ s, hub }: { s: S; hub: Hub }) {
  const at = usePlaces();
  const color = useTeamColor();
  const [key, setKey] = useState<MetricKey>('score');
  const lanes = useMemo(() => lanesOf(hub, key), [hub, key]);
  const N = hub.slices.length;
  const [t, setT] = useState(N);
  const [run, setRun] = useState(false);
  useEffect(() => { if (!run) return; if (t >= N) { setRun(false); return; } const id = window.setTimeout(() => setT(t + 1), 1100); return () => window.clearTimeout(id); }, [run, t, N]);
  const n = s.phone ? 9 : s.low ? 8 : 10;
  const order = [...lanes].sort((a, b) => b.sums[t] - a.sums[t] || b.sums[N] - a.sums[N]);
  const max = Math.max(1, order[0].sums[t]);
  const lane = s.phone ? 56 : (s.h - 126) / n;
  const face = Math.min(lane - 12, 60);
  return (
    <>
      <Words items={RACE.map((k) => [k, metric(k).label] as const)} on={key} pick={setKey} className="pt-3" />
      <div className="relative mt-2" style={{ height: lane * n }}>
        {order.map((l, i) => { const share = l.sums[t] / max; const room = s.w - (s.phone ? 74 : 250) - face; const x = Math.max(0, share) * room; return (
          <To key={l.p.id} to={at.player(l.p)} className="absolute inset-x-0 block" style={{ top: 0, height: lane, transform: `translateY(${Math.min(i, n) * lane}px)`, opacity: i < n ? 1 : 0, pointerEvents: i < n ? undefined : 'none', transition: 'transform 900ms cubic-bezier(.3,.7,.2,1), opacity 400ms' }}>
            <span className="absolute inset-x-0 bottom-0 h-px" style={{ background: 'var(--line)' }} />
            <span className="absolute bottom-0 left-0 h-[4px] origin-left" style={{ width: room, transform: `scaleX(${share})`, background: color(l.p.team?.id), transition: 'transform 900ms cubic-bezier(.3,.7,.2,1)' }} />
            <span className="absolute left-0 bottom-0 flex items-center gap-3" style={{ height: lane, transform: `translateX(${x}px)`, transition: 'transform 900ms cubic-bezier(.3,.7,.2,1)' }}><Face p={l.p} size={face} ring={color(l.p.team?.id)} />{!s.phone && <span style={{ width: 128 }}><Big text={l.p.name} max={18} min={9} className="ov-name" /></span>}<b className="font-logik-extended-bold tabular-nums text-[20px]" style={i ? undefined : MARK}>{metric(key).key === 'score' ? l.sums[t].toFixed(0) : metric(key).fmt(l.sums[t])}</b></span>
          </To>); })}
      </div>
      <div className="flex items-center gap-5 mt-4"><button type="button" className="sx-btn" onClick={() => { if (!run && t >= N) setT(0); setRun(!run); }}>{run ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}{run ? 'Stop' : 'Start'}</button><Words className="sx-scroll min-w-0" items={hub.slices.map((sl, i) => [String(i + 1), sl.short] as const)} on={String(t)} pick={(v) => { setRun(false); setT(Number(v)); }} /></div>
    </>
  );
}

/** 3: places round by round: who climbed and who fell, in the teams' colours. */
export function WyscigMiejsca() { return <Page>{(s, hub) => <Bump s={s} hub={hub} />}</Page>; }
function Bump({ s, hub }: { s: S; hub: Hub }) {
  const at = usePlaces();
  const color = useTeamColor();
  const [key, setKey] = useState<MetricKey>('score');
  const [hot, setHot] = useState('');
  const N = hub.slices.length;
  const n = s.phone ? 10 : 12;
  const { top, place } = useMemo(() => { const lanes = lanesOf(hub, key); const place = new Map<string, number[]>(); for (let t = 1; t <= N; t++) [...lanes].sort((a, b) => b.sums[t] - a.sums[t]).forEach((l, i) => place.set(l.p.id, [...(place.get(l.p.id) ?? []), i])); return { top: [...lanes].sort((a, b) => b.sums[N] - a.sums[N]).slice(0, n), place }; }, [hub, key, N, n]);
  const row = s.phone ? 40 : (s.h - 92) / n;
  const [left, right] = [16, s.phone ? 128 : 290];
  const W = s.w;
  const x = (t: number) => (N < 2 ? left : left + (t / (N - 1)) * (W - left - right));
  const y = (i: number) => 26 + Math.min(i, n + 0.6) * row + row / 2;
  return (
    <>
      <Words items={RACE.map((k) => [k, metric(k).label] as const)} on={key} pick={setKey} className="pt-3" />
      <div className="relative mt-2" style={{ height: n * row + 30 }} onMouseLeave={() => setHot('')}>
        <svg aria-hidden width={W} height={n * row + 40} className="absolute inset-0"><defs><clipPath id="sx-bump"><rect x={0} y={20} width={W} height={n * row + 12} /></clipPath></defs>
          {hub.slices.map((sl, t) => (N < 10 || t % 2 === (N - 1) % 2) && <text key={sl.key} x={x(t)} y={13} textAnchor={t ? 'middle' : 'start'} fontSize={13} fill="var(--ink-muted)">{sl.short}</text>)}
          <g clipPath="url(#sx-bump)">{top.map((l, i) => <path key={l.p.id} className="ov-fade" d={line((place.get(l.p.id) ?? []).map((v, t) => [x(t), y(v)] as const)) + `L${W - right + 14} ${y(i)}`} fill="none" stroke={color(l.p.team?.id)} strokeWidth={hot === l.p.id ? 9 : i < 3 ? 6 : 4} strokeLinecap="round" opacity={hot && hot !== l.p.id ? 0.14 : 0.92} style={{ transition: 'opacity 150ms' }} />)}</g></svg>
        {top.map((l, i) => <To key={l.p.id} to={at.player(l.p)} onMouseEnter={() => setHot(l.p.id)} className="absolute flex items-center gap-3" style={{ left: W - right + 18, width: right - 18, top: y(i) - row / 2, height: row, opacity: hot && hot !== l.p.id ? 0.4 : 1 }}><Face p={l.p} size={Math.min(44, row - 6)} /><span className="flex-1 min-w-0"><Big text={l.p.name} max={i < 3 ? 21 : 17} min={8} className="ov-name" /></span>{!s.phone && <b className="font-logik-extended-bold tabular-nums text-[18px]" style={i ? undefined : MARK}>{key === 'score' ? l.sums[N].toFixed(0) : metric(key).fmt(l.sums[N])}</b>}</To>)}
      </div>
    </>
  );
}
export { apart, ATTR_COLOR, heroAttr, rankPlayers, Versus };
