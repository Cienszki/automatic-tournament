'use client';

// Quick games of skill (WP-98): Pary, Awans (2048), Miny Techiesa and Last hit.

import { Eye } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { count } from '@/lib/plural';
import type { TeamX } from '@/features/stats/domain/model';
import { Big, Crest, Face, H, HeroIcon, heroName, MARK, Muted, MUTED, Num, Page, type PlayerX, Stand, topHero, useTeamColor, type Hub, type S } from '../parts';
import { Over, rng, shuffle, Top, useGame, useKeys, type Game } from './kit';

type P = { s: S; hub: Hub; g: Game };
const shell = (id: string, View: (p: P) => React.ReactNode) => function Shell() { const g = useGame(id); return <Page>{(s, hub) => <View key={g.seed} s={s} hub={hub} g={g} />}</Page>; };
const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
function useClock(on: boolean): number { const [t, setT] = useState(0); useEffect(() => { if (!on) return; const id = window.setInterval(() => setT((x) => x + 1), 1000); return () => window.clearInterval(id); }, [on]); return t; }

// -- Pary ----------------------------------------------------------------------------------------------------

interface Card { p: PlayerX; hero: number; face: boolean }
export const Pary = shell('pary', function Pairs({ s, hub, g }) {
  const cards = useMemo(() => { const r = rng(g.seed); const used = new Set<number>(); const pairs = shuffle(hub.model.players.filter((p) => p.games && topHero(p)), r).flatMap((p) => { const h = p.heroes.find((x) => x.heroId && !used.has(x.heroId))?.heroId; if (!h || h !== topHero(p)) return []; used.add(h); return [{ p, h }]; }).slice(0, 8); return shuffle(pairs.flatMap(({ p, h }): Card[] => [{ p, hero: h, face: true }, { p, hero: h, face: false }]), r); }, [g.seed, hub]);
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const won = cards.length > 0 && done.length === cards.length / 2;
  useEffect(() => { if (open.length < 2) return; const [a, b] = open.map((i) => cards[i].p.id); const id = window.setTimeout(() => { if (a === b) setDone((d) => [...d, a]); setOpen([]); }, a === b ? 450 : 1100); return () => window.clearTimeout(id); }, [open, cards]);
  useEffect(() => { if (won) g.submit(moves, true); }, [won]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = (i: number) => { if (open.length >= 2 || open.includes(i) || done.includes(cards[i].p.id)) return; if (open.length === 1) setMoves(moves + 1); setOpen([...open, i]); };
  const cols = s.phone ? 4 : 8;
  const h = s.phone ? 124 : (s.h - 100) / 2 - 12;
  const w = s.phone ? (s.w - 24) / 4 : Math.min((s.w - 7 * 12) / 8, h * 0.62);
  return (
    <>
      <Top goal="Połącz gracza z bohaterem, którym gra najczęściej" stats={[['Ruchy', moves], ['Pary', `${done.length}/${cards.length / 2}`], ...(g.best ? [['Rekord', g.best] as const] : [])]} again={g.again} />
      {won ? <div className={s.phone ? 'mt-8' : 'flex-1 flex items-end justify-center gap-10 pb-10'}>{!s.phone && cards.filter((c) => !c.face).slice(0, 3).map((c, i) => <Stand key={c.hero} heroId={c.hero} w="20%" h={s.h * 0.6} i={i} />)}<div className="self-center"><Over title={count(moves, 'ruch', 'ruchy', 'ruchów')} sub="Wszystkie pary odkryte" again={g.again} /></div></div>
        : <div className="grid justify-center mt-5" style={{ gridTemplateColumns: `repeat(${cols}, ${w}px)`, gap: s.phone ? 8 : 12 }}>{cards.map((c, i) => { const found = done.includes(c.p.id); const up = found || open.includes(i); const miss = open.length === 2 && open.includes(i) && cards[open[0]].p !== cards[open[1]].p; return (
          <button key={i} type="button" aria-label={up ? (c.face ? c.p.name : heroName(c.hero)) : `Karta ${i + 1}`} onClick={() => flip(i)} className="relative block outline-none focus-visible:outline-2" style={{ height: h, perspective: 900, opacity: found ? 0.35 : 1, transition: 'opacity 400ms' }}>
            <span className="absolute inset-0 block" style={{ transformStyle: 'preserve-3d', transition: 'transform 380ms cubic-bezier(.3,.7,.2,1)', transform: up ? 'rotateY(180deg)' : 'none' }}>
              <span className="absolute inset-0 block" style={{ backfaceVisibility: 'hidden', clipPath: 'polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)', background: 'repeating-linear-gradient(135deg, color-mix(in srgb, var(--accent) 70%, #111) 0 14px, color-mix(in srgb, var(--accent) 52%, #111) 14px 28px)' }} />
              <span className="absolute inset-0 flex flex-col items-center justify-end overflow-hidden" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', clipPath: 'polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)', background: miss ? 'color-mix(in srgb, var(--loss) 34%, #17171d)' : 'linear-gradient(180deg, #23232c, #121218)', padding: '0 8px 14px' }}>
                {up && (c.face ? <span className="flex-1 grid place-items-center"><Face p={c.p} size={w * 0.68} /></span> : <Stand heroId={c.hero} w="100%" h={h - (s.phone ? 40 : 58)} melt />)}
                <span className="w-full text-center mt-1"><Big text={c.face ? c.p.name : heroName(c.hero)} max={18} min={8} style={{ color: '#fff' }} /></span>
              </span>
            </span>
          </button>); })}</div>}
    </>
  );
});

// -- Awans (2048) --------------------------------------------------------------------------------------------------------

interface Tile { id: number; v: number; at: number; fresh?: boolean }
const DIRS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
let tileId = 0;
const spawn = (tiles: Tile[], r: () => number): Tile[] => { const free = Array.from({ length: 16 }, (_, i) => i).filter((i) => !tiles.some((t) => t.at === i)); return free.length ? [...tiles, { id: ++tileId, v: r() < 0.9 ? 1 : 2, at: free[Math.floor(r() * free.length)], fresh: true }] : tiles; };
function slide(tiles: Tile[], [dx, dy]: [number, number]): { tiles: Tile[]; moved: boolean; gain: number } {
  const out: Tile[] = [];
  let [moved, gain] = [false, 0];
  for (let k = 0; k < 4; k++) {
    // The cells of one line, starting from the wall the tiles run to.
    const cells = Array.from({ length: 4 }, (_, j) => { const p = dx + dy > 0 ? 3 - j : j; return dx ? k * 4 + p : p * 4 + k; });
    const line = cells.flatMap((c) => tiles.filter((t) => t.at === c));
    let to = 0;
    for (let j = 0; j < line.length; j++) { const t = line[j]; const next = line[j + 1]; if (next && next.v === t.v) { out.push({ id: next.id, v: t.v + 1, at: cells[to], fresh: true }); gain += 2 ** (t.v + 1); moved = true; j++; } else { if (t.at !== cells[to]) moved = true; out.push({ ...t, at: cells[to], fresh: false }); } to++; }
  }
  return { tiles: out, moved, gain };
}
export const Awans = shell('awans', function Climb({ s, hub, g }) {
  const color = useTeamColor();
  const r = useRef(rng(g.seed));
  const ladder = useMemo((): TeamX[] => hub.elo.slice(0, 11).map((x) => x.team).reverse(), [hub]);
  const [tiles, setTiles] = useState<Tile[]>(() => spawn(spawn([], r.current), r.current));
  const [score, setScore] = useState(0);
  const top = Math.max(...tiles.map((t) => t.v));
  const won = top >= ladder.length;
  const stuck = tiles.length === 16 && Object.values(DIRS).every((d) => !slide(tiles, d).moved);
  const go = (d: [number, number]) => { if (won || stuck) return; const m = slide(tiles, d); if (!m.moved) return; setTiles(spawn(m.tiles, r.current)); setScore(score + m.gain); g.submit(score + m.gain); };
  useKeys((e) => { const d = DIRS[e.key]; if (d) { go(d); return true; } });
  const from = useRef<[number, number] | null>(null);
  const size = s.phone ? Math.min(s.w, 420) : Math.min(s.h - 96, s.w * 0.5);
  const c = size / 4;
  return (
    <>
      <Top goal={`Łącz takie same herby, aż dojdziesz do ${ladder[ladder.length - 1]?.name ?? ''}`} stats={[['Punkty', score], ...(g.best ? [['Rekord', g.best] as const] : [])]} again={g.again} />
      <div className={s.phone ? 'mt-5 flex flex-col gap-7' : 'flex-1 min-h-0 flex justify-center gap-20 mt-4'}>
        <div className="relative shrink-0 touch-none select-none" style={{ width: size, height: size }} onPointerDown={(e) => { from.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { if (!from.current) return; const dx = e.clientX - from.current[0]; const dy = e.clientY - from.current[1]; from.current = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; go(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]); }}>
          {Array.from({ length: 16 }, (_, i) => <span key={i} className="sx-tile !absolute" style={{ left: (i % 4) * c + 4, top: Math.floor(i / 4) * c + 4, width: c - 8, height: c - 8 }} />)}
          {[...tiles].sort((a, b) => a.id - b.id).map((t) => { const x = ladder[t.v - 1]; return <span key={t.id} className="absolute left-0 top-0" style={{ width: c, height: c, transform: `translate(${(t.at % 4) * c}px, ${Math.floor(t.at / 4) * c}px)`, transition: 'transform 130ms ease-out' }}><span key={t.v} className={t.fresh ? 'ov-pop' : ''} style={{ position: 'absolute', inset: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 8, background: `linear-gradient(160deg, color-mix(in srgb, ${color(x?.id)} 76%, #14141a), color-mix(in srgb, ${color(x?.id)} 40%, #101015))`, clipPath: 'polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)' }}><Crest x={x} size={c * 0.5} /><span className="w-full text-center"><Big text={x?.name ?? ''} max={15} min={7} style={{ color: '#fff' }} /></span></span></span>; })}
        </div>
        <div className="min-w-0" style={{ width: s.phone ? '100%' : 380 }}>{won || stuck ? <Over title={won ? 'Awans na sam szczyt' : 'Brak ruchów'} sub={count(score, 'punkt', 'punkty', 'punktów')} again={g.again} />
          : <ol className={s.phone ? 'flex flex-wrap gap-2' : 'flex flex-col-reverse justify-end'}>{ladder.map((x, i) => s.phone ? <li key={x.id} style={{ opacity: i < top ? 1 : 0.35 }}><Crest x={x} size={32} /></li> : <li key={x.id} className="sx-li flex items-center gap-4" data-on={i === top - 1 ? '' : undefined} style={{ height: Math.min(60, (s.h - 110) / ladder.length), opacity: i < top ? 1 : 0.42, transition: 'opacity 300ms' }}><Muted className="w-6 text-right">{ladder.length - i}</Muted><Crest x={x} size={34} /><span className="flex-1 min-w-0"><Big text={x.name} max={18} min={9} style={{ color: 'var(--ink)' }} /></span></li>)}</ol>}</div>
      </div>
    </>
  );
});

// -- Miny Techiesa ----------------------------------------------------------------------------------------------------------------

const DIGIT = ['', '#5aa9e6', '#58b368', '#e2574c', '#a98be0', '#e0a030', '#3fb8af', '#d977a8', '#999'];
export const Miny = shell('miny', function Mines({ s, g }) {
  const [W, Hh, M] = s.phone ? [8, 11, 14] : [18, 10, 30];
  const [mines, setMines] = useState<Set<number> | null>(null);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [flags, setFlags] = useState<Set<number>>(new Set());
  const [ward, setWard] = useState(false);
  const [boom, setBoom] = useState<number | null>(null);
  const near = (i: number) => { const [x, y] = [i % W, Math.floor(i / W)]; const out: number[] = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const [a, b] = [x + dx, y + dy]; if ((dx || dy) && a >= 0 && a < W && b >= 0 && b < Hh) out.push(b * W + a); } return out; };
  const n = (set: Set<number>, i: number) => near(i).filter((k) => set.has(k)).length;
  const won = !!mines && open.size === W * Hh - M;
  const over = won || boom !== null;
  const time = useClock(!!mines && !over);
  const flag = (i: number) => { if (over || open.has(i)) return; const f = new Set(flags); if (!f.delete(i)) f.add(i); setFlags(f); };
  const dig = (i: number) => {
    if (over || flags.has(i)) return;
    let set = mines;
    // The first dig is always safe, with room around it.
    if (!set) { const free = new Set([i, ...near(i)]); set = new Set(shuffle(Array.from({ length: W * Hh }, (_, k) => k).filter((k) => !free.has(k)), rng(g.seed)).slice(0, M)); setMines(set); }
    // A click on an open number with all its mines marked opens the rest.
    const start = open.has(i) ? (n(flags, i) === n(set, i) ? near(i).filter((k) => !flags.has(k) && !open.has(k)) : []) : [i];
    const next = new Set(open);
    for (const q of start) { if (set.has(q)) { setBoom(q); return; } const queue = [q]; while (queue.length) { const c = queue.pop()!; if (next.has(c)) continue; next.add(c); if (!n(set, c)) queue.push(...near(c).filter((k) => !next.has(k) && !flags.has(k))); } }
    setOpen(next);
    if (next.size === W * Hh - M) g.submit(Math.max(1, time), true);
  };
  const side = s.phone ? 0 : 300;
  const c = s.phone ? s.w / W : Math.min((s.h - 100) / Hh, (s.w - side - 50) / W);
  return (
    <>
      <Top goal="Odkryj pole i nie wejdź na minę" stats={[['Miny', M - flags.size], ['Czas', mmss(time)], ...(g.best ? [['Rekord', mmss(g.best)] as const] : [])]} again={g.again}><button type="button" aria-pressed={ward} className="sx-quiet" onClick={() => setWard(!ward)} style={ward ? undefined : MUTED}><Eye className="w-5 h-5" />{ward ? 'Stawiasz wardy' : 'Postaw ward'}</button></Top>
      <div className={s.phone ? 'mt-4' : 'flex-1 min-h-0 flex items-start gap-12 mt-4'}>
        <div className="shrink-0 grid select-none" style={{ gridTemplateColumns: `repeat(${W}, ${c}px)`, gridAutoRows: c }} onContextMenu={(e) => e.preventDefault()}>
          {Array.from({ length: W * Hh }, (_, i) => { const up = open.has(i); const mine = over && mines?.has(i); const k = up && mines ? n(mines, i) : 0; return <button key={i} type="button" aria-label={`Pole ${(i % W) + 1}, ${Math.floor(i / W) + 1}${up ? `: ${k}` : flags.has(i) ? ': ward' : ''}`} onClick={() => (ward && !up ? flag(i) : dig(i))} onContextMenu={(e) => { e.preventDefault(); flag(i); }}
            className="grid place-items-center font-logik-extended-bold tabular-nums outline-none focus-visible:outline-2" style={{ margin: 1.5, fontSize: c * 0.46, color: DIGIT[k], background: boom === i ? 'var(--loss)' : up ? 'var(--wash)' : `color-mix(in srgb, var(--accent) ${(i + Math.floor(i / W)) % 2 ? 46 : 54}%, #17171d)` }}>
            {mine ? <HeroIcon heroId={105} size={c * 0.66} /> : up ? k || '' : flags.has(i) ? <Eye style={{ width: c * 0.5, height: c * 0.5, color: '#ffd76a' }} /> : ''}</button>; })}
        </div>
        <div className={s.phone ? 'mt-6' : 'flex-1 min-w-0 self-end pb-4'}>{!s.phone && <Stand heroId={105} w="100%" h={s.h * 0.42} big />}<div className="mt-6" style={{ minHeight: s.phone ? undefined : 150 }}>{over ? <Over title={won ? 'Pole czyste' : 'Bum'} sub={won ? `Czas ${mmss(time)}` : `Odkryte: ${Math.round((open.size / (W * Hh - M)) * 100)}% pola`} again={g.again} /> : !s.phone && <Muted className="text-[15px]">Prawy przycisk stawia ward na minie</Muted>}</div></div>
      </div>
    </>
  );
});

