'use client';

// Two new versions each of the three games that already exist: Dotadle, Kto to? and Wyżej czy niżej (WP-98).

import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { count } from '@/lib/plural';
import { getHeroData } from '@/lib/hero-mapping';
import type { Model, PlayerX } from '@/features/stats/domain/model';
import { topPerfs } from '@/features/stats/domain/rank';
import { POS_OF, qualified, ROLES } from '@/features/stats/domain/season';
import { useSeason } from '../../../context';
import { HeroWide } from '../../../pieces/basics';
import { Big, Crest, Face, H, HeroIcon, heroName, MARK, metric, type MetricKey, Muted, MUTED, Page, pct, ROLE_LABEL, Stand, topHero, wins, Words, type Hub, type S } from '../parts';
import { decksOf, Field, heroItem, heroOf, Hearts, one, Over, Pic, playerItem, rng, shuffle, teamItem, Top, useGame, useKeys, type Game, type Item, type Rnd } from './kit';

type P = { s: S; hub: Hub; g: Game };
const shell = (id: string, View: (p: P) => React.ReactNode) => function Shell() { const g = useGame(id); return <Page>{(s, hub) => <View key={g.seed} s={s} hub={hub} g={g} />}</Page>; };

// -- Dotadle: the comparing -------------------------------------------------------------------------------