// -- Last hit ------------------------------------------------------------------------------------------------------------------------

interface Creep { id: number; hp: number; max: number; next: number; born: number; dead: number; taken: boolean }
const DMG = 62;
const ROUND = 60;
function CreepArt({ dead, hit }: { dead: boolean; hit: boolean }) {
  return (
    <svg viewBox="0 0 120 150" className="w-full h-full overflow-visible" aria-hidden style={{ transform: dead ? 'rotate(78deg) translateY(20px)' : hit ? 'translateX(5px)' : 'none', opacity: dead ? 0 : 1, transformOrigin: '50% 90%', transition: 'transform 260ms, opacity 420ms' }}>
      <ellipse cx="60" cy="144" rx="42" ry="7" fill="rgba(0,0,0,.4)" />
      <path d="M40 142 46 104h28l6 38H66l-6-24-6 24Z" fill="#4a2320" /><path d="M32 66q28-16 56 0l-6 46q-22 10-44 0Z" fill="#8d3325" /><path d="M38 92h44l-2 12H40Z" fill="#d79a3c" />
      <path d="M88 68q18 8 14 32l-10 2q0-16-10-22Z" fill="#a9674a" /><path d="M96 104 112 34l8 4-14 70Z" fill="#6b4a2c" /><path d="M106 40q-2-24 16-30 8 20-4 34Z" fill="#b9bcc6" />
      <path d="M32 68Q8 76 12 108l12 6q14-14 14-34Z" fill="#c7862f" /><path d="M16 84q12-2 16 10-2 10-10 14Q12 100 16 84Z" fill="#7d2a20" />
      <path d="M38 44q0-28 22-28t22 28q0 24-22 26-22-2-22-26Z" fill="#a9674a" /><path d="M34 44q2-34 26-34t26 34l-12-6H46Z" fill="#5a2a24" /><path d="M40 26 24 8q2 22 12 28ZM80 26 96 8q-2 22-12 28Z" fill="#d9cdb4" />
      <path d="m46 46 10 4-9 3ZM74 46l-10 4 9 3Z" fill="#ffd34d" /><path d="M50 60h20l-3 5H53Z" fill="#3a1512" />
    </svg>
  );
}
export const LastHit = shell('last-hit', function Lane({ s, hub, g }) {
  const N = s.phone ? 3 : 4;
  const [, draw] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'play' | 'over'>('ready');
  const st = useRef({ creeps: [] as Creep[], t: 0, hits: 0, missed: 0, cool: 0, swing: null as { i: number; id: number; at: number } | null, pop: [] as { i: number; at: number; text: string }[], hurt: [] as number[], id: 0 });
  const hero = useMemo(() => [...hub.model.players].filter((p) => p.games && p.agg.lastHits.avg).sort((a, b) => b.agg.lastHits.avg! - a.agg.lastHits.avg!)[0], [hub]);
  const born = (t: number): Creep => ({ id: ++st.current.id, hp: 0, max: 400 + Math.random() * 180, next: t + 0.4 + Math.random(), born: t, dead: 0, taken: false });
  const start = () => { const x = st.current; Object.assign(x, { t: 0, hits: 0, missed: 0, cool: 0, swing: null, pop: [], hurt: [] }); x.creeps = Array.from({ length: N }, (_, i) => { const c = born(i * 0.7); c.hp = c.max * (0.55 + Math.random() * 0.45); return c; }); setPhase('play'); };
  useEffect(() => {
    if (phase !== 'play') return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const x = st.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      x.t += dt;
      // The lane speeds up a little towards the end.
      const pace = 1 + x.t / 90;
      x.creeps.forEach((c, i) => {
        if (c.dead) { if (x.t - c.dead > 1.5) { const b = born(x.t); b.hp = b.max; x.creeps[i] = b; } return; }
        if (x.t >= c.next) { c.hp -= 16 + Math.random() * 24; c.next = x.t + (0.22 + Math.random() * 0.4) / pace; x.hurt[i] = x.t; if (c.hp <= 0) { c.dead = x.t; x.missed++; } }
      });
      if (x.swing && x.t >= x.swing.at) { const { i, id } = x.swing; const c = x.creeps[i]; x.swing = null; if (c && c.id === id && !c.dead) { c.hp -= DMG; x.hurt[i] = x.t; if (c.hp <= 0) { c.dead = x.t; c.taken = true; x.hits++; x.pop.push({ i, at: x.t, text: '+38' }); } } }
      x.pop = x.pop.filter((p) => x.t - p.at < 0.9);
      if (x.t >= ROUND) { setPhase('over'); g.submit(x.hits * 38); return; }
      draw((k) => k + 1);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const hit = (i: number) => { const x = st.current; const c = x.creeps[i]; if (phase !== 'play' || x.t < x.cool || !c || c.dead) return; x.cool = x.t + 0.55; x.swing = { i, id: c.id, at: x.t + 0.14 }; };
  useKeys((e) => { const n = Number(e.key); if (n >= 1 && n <= N) { hit(n - 1); return true; } if ((e.key === ' ' || e.key === 'Enter') && phase !== 'play' && !(e.target instanceof HTMLButtonElement)) { start(); return true; } });
  const x = st.current;
  const gold = x.hits * 38;
  const others = hub.model.players.filter((p) => p.games && p.agg.gpm.avg != null).sort((a, b) => b.agg.gpm.avg! - a.agg.gpm.avg!);
  const beaten = others.filter((p) => p.agg.gpm.avg! < gold).length;
  const h = s.phone ? 150 : s.h * 0.34;
  return (
    <>
      <Top goal="Dobij creepa, zanim zrobią to inni" stats={[['Czas', Math.max(0, Math.ceil(ROUND - x.t))], ['Last hity', x.hits], ['Złoto', gold], ...(g.best ? [['Rekord', g.best] as const] : [])]} />
      <div className={s.phone ? 'mt-6' : 'flex-1 min-h-0 flex items-end gap-10 pb-12'}>
        {!s.phone && <Stand heroId={topHero(hero)} w="24%" h={s.h * 0.72} big />}
        {phase === 'play' ? <div className="flex-1 min-w-0 flex items-end justify-between gap-3">{x.creeps.map((c, i) => { const share = Math.max(0, c.hp / c.max); const ready = c.hp <= DMG && !c.dead; const pop = x.pop.find((p) => p.i === i); return (
          <button key={i} type="button" onPointerDown={() => hit(i)} aria-label={`Creep ${i + 1}`} className="relative flex-1 min-w-0 outline-none select-none cursor-crosshair touch-manipulation" style={{ maxWidth: 220 }}>
            {pop && <b className="absolute inset-x-0 text-center font-logik-extended-bold text-[30px]" style={{ color: '#f2c14e', top: -20 - (x.t - pop.at) * 60, opacity: 1 - (x.t - pop.at) }}>{pop.text}</b>}
            <span className="block relative h-[16px] mb-4" style={{ background: 'rgba(0,0,0,.55)', opacity: c.dead ? 0 : 1 }}><span className="absolute inset-y-0 left-0" style={{ width: `${share * 100}%`, background: ready ? '#f2c14e' : '#c8402f' }} /><span className="absolute -inset-y-1 w-[2px]" style={{ left: `${(DMG / c.max) * 100}%`, background: '#fff' }} /></span>
            <span className="block mx-auto" style={{ height: h, width: h * 0.8, maxWidth: '100%' }}><CreepArt key={c.id} dead={!!c.dead} hit={x.t - (x.hurt[i] ?? -1) < 0.09} /></span>
            {!s.phone && <Muted className="block text-center mt-3">{i + 1}</Muted>}
          </button>); })}</div>
          : phase === 'ready' ? <div className="self-center"><p className="text-[20px] leading-snug max-w-[460px]">Kliknij creepa, gdy pasek życia spadnie poniżej białej kreski. Za wczesny cios tylko go osłabi.</p><button type="button" className="sx-btn mt-6" onClick={start}>Zaczynamy</button></div>
            : <div className="flex-1 min-w-0 self-center grid gap-10 items-center" style={{ gridTemplateColumns: s.phone ? undefined : '1fr 1fr' }}><Over title={`${gold} złota na minutę`} sub={beaten ? `Więcej niż ${beaten} z ${others.length} graczy turnieju w swoich grach` : 'Na razie nikogo z turnieju nie wyprzedzasz'} again={start} more={<Num v={`${x.hits}/${x.hits + x.missed}`} label="dobitych creepów" />} /><div><H className="mb-1">Najbliżej ciebie</H>{beaten === others.length && <div className="sx-li flex items-center h-[44px] font-bold" data-on="" style={MARK}><span className="flex-1">Ty</span>{gold}</div>}{others.slice(Math.max(0, others.length - beaten - 3), others.length - beaten + 3).map((p, k, near) => <React.Fragment key={p.id}><div className="sx-li flex items-center gap-3 h-[44px]"><Face p={p} size={32} /><span className="flex-1 font-bold">{p.name}</span><b className="tabular-nums">{Math.round(p.agg.gpm.avg!)}</b></div>{p.agg.gpm.avg! >= gold && (near[k + 1]?.agg.gpm.avg ?? -1) < gold && <div className="sx-li flex items-center h-[44px] font-bold" data-on="" style={MARK}><span className="flex-1">Ty</span>{gold}</div>}</React.Fragment>)}</div></div>}
      </div>
    </>
  );
});