type M = 'ok' | 'near' | 'no';
interface Cell { m: M; dir: number; text?: string; hero?: number; player?: PlayerX; crest?: Item }
type Kind = 'player' | 'hero' | 'team';
const KINDS = [['player', 'Gracz'], ['hero', 'Bohater'], ['team', 'Drużyna']] as const;
interface Puzzle { cols: string[]; pool: Item[]; all: Item[]; cells: (g: Item, t: Item) => Cell[] }
const num = (a: number, b: number, tol: number, text: string): Cell => ({ m: a === b ? 'ok' : Math.abs(a - b) <= tol ? 'near' : 'no', dir: Math.sign(b - a), text });
const same = (ok: boolean, near: boolean, rest: Partial<Cell>): Cell => ({ m: ok ? 'ok' : near ? 'near' : 'no', dir: 0, ...rest });
function puzzleOf(hub: Hub, kind: Kind): Puzzle {
  const { model } = hub;
  if (kind === 'player') return {
    cols: ['Drużyna', 'Pozycja', 'Gry', 'Wygrane', 'Punkty', 'Bohater'], pool: qualified(model).map(playerItem), all: model.players.filter((p) => p.games).map(playerItem),
    cells: ({ player: a }, { player: b }) => { const [x, y] = [a!, b!]; const [px, py] = [POS_OF[x.role ?? ''] ?? 0, POS_OF[y.role ?? ''] ?? 0]; const sc = (p: PlayerX) => Math.round((p.agg.score.avg ?? 0) * 10) / 10; return [
      same(x.team?.id === y.team?.id, false, { crest: x.team && teamItem(x.team) }), same(px === py, Math.abs(px - py) === 1, { text: ROLE_LABEL[x.role ?? ''] ?? '–' }), num(x.games, y.games, 2, String(x.games)),
      num(Math.round(x.wr * 100), Math.round(y.wr * 100), 5, pct(x.wr)), num(sc(x), sc(y), 1, sc(x).toFixed(1)), same(topHero(x) === topHero(y), y.heroes.slice(0, 3).some((h) => h.heroId === topHero(x)), { hero: topHero(x) })]; },
  };
  if (kind === 'hero') return {
    cols: ['Atrybut', 'Atak', 'Picki', 'Bany', 'Wygrane', 'Grał nim'], pool: model.heroes.filter((h) => h.picks > 1).map((h) => heroItem(h.heroId)), all: model.heroes.filter((h) => h.contest).map((h) => heroItem(h.heroId)),
    cells: (a, b) => { const [x, y] = [model.heroById.get(a.hero!)!, model.heroById.get(b.hero!)!]; const [dx, dy] = [getHeroData(a.hero!), getHeroData(b.hero!)]; const who = (h: typeof x) => [...h.players].sort((p, q) => q.games - p.games)[0]?.player; const [wx, wy] = [who(x), who(y)]; return [
      same(dx?.primary_attr === dy?.primary_attr, false, { text: { str: 'Siła', agi: 'Zręczność', int: 'Inteligencja', all: 'Uniwersalny' }[dx?.primary_attr ?? ''] ?? '–' }), same(dx?.attack_type === dy?.attack_type, false, { text: dx?.attack_type === 'Melee' ? 'Wręcz' : 'Z dystansu' }),
      num(x.picks, y.picks, 2, String(x.picks)), num(x.bans, y.bans, 2, String(x.bans)), num(Math.round(x.wr * 100), Math.round(y.wr * 100), 5, x.picks ? pct(x.wr) : '–'), same(!!wx && wx === wy, !!wx?.team && wx.team === wy?.team, { player: wx })]; },
  };
  const rank = new Map(hub.elo.map((e, i) => [e.team.id, i + 1]));
  const teams = model.teams.filter((t) => t.games.length);
  return {
    cols: ['Elo', 'Wygrane', 'Zabójstwa', 'Czas gry', 'Roshany', 'Bohater'], pool: teams.map(teamItem), all: teams.map(teamItem),
    cells: ({ team: a }, { team: b }) => { const [x, y] = [a!, b!]; const min = (t: typeof x) => Math.round(t.avg.duration / 60); const ros = (t: typeof x) => Math.round(t.avg.roshans * 10) / 10; const hx = x.heroPicks[0]?.heroId; return [
      num(rank.get(x.id) ?? 0, rank.get(y.id) ?? 0, 1, `${rank.get(x.id)}.`), num(x.wins, y.wins, 2, String(x.wins)), num(Math.round(x.avg.kills), Math.round(y.avg.kills), 2, x.avg.kills.toFixed(0)), num(min(x), min(y), 2, `${min(x)} min`), num(ros(x), ros(y), 0.2, ros(x).toFixed(1)),
      same(hx === y.heroPicks[0]?.heroId, y.heroPicks.slice(0, 3).some((h) => h.heroId === hx), { hero: hx })]; },
  };
}
const CLS: Record<M, string> = { ok: 'sx-ok', near: 'sx-near', no: '' };
function CellView({ c, h, i }: { c: Cell; h: number; i: number }) {
  return <span className={`sx-tile ov-pop flex items-center justify-center gap-1 px-1 font-bold tabular-nums ${CLS[c.m]}`} style={{ height: h, ['--i' as string]: i * 2, fontSize: h > 54 ? 20 : 15 }}>{c.crest ? <Crest x={c.crest.team} size={h * 0.62} /> : c.player ? <Face p={c.player} size={h * 0.66} /> : c.hero ? <HeroIcon heroId={c.hero} size={h * 0.66} /> : <span className="min-w-0" style={{ flex: '0 1 auto', maxWidth: '78%', width: (c.text ?? '').length > 5 ? '78%' : undefined }}>{(c.text ?? '').length > 5 ? <Big text={c.text!} max={h > 54 ? 16 : 13} min={7} style={{ color: 'inherit' }} className="text-center" /> : c.text}</span>}{c.dir > 0 ? <ChevronUp aria-label="więcej" className="w-5 h-5 shrink-0" /> : c.dir < 0 ? <ChevronDown aria-label="mniej" className="w-5 h-5 shrink-0" /> : null}</span>;
}
function CopyGrid({ rows, title }: { rows: Cell[][]; title: string }) {
  const season = useSeason();
  const [ok, setOk] = useState(false);
  return <button type="button" className="sx-quiet" onClick={async () => { try { await navigator.clipboard.writeText(`${title}, ${season.world.bundle.config.name}\n${rows.map((r) => r.map((c) => ({ ok: '🟩', near: '🟨', no: '⬛' })[c.m]).join('')).join('\n')}`); setOk(true); window.setTimeout(() => setOk(false), 1800); } catch { /* the clipboard is blocked */ } }}>{ok ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{ok ? 'Skopiowano' : 'Kopiuj wynik'}</button>;
}

/** 2: the guesses across the page; the answer stands beside as a shadow that lights up when found. */
export function DotadleArena() { const g = useGame('dotadle'); const [kind, setKind] = useState<Kind>('player'); return <Page>{(s, hub) => <Arena key={`${g.seed}${kind}`} s={s} hub={hub} g={g} kind={kind} setKind={setKind} />}</Page>; }
const TRIES = 8;
function Arena({ s, hub, g, kind, setKind }: P & { kind: Kind; setKind: (k: Kind) => void }) {
  const z = useMemo(() => puzzleOf(hub, kind), [hub, kind]);
  const target = useMemo(() => one(z.pool, rng(g.seed)), [z, g.seed]);
  const [log, setLog] = useState<string[]>([]);
  if (!target) return null;
  const won = log.includes(target.id);
  const over = won || log.length === TRIES;
  const item = (id: string) => z.all.find((x) => x.id === id)!;
  const rows = log.map((id) => z.cells(item(id), target));
  const h = s.phone ? 48 : Math.min(74, (s.h - 210) / TRIES - 8);
  const cols = s.phone ? `56px repeat(6, minmax(0, 1fr))` : `200px repeat(6, minmax(0, 1fr))`;
  const shadow = !over && log.length >= 5;
  return (
    <>
      <Top goal={{ player: 'Kto to?', hero: 'Jaki to bohater?', team: 'Która to drużyna?' }[kind]} stats={[['Próba', `${Math.min(TRIES, log.length + (over ? 0 : 1))}/${TRIES}`]]} again={g.again}><Words items={KINDS} on={kind} pick={setKind} /></Top>
      <div className={s.phone ? 'mt-4 flex flex-col gap-6' : 'flex-1 min-h-0 grid gap-x-12 mt-3'} style={s.phone ? undefined : { gridTemplateColumns: 'minmax(0, 1fr) 27%' }}>
        <div className="min-w-0">
          {!over && <Field items={z.all.filter((x) => !log.includes(x.id))} onPick={(id) => { setLog([...log, id]); if (id === target.id) g.submit(log.length + 1, true); }} placeholder={{ player: 'Nick gracza', hero: 'Nazwa bohatera', team: 'Nazwa drużyny' }[kind]} autoFocus={!s.phone} />}
          <div className="grid gap-2 mt-3 mb-2 text-center" style={{ gridTemplateColumns: cols }}><span />{z.cols.map((c) => <span key={c} style={MUTED} className="min-w-0">{s.phone ? <Big text={c} max={13} min={7} style={{ ...MUTED, fontFamily: 'inherit', fontWeight: 400 }} /> : c}</span>)}</div>
          {Array.from({ length: TRIES }, (_, i) => { const x = log[i] ? item(log[i]) : null; return <div key={i} className="grid gap-2 mb-2 items-center" style={{ gridTemplateColumns: cols, height: h }}>{x ? <><span className="flex items-center gap-3 min-w-0"><Pic x={x} size={Math.min(h - 6, 54)} />{!s.phone && <span className="flex-1 min-w-0"><Big text={x.name} max={18} min={9} /></span>}</span>{rows[i].map((c, k) => <CellView key={k} c={c} h={h} i={k} />)}</> : <span className="col-span-7 h-px" style={{ background: 'var(--line)' }} />}</div>; })}
        </div>
        <div className="min-w-0 flex flex-col justify-end pb-5">
          <Stand key={over ? 'x' : shadow ? 's' : 'q'} heroId={over || shadow ? heroOf(target) : 0} w="100%" h={s.phone ? 200 : s.h * 0.5} big style={{ filter: over ? undefined : 'brightness(0) opacity(.75)' }} />
          <div className="mt-6" style={{ minHeight: 130 }}>{over ? <Over title={target.name} sub={won ? `Trafione za ${log.length}. razem` : 'Tym razem się nie udało'} again={g.again} more={<CopyGrid rows={rows} title="Dotadle" />} />
            : <Muted className="text-[16px]">{shadow ? (kind === 'hero' ? 'To jego cień' : 'Cień najczęściej granego bohatera') : `Cień za ${count(5 - log.length, 'próbę', 'próby', 'prób')}`}</Muted>}</div>
        </div>
      </div>
    </>
  );
}

/** 3: a line-up of suspects: each guess crosses out everybody the clues rule out. */
export function DotadleDetektyw() { const g = useGame('dotadle-det'); const [kind, setKind] = useState<Kind>('player'); return <Page>{(s, hub) => <Suspects key={`${g.seed}${kind}`} s={s} hub={hub} g={g} kind={kind} setKind={setKind} />}</Page>; }
function Suspects({ s, hub, g, kind, setKind }: P & { kind: Kind; setKind: (k: Kind) => void }) {
  const max = kind === 'team' ? 3 : 5;
  const z = useMemo(() => puzzleOf(hub, kind), [hub, kind]);
  const target = useMemo(() => one(z.pool, rng(g.seed)), [z, g.seed]);
  const [log, setLog] = useState<string[]>([]);
  const all = useMemo(() => [...z.pool].sort((a, b) => a.name.localeCompare(b.name)), [z]);
  if (!target) return null;
  const sig = (a: Item, b: Item) => z.cells(a, b).map((c) => `${c.m}${c.dir}`).join();
  const asked = log.map((id) => all.find((x) => x.id === id)!);
  const alive = new Set(all.filter((x) => asked.every((q) => q.id !== x.id && sig(q, x) === sig(q, target))).map((x) => x.id));
  const won = log.includes(target.id);
  const over = won || log.length === max;
  const W = s.phone ? s.w : s.w * 0.62;
  const room = s.h - 100;
  let cell = s.phone ? s.w / 5 : 150;
  if (!s.phone) while (cell > 50 && Math.ceil(all.length / Math.floor(W / cell)) * (cell + 8) > room) cell -= 2;
  const last = asked[asked.length - 1];
  return (
    <>
      <Top goal="Wskaż podejrzanego, a tropy skreślą resztę" stats={[['Podejrzani', won ? 1 : alive.size], ['Próby', max - log.length]]} again={g.again}><Words items={KINDS} on={kind} pick={setKind} /></Top>
      <div className={s.phone ? 'mt-4 flex flex-col gap-8' : 'flex-1 min-h-0 flex gap-12 mt-5'}>
        <div className="flex flex-wrap content-start shrink-0" style={{ width: W }}>{all.map((x) => { const out = !alive.has(x.id) && !(won && x.id === target.id); return <button key={x.id} type="button" disabled={over || out} onClick={() => { setLog([...log, x.id]); if (x.id === target.id) g.submit(log.length + 1, true); }} className="flex flex-col items-center justify-start px-1 pt-1 outline-none hover:brightness-125 focus-visible:outline-2" style={{ width: cell, height: cell + 8, opacity: out ? 0.13 : 1, filter: out ? 'grayscale(1)' : undefined, transition: 'opacity 500ms' }}><Pic x={x} size={cell * 0.62} /><span className="w-full text-center mt-1.5"><Big text={x.name} max={15} min={7} style={{ color: 'var(--ink)' }} /></span></button>; })}</div>
        <div className="flex-1 min-w-0">{over ? <><Stand heroId={heroOf(target)} w="100%" h={s.phone ? 220 : s.h * 0.45} big /><div className="mt-6"><Over title={target.name} sub={won ? `Trafione za ${log.length}. razem` : 'Tym razem się nie udało'} again={g.again} /></div></>
          : last ? <div key={last.id} className="ov-up"><div className="flex items-center gap-4 mb-4"><Pic x={last} size={72} /><span className="flex-1 min-w-0"><Big text={last.name} max={28} min={13} /><Muted>Pudło, ale tropy zostają</Muted></span></div>{z.cells(last, target).map((c, i) => <div key={z.cols[i]} className="sx-li grid items-center gap-4 py-1.5" style={{ gridTemplateColumns: '1fr 150px' }}><span className="text-[16px]">{z.cols[i]}</span><CellView c={c} h={s.low ? 40 : 52} i={i} /></div>)}<p className="mt-3 text-[14px]" style={MUTED}>Zielone się zgadza, żółte jest blisko, strzałka mówi, w którą stronę szukać</p></div>
            : <><Stand heroId={62} w="100%" h={s.phone ? 200 : s.h * 0.62} big /><p className="mt-6 text-[17px] text-center" style={MUTED}>Zacznij od kogokolwiek</p></>}</div>
      </div>
    </>
  );
}

// -- Kto to? -----------------------------------------------------------------------------------------------------------------

interface Q { ask: string; clues: string[]; four: Item[]; answer: string }
function question(hub: Hub, r: Rnd, n: number): Q | null {
  const { model } = hub;
  const four = (list: Item[], x: Item) => shuffle([x, ...shuffle(list.filter((y) => y.id !== x.id), r).slice(0, 3)], r);
  const type = n % 4;
  const players = qualified(model);
  if (type === 1) { const hs = model.heroes.filter((h) => h.picks > 1); const h = one(hs, r); if (!h || hs.length < 4) return null; const who = [...h.players].sort((a, b) => b.games - a.games)[0]; return { ask: 'Jaki to bohater?', answer: String(h.heroId), four: four(hs.map((x) => heroItem(x.heroId)), heroItem(h.heroId)), clues: [`${count(h.picks, 'pick', 'picki', 'picków')} i ${count(h.bans, 'ban', 'bany', 'banów')}`, `${pct(h.wr)} wygranych gier`, `Średnio ${h.avgK.toFixed(0)}/${h.avgD.toFixed(0)}/${h.avgA.toFixed(0)}`, `Najczęściej grał nim ${who?.player.name ?? '?'}`] }; }
  if (type === 2) { const ts = hub.elo.map((e) => e.team).filter((t) => t.games.length); const t = one(ts, r); if (!t || ts.length < 4) return null; const star = [...t.players].sort((a, b) => (b.agg.score.avg ?? 0) - (a.agg.score.avg ?? 0))[0]; return { ask: 'Która to drużyna?', answer: t.id, four: four(ts.map(teamItem), teamItem(t)), clues: [`${wins(t.wins, t.losses)} w grach`, `${t.avg.kills.toFixed(0)} zabójstw na grę`, `Najczęściej wybiera ${heroName(t.heroPicks[0]?.heroId ?? 0)}`, `Najlepszy gracz to ${star?.name ?? '?'}`] }; }
  if (players.length < 4) return null;
  if (type === 3) { const k = one(['kills', 'assists', 'gpm', 'heroDamage', 'lastHits', 'wards', 'netWorth'] as MetricKey[], r); const p = topPerfs(model, k, 1)[0]; if (p?.player) return { ask: 'Czyj to rekord?', answer: p.player.id, four: four(players.map(playerItem), playerItem(p.player)), clues: [`${metric(k).label}: ${metric(k).fmt(metric(k).get(p))}`, `Zagrane bohaterem ${heroName(p.heroId)}`, `Pozycja: ${ROLE_LABEL[p.player.role ?? ''] ?? '?'}`, `Gra w ${p.player.team?.name ?? '?'}`] }; }
  const p = one(players, r);
  return { ask: 'Kto to?', answer: p.id, four: four(players.map(playerItem), playerItem(p)), clues: [`${wins(p.wins, p.losses)} w grach, KDA ${p.agg.kda.avg?.toFixed(1) ?? '–'}`, `Pozycja: ${ROLE_LABEL[p.role ?? ''] ?? '?'}`, `Najczęściej gra ${heroName(topHero(p))}`, `Gra w ${p.team?.name ?? '?'}`] };
}
/** A choice: heroes stand whole; people and teams show their face or crest. */
function Choice({ x, h, state, off, onClick, no, phone }: { x: Item; h: number; state?: 'ok' | 'bad'; off?: boolean; onClick: () => void; no: number; phone: boolean }) {
  return <button type="button" disabled={off} onClick={onClick} className="group relative min-w-0 flex flex-col justify-end outline-none" style={{ opacity: off && !state ? 0.3 : 1, transition: 'opacity 250ms' }}>
    <span className="relative block w-full" style={{ height: h }}>{x.hero ? <Stand heroId={x.hero} w="100%" h="100%" wide={1.15} i={no} /> : <span className="ov-up absolute inset-0 grid place-items-center transition-transform group-hover:scale-105" style={{ ['--i' as string]: no }}><Pic x={x} size={Math.min(h * 0.72, phone ? 110 : 230)} /></span>}</span>
    <span className="w-full flex items-center gap-3 mt-3 py-3" style={{ borderTop: `4px solid ${state === 'ok' ? 'var(--win)' : state === 'bad' ? 'var(--loss)' : 'var(--line-strong)'}` }}>{!phone && <Muted className="tabular-nums">{no + 1}</Muted>}<span className="flex-1 min-w-0 text-left"><Big text={x.name} max={24} min={10} style={{ color: state === 'ok' ? 'var(--win)' : 'var(--ink-title)' }} /></span></span>
  </button>;
}
/** 2: four characters on the stage; clues come one by one, each costs a point. */
export const KtoToPostacie = shell('kto-to', function Four({ s, hub, g }) {
  const quiz = useMemo(() => { const r = rng(g.seed); return Array.from({ length: 8 }, (_, i) => question(hub, r, i)).filter((x): x is Q => !!x); }, [hub, g.seed]);
  const [i, setI] = useState(0);
  const [clues, setClues] = useState(1);
  const [pick, setPick] = useState<string | null>(null);
  const [points, setPoints] = useState(0);
  const q = quiz[i];
  const choose = (id: string) => { if (pick || !q) return; setPick(id); const p = points + (id === q.answer ? 5 - clues : 0); setPoints(p); if (i === quiz.length - 1) g.submit(p); };
  const next = () => { setI(i + 1); setPick(null); setClues(1); };
  useKeys((e) => { const n = Number(e.key); if (q && n >= 1 && n <= 4) { choose(q.four[n - 1].id); return true; } if (e.key === 'Enter' && pick && i < quiz.length) { next(); return true; } });
  if (!q) return <div className="pt-24 flex justify-center"><Over title={`${points} z ${quiz.length * 4} punktów`} sub={g.best > points ? `Rekord: ${g.best}` : undefined} again={g.again} /></div>;
  return (
    <>
      <Top goal={q.ask} stats={[['Pytanie', `${i + 1}/${quiz.length}`], ['Punkty', points], ...(g.best ? [['Rekord', g.best] as const] : [])]} again={g.again} />
      <div className="mt-4 grid gap-x-10" style={{ gridTemplateColumns: s.phone ? undefined : 'repeat(4, minmax(0, 1fr))' }}>{q.clues.map((c, k) => <div key={k} className="flex items-center" style={{ minHeight: s.phone ? 46 : 78, borderTop: `3px solid ${k < clues || pick ? 'var(--accent)' : 'var(--line-strong)'}` }}>{k < clues || pick ? <span className="ov-up text-[19px] font-bold leading-snug">{c}</span> : k === clues ? <button type="button" className="sx-quiet" onClick={() => setClues(clues + 1)}>Podpowiedź za punkt</button> : null}</div>)}</div>
      <div key={i} className={s.phone ? 'grid grid-cols-2 gap-x-4 gap-y-4 mt-3' : 'flex-1 min-h-0 grid grid-cols-4 gap-x-10 items-end'}>{q.four.map((x, k) => <Choice key={x.id} x={x} no={k} phone={s.phone} h={s.phone ? 150 : s.h - 300} off={!!pick} state={pick ? (x.id === q.answer ? 'ok' : x.id === pick ? 'bad' : undefined) : undefined} onClick={() => choose(x.id)} />)}</div>
      <div className="h-[64px] flex items-center justify-center gap-6">{pick && <><b className="text-[18px]" style={{ color: pick === q.answer ? 'var(--win)' : 'var(--loss)' }}>{pick === q.answer ? `Trafione, +${5 - clues}` : 'Pudło'}</b><button type="button" className="sx-btn" onClick={next}>{i < quiz.length - 1 ? 'Dalej' : 'Wynik'}</button></>}</div>
    </>
  );
});
/** 3: a minute on the clock: as many as you can; a miss costs three seconds. */
export const KtoToNaCzas = shell('kto-to-czas', function Rush({ s, hub, g }) {
  const r = useRef0(g.seed);
  const [q, setQ] = useState<Q | null>(null);
  const [n, setN] = useState(0);
  const [left, setLeft] = useState(60);
  const [hits, setHits] = useState(0);
  const [flash, setFlash] = useState<{ id: string; ok: boolean } | null>(null);
  const on = q !== null && left > 0;
  useEffect(() => { if (!on) return; const id = window.setInterval(() => setLeft((x) => Math.max(0, x - 0.1)), 100); return () => window.clearInterval(id); }, [on]);
  useEffect(() => { if (left <= 0 && hits) g.submit(hits); }, [left <= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const deal = (k: number) => { let next: Q | null = null; for (let t = 0; t < 8 && !next; t++) next = question(hub, r, k + t); setQ(next); setN(k + 1); setFlash(null); };
  const choose = (id: string) => { if (!q || flash || left <= 0) return; const ok = id === q.answer; setFlash({ id, ok }); if (ok) setHits(hits + 1); else setLeft((x) => Math.max(0, x - 3)); window.setTimeout(() => deal(n), ok ? 260 : 800); };
  useKeys((e) => { const k = Number(e.key); if (q && k >= 1 && k <= 4) { choose(q.four[k - 1].id); return true; } });
  return (
    <>
      <Top goal={q && left > 0 ? q.ask : 'Ile odgadniesz w minutę?'} stats={[['Trafione', hits], ...(g.best ? [['Rekord', g.best] as const] : [])]}><b className="font-logik-extended-bold tabular-nums text-[40px] leading-none" style={left < 10 ? { color: 'var(--loss)' } : MARK}>{Math.ceil(left)}</b></Top>
      <span className="block h-[5px] mt-3 origin-left shrink-0" style={{ background: 'var(--accent)', transform: `scaleX(${left / 60})` }} />
      {left <= 0 ? <div className="pt-20 flex justify-center"><Over title={count(hits, 'trafienie', 'trafienia', 'trafień')} again={g.again} /></div>
        : !q ? <div className={s.phone ? 'mt-8' : 'flex-1 flex items-center justify-center gap-16'}><Stand heroId={111} w={s.phone ? '100%' : '30%'} h={s.phone ? 260 : s.h * 0.62} big /><div className="mt-8"><p className="text-[20px] mb-6 max-w-[380px]">Wszystkie podpowiedzi od razu. Pudło kosztuje 3 sekundy.</p><button type="button" className="sx-btn" onClick={() => deal(0)}>Zaczynamy</button></div></div>
          : <><ul key={`c${n}`} className="mt-5 flex flex-wrap gap-x-10 gap-y-1 text-[20px] font-bold">{q.clues.slice(0, 3).map((c) => <li key={c}>{c}</li>)}</ul><div key={n} className={s.phone ? 'grid grid-cols-2 gap-4 mt-3' : 'flex-1 min-h-0 grid grid-cols-4 gap-x-10 items-end pb-4'}>{q.four.map((x, k) => <Choice key={x.id} x={x} no={k} phone={s.phone} h={s.phone ? 140 : s.h - 250} off={!!flash} state={flash ? (x.id === q.answer ? 'ok' : x.id === flash.id ? 'bad' : undefined) : undefined} onClick={() => choose(x.id)} />)}</div></>}
    </>
  );
});
function useRef0(seed: number): Rnd { return useMemo(() => rng(seed), [seed]); }

// -- Wyżej czy niżej ------------------------------------------------------------------------------------------------------------------

function useHigher(hub: Hub, g: Game, every: number) {
  const decks = useMemo(() => decksOf(hub.model), [hub]);
  const r = useMemo(() => rng(g.seed), [g.seed]);
  const deal = (di: number, keep?: Item, skip: string[] = []) => { const d = decks[di % decks.length]; const a = d.facts.find((f) => f.x.id === keep?.id) ?? one(d.facts, r); const other = d.facts.filter((f) => d.fmt(f.v) !== d.fmt(a.v) && !skip.includes(f.x.id)); return { di, a, b: one(other.length ? other : d.facts.filter((f) => f !== a), r) }; };
  const [now, setNow] = useState(() => (decks.length ? deal(Math.floor(r() * decks.length)) : null));
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [streak, setStreak] = useState(0);
  const [chain, setChain] = useState<{ x: Item; v: number }[]>([]);
  const deck = now && decks[now.di % decks.length];
  const right = now && answer !== null && answer === now.b.v > now.a.v;
  const say = (up: boolean) => { if (!now || answer !== null) return; setAnswer(up); if (up === now.b.v > now.a.v) { setStreak(streak + 1); g.submit(streak + 1); } };
  const next = () => { if (!now) return; const change = (streak % every) === 0; const c = change ? [] : [...chain, now.a]; setChain(c); setNow(change ? deal(now.di + 1 + Math.floor(r() * (decks.length - 1))) : deal(now.di, now.b.x, [...c.map((f) => f.x.id), now.b.x.id])); setAnswer(null); };
  useKeys((e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { say(e.key === 'ArrowUp'); return true; } if (e.key === 'Enter' && right) { next(); return true; } });
  return { now, deck, answer, right, streak, chain, say, next, setAnswer, setStreak };
}
/** 2: two on one stage: the known number on the left, the question on the right. */
export const WyzejPojedynek = shell('wyzej', function Duel({ s, hub, g }) {
  const q = useHigher(hub, g, 5);
  useEffect(() => { if (!q.right) return; const id = window.setTimeout(q.next, 1300); return () => window.clearTimeout(id); }, [q.right]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!q.now || !q.deck) return null;
  const { a, b } = q.now;
  const h = s.phone ? 210 : s.h - 300;
  const half = (f: typeof a, right: boolean) => <div key={f.x.id} className="min-w-0 flex flex-col items-center text-center"><Stand heroId={heroOf(f.x)} w="100%" h={h} big className={right ? '[&_img]:-scale-x-100' : ''} /><span className="mt-5 flex items-center justify-center gap-4 w-full">{!f.x.hero && <Pic x={f.x} size={s.phone ? 44 : 72} />}<span className="min-w-0" style={{ maxWidth: '70%', width: s.phone ? '100%' : 340 }}><Big text={f.x.name} max={36} min={13} className={f.x.hero ? '' : 'text-left'} /></span></span></div>;
  return (
    <>
      <Top goal={`Kto ma więcej ${q.deck.ask}?`} stats={[['Seria', q.streak], ...(g.best ? [['Rekord', g.best] as const] : [])]} />
      <div className={s.phone ? 'grid grid-cols-2 gap-3 mt-3' : 'flex-1 min-h-0 grid grid-cols-2 gap-x-16 items-end'}>{half(a, false)}{half(b, true)}</div>
      <div className="grid grid-cols-2 gap-x-16 items-center" style={{ height: s.phone ? undefined : 128, minHeight: 110 }}>
        <b className="text-center font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: s.phone ? 44 : 76 }}>{q.deck.fmt(a.v)}</b>
        <div className="text-center">{q.answer === null ? <div className="flex flex-wrap justify-center gap-4"><button type="button" className="sx-btn !min-h-[56px] !text-[18px]" onClick={() => q.say(true)}><ChevronUp className="w-6 h-6" />Więcej</button><button type="button" className="sx-btn !min-h-[56px] !text-[18px]" onClick={() => q.say(false)}><ChevronDown className="w-6 h-6" />Mniej</button></div> : <span className="inline-flex items-center gap-8"><b className="ov-pop font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: s.phone ? 44 : 76, color: q.right ? 'var(--win)' : 'var(--loss)' }}>{q.deck.fmt(b.v)}</b>{!q.right && <button type="button" className="sx-btn" onClick={g.again}>Jeszcze raz</button>}</span>}</div>
      </div>
    </>
  );
});
/** 3: a chain: everybody guessed stays on the line at the bottom, three misses end it. */
export const WyzejLancuch = shell('wyzej-lancuch', function Chain({ s, hub, g }) {
  const q = useHigher(hub, g, 9);
  const [left, setLeft] = useState(3);
  const wrong = q.answer !== null && !q.right;
  useEffect(() => { if (q.answer === null) return; if (wrong) setLeft((x) => x - 1); if (wrong && left <= 1) return; const id = window.setTimeout(q.next, 1300); return () => window.clearTimeout(id); }, [q.answer]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!q.now || !q.deck) return null;
  const { a, b } = q.now;
  const over = left === 0;
  const line = [...q.chain, a];
  const max = Math.max(...line.map((f) => f.v), b.v, 1e-6);
  const H0 = s.phone ? 150 : s.h * 0.3;
  const show = line.slice(s.phone ? -5 : -10);
  return (
    <>
      <Top goal={`Więcej czy mniej ${q.deck.ask}?`} stats={[['Trafione', q.streak], ...(g.best ? [['Rekord', g.best] as const] : [])]}><Hearts left={left} of={3} /></Top>
      <div className={s.phone ? 'flex items-end gap-4 mt-3' : 'flex-1 min-h-0 flex items-end justify-center gap-14 pb-6'}>
        <Stand key={b.x.id} heroId={heroOf(b.x)} w={s.phone ? '40%' : '30%'} h={s.phone ? 200 : s.h - H0 - 190} big />
        <div className="self-center min-w-0" style={{ width: s.phone ? '60%' : '36%' }}><div className="flex items-center gap-4">{!b.x.hero && <Pic x={b.x} size={s.phone ? 44 : 84} />}<span className="flex-1 min-w-0"><Big text={b.x.name} max={46} min={14} /></span></div>
          <p className="mt-2 text-[17px]" style={MUTED}>niż {a.x.name}: <b style={{ color: 'var(--ink)' }}>{q.deck.fmt(a.v)}</b></p>
          <div className="mt-5 min-h-[64px]">{over ? <Over title={count(q.streak, 'trafienie', 'trafienia', 'trafień')} sub={`${b.x.name}: ${q.deck.fmt(b.v)}`} again={g.again} /> : q.answer === null ? <div className="flex flex-wrap gap-3"><button type="button" className="sx-btn" onClick={() => q.say(true)}><ChevronUp className="w-5 h-5" />Więcej</button><button type="button" className="sx-btn" onClick={() => q.say(false)}><ChevronDown className="w-5 h-5" />Mniej</button></div> : <b className="ov-pop font-logik-extended-bold text-[60px] leading-none" style={{ color: q.right ? 'var(--win)' : 'var(--loss)' }}>{q.deck.fmt(b.v)}</b>}</div></div>
      </div>
      <div className="flex items-end gap-3 pb-4 mt-4" style={{ height: H0 + 76 }}>{show.map((f) => <div key={f.x.id} className="flex flex-col items-center justify-end min-w-0 h-full" style={{ flex: '1 1 0', maxWidth: 170 }}><b className="font-logik-extended-bold tabular-nums text-[17px]">{q.deck!.fmt(f.v)}</b><span className="ov-rise block w-full mt-1" style={{ height: Math.max(4, (f.v / max) * (H0 - 66)), background: f === a ? 'linear-gradient(180deg, var(--accent), color-mix(in srgb, var(--accent) 45%, transparent))' : 'var(--line-strong)' }} /><span className="mt-2"><Pic x={f.x} size={36} /></span><span className="w-full text-center mt-1"><Big text={f.x.name} max={13} min={7} style={{ color: 'var(--ink)' }} /></span></div>)}
        {!over && <div className="flex flex-col items-center justify-end h-full" style={{ flex: '1 1 0', maxWidth: 170 }}><b className="text-[40px] font-logik-extended-bold" style={MARK}>?</b><span className="mt-2 mb-[21px]"><Pic x={b.x} size={36} /></span></div>}</div>
    </>
  );
});
export { H, HeroWide, ROLES, type Model };
