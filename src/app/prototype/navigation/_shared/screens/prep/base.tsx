'use client';

// Match preparation: small pieces and the numbers behind them. Every number comes from the live tool's
// engine (lib/draft-prep/engine.ts) through its own state; here they are only looked up and named.

import { RefreshCw } from 'lucide-react';
import React, { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { dotabuff, displayName, useRewind, useThinData } from '@/components/draft-prep/ui';
import { topHeroes } from '@/components/draft-prep/sheet';
import type { Slot } from '@/components/draft-prep/state';
import { useStepInfo } from '@/components/draft-prep/workbench';
import {
  DATA_LABEL, SOURCES, SOURCE_LABEL, WINDOWS, WINDOW_LABEL, dataLevel, isUs, planDraft, predictBan, predictOrder, predictPick, rankName, roleLabel,
  suggestBan, suggestPick, viewOf, type DraftInput, type Guess, type PlanStep, type PlayerModel, type Source, type Suggestion, type Window,
} from '@/lib/draft-prep/engine';
import type { DpTeam } from '@/lib/draft-prep/types';
import { heroName } from '@/lib/stats-lab/heroes';
import { count } from '@/lib/plural';
import { cn } from '@/lib/utils';
import { useIsLight } from '../../context';
import { mist } from '../../mist';
import { HeroWide, PlayerAvatar, TeamCrest, useBox } from '../../pieces/basics';
import { RoleIcon } from '../../pieces/teamParts';
import { Tip, TipText } from '../../pieces/tip';
import { Big, Figure, MUTED } from '../overview/kit';
import { usePrep } from './feed';
import '../stats98/sx.css';
import './prep.css';

export { Big, Figure, MUTED, Tip, TipText, HeroWide, RoleIcon, usePrep, heroName, roleLabel, count, cn, mist, useBox, useRewind, useThinData, useStepInfo, topHeroes, SOURCES, SOURCE_LABEL, WINDOWS, WINDOW_LABEL, dataLevel, DATA_LABEL };
export type { PlayerModel, Suggestion, Guess, PlanStep, Window, Source, DraftInput, Slot, DpTeam };
export type SideKey = 'us' | 'them';
export interface S { w: number; h: number; phone: boolean }
export const COLOR: Record<SideKey, string> = { us: 'var(--us)', them: 'var(--them)' };
export const SRC: Record<Source, string> = { T: 'var(--src-t)', L: 'var(--src-l)', P: 'var(--src-p)' };
export const pct = (v: number) => (v > 0 && v < 0.005 ? '<1%' : `${Math.round(v * 100)}%`);
export const whenText = (iso?: string) => (iso ? new Date(iso).toLocaleString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'termin do ustalenia');

/** The page: the whole window beside the navigation, sized like the stats pages. */
export function Stage({ children }: { children: (s: S) => React.ReactNode }) {
  const light = useIsLight();
  const [ref, box] = useBox<HTMLDivElement>();
  return <div ref={ref} className="ov sx pp" data-light={light ? '' : undefined}>{box.w > 0 && children({ w: box.w - (box.w < 1024 ? 32 : 56), h: box.h, phone: box.w < 1024 })}</div>;
}

// -- A panel over the page ---------------------------------------------------------------------------------

const panels: HTMLElement[] = [];
/** Opens under its button, over everything; a panel opened from a panel leaves the first one open. */
export function Pop({ button, className, children, width = 340, title, disabled, style, data }: { data?: Record<string, string | undefined>; button: React.ReactNode; className?: string; children: (close: () => void) => React.ReactNode; width?: number; title?: string; disabled?: boolean; style?: React.CSSProperties }) {
  const [open, setOpen] = useState(false);
  const from = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const light = useIsLight();
  const close = useCallback(() => { setOpen(false); from.current?.focus({ preventScroll: true }); }, []);
  useLayoutEffect(() => {
    const el = box.current;
    if (!open || !el || !from.current) return;
    const place = () => {
      const at = from.current?.getBoundingClientRect();
      if (!at) return;
      const z = parseFloat(getComputedStyle(from.current!.closest('.ov, .pp-pop') ?? el).zoom) || 1;
      el.style.zoom = String(z);
      el.style.maxHeight = `${(window.innerHeight - 24) / z}px`;
      const r = el.getBoundingClientRect();
      const below = at.bottom + 8 + r.height < window.innerHeight - 8;
      const y = below ? at.bottom + 8 : at.top - 8 - r.height > 8 ? at.top - 8 - r.height : Math.max(12, window.innerHeight - r.height - 12);
      el.style.left = `${Math.max(12, Math.min(window.innerWidth - r.width - 12, at.left)) / z}px`;
      el.style.top = `${y / z}px`;
      el.style.visibility = 'visible';
    };
    place();
    // A hidden panel cannot take the focus, so its field gets it only now.
    el.querySelector<HTMLElement>('input')?.focus({ preventScroll: true });
    const ro = new ResizeObserver(place);
    ro.observe(el);
    panels.push(el);
    const mine = panels.indexOf(el);
    const down = (e: PointerEvent) => { const t = e.target as Node; if (!from.current?.contains(t) && !panels.slice(mine).some((p) => p.contains(t))) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && panels[panels.length - 1] === el) { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
    document.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key, true);
    window.addEventListener('resize', place);
    return () => { ro.disconnect(); panels.splice(panels.indexOf(el), 1); document.removeEventListener('pointerdown', down, true); window.removeEventListener('keydown', key, true); window.removeEventListener('resize', place); };
  }, [open, close]);
  return (
    <>
      <button ref={from} type="button" disabled={disabled} title={title} aria-expanded={open} {...data} className={className} style={style} onClick={() => setOpen((o) => !o)}>{button}</button>
      {open && createPortal(<div ref={box} role="dialog" className="pp-pop nav-scroll" data-light={light ? '' : undefined} style={{ width, visibility: 'hidden' }}>{children(close)}</div>, from.current?.closest('.v9') ?? document.body)}
    </>
  );
}

// -- People ------------------------------------------------------------------------------------------------

export const Crest = ({ x, size }: { x: DpTeam | null | undefined; size: number }) => <TeamCrest team={x ? { name: x.name, tag: x.tag ?? null, logoUrl: x.logoUrl ?? null } : null} size={size} />;
export const Face = ({ p, size, ring }: { p: { name: string; avatar?: string }; size: number; ring?: string }) => <PlayerAvatar player={{ name: p.name, avatar: p.avatar }} size={size} ring={ring} />;

export interface Man { i: number; side: SideKey; slot: Slot; pm: PlayerModel; name: string; loading: boolean; failed: boolean; hidden: boolean; facts: string[]; origin: string | null }
const ORIGIN: Record<Slot['origin'], string> = { roster: '', bench: 'z rezerwy', approved: 'stand-in', pending: 'stand-in, czeka na zgodę', manual: 'dodany ręcznie' };
export function useLine(side: SideKey): Man[] {
  const dp = usePrep();
  const line = side === 'us' ? dp.lineUs : dp.lineThem;
  return line.map((slot, i) => {
    const h = dp.histories.get(slot.key);
    const loading = h == null || h === 'loading';
    const data = typeof h === 'object' ? h : null;
    return {
      i, side, slot, pm: dp.players[side][i], name: displayName(slot, h), loading, failed: h === 'error', hidden: !!data && !data.rows.length,
      facts: loading ? ['wczytuję gry…'] : !data ? ['OpenDota nie odpowiada'] : data.rows.length ? [rankName(data.rankTier) ?? 'bez rangi', count(data.rows.length, 'gra', 'gry', 'gier'), ...(data.accounts > 1 ? [count(data.accounts, 'konto', 'konta', 'kont')] : [])] : ['brak publicznych gier'],
      origin: slot.origin === 'roster' ? null : `${ORIGIN[slot.origin]}${slot.replaces ? ` za ${slot.replaces}` : ''}`,
    };
  });
}
/** Everything known about how sure we are of a player. */
export function Why({ pm }: { pm: PlayerModel }) {
  const level = dataLevel(pm.p);
  return <TipText title={`${pm.p.name}: ${DATA_LABEL[level]}`}>{SOURCES.map((s) => `${SOURCE_LABEL[s]} ${Math.round(pm.p.share[s] * 100)}%`).join(', ')}. {pm.p.why.join(' ')}{level === 'none' || level === 'low' ? ' Przewidywania dla tego gracza traktuj orientacyjnie.' : ''}</TipText>;
}
/** The nick, to Dotabuff. */
export const Nick = ({ m, max = 18, min = 9, className, style }: { m: Man; max?: number; min?: number; className?: string; style?: React.CSSProperties }) => <a href={dotabuff(m.slot.sid32)} target="_blank" rel="noopener noreferrer" className={cn('pp-nick block min-w-0', className)}><Big text={m.name} max={max} min={min} style={style} /></a>;
export function DataDot({ pm, words }: { pm: PlayerModel; words?: boolean }) {
  const level = dataLevel(pm.p);
  return <Tip passive tip={<Why pm={pm} />} className="pp-data"><i data-level={level} />{words ? DATA_LABEL[level].replace('dane: średnio', 'średnio danych') : <span className="sr-only">{DATA_LABEL[level]}</span>}</Tip>;
}
/** How much each kind of game counts for this player. */
export const Shares = ({ pm, w = '100%', h = 4 }: { pm: PlayerModel; w?: number | string; h?: number }) => <span className="flex overflow-hidden" style={{ width: w, height: h, background: 'var(--line)' }}>{SOURCES.map((s) => <span key={s} style={{ width: `${pm.p.share[s] * 100}%`, background: SRC[s] }} />)}</span>;

/** Games and wins with a hero in a period, from the chosen kinds of games. */
export function gamesOf(pm: PlayerModel, hero: number, w: Window = 'all', from: readonly Source[] = SOURCES): { g: number; w: number } {
  const st = pm.p.heroes.get(hero);
  return st ? from.reduce((a, s) => ({ g: a.g + st.cells[s][w].g, w: a.w + st.cells[s][w].w }), { g: 0, w: 0 }) : { g: 0, w: 0 };
}
export function HeroNote({ pm, hero, window: w = 'all' }: { pm: PlayerModel; hero: number; window?: Window }) {
  const st = pm.p.heroes.get(hero);
  const sum = gamesOf(pm, hero, w);
  return (
    <TipText title={heroName(hero)}>
      {st ? <>{w !== 'all' && `${WINDOW_LABEL[w]}: `}{count(sum.g, 'gra', 'gry', 'gier')}{sum.g > 0 && `, ${pct(sum.w / sum.g)} wygranych`}<br />{SOURCES.map((s) => `${SOURCE_LABEL[s]}: ${st.cells[s][w].g}`).join(', ')}{st.pos.some(Boolean) && <><br />Pozycje: {st.pos.map((n, k) => (n ? `${k + 1} (${n})` : '')).filter(Boolean).join(', ')}</>}</> : 'Jeszcze nim nie grał, ale pasuje do jego roli i mety'}
      <br />Szansa, że go wybierze: {pct(pm.like.get(hero) ?? 0)}
    </TipText>
  );
}

// -- What the engine says --------------------------------------------------------------------------------------

/** The team's likely order of picks, and each player's place in it. */
export function useOrder(side: SideKey) {
  const { input, players } = usePrep();
  return useMemo(() => {
    const list = input ? predictOrder(side === 'us' ? input.habitsUs : input.habitsThem, players[side]) : [];
    return { list, of: (key: string) => list.find((o) => o.pm.p.key === key), known: !!(side === 'us' ? input?.habitsUs : input?.habitsThem)?.games };
  }, [input, players, side]);
}
/** "zwykle 2. pick (43%)": when a player usually gets their hero. */
export function useTurnOf(side: SideKey) {
  const { of, known } = useOrder(side);
  return (key: string) => { const o = of(key); return o ? { n: o.k + 1, p: o.p0, known, text: `${known ? 'zwykle' : 'pewnie'} ${o.k + 1}. pick`, tip: known ? `Tak było w ${Math.round(o.p0 * 100)}% ich draftów, po wyrównaniu między graczami` : 'Tak jest typowo w lidze. Ta drużyna nie ma jeszcze draftów w turnieju' } : null; };
}

const MIN_GAMES = 3;
/** Bans that take this player's heroes away, whatever the draft on the board. */
export function useStops(pm: PlayerModel | undefined) {
  const { input } = usePrep();
  return useMemo(() => {
    if (!input || !pm) return [];
    const base = { ...input, steps: input.steps.map(() => null), assign: {}, them: { ...input.them, players: [pm] } };
    const threat = (s: Suggestion) => s.parts.find((p) => p.label.startsWith('odbiera'))?.v ?? 0;
    return suggestBan(base, { ...viewOf(base), freeThem: [pm] }).filter((s) => threat(s) > 0).sort((a, b) => threat(b) - threat(a)).slice(0, 4).map((s) => {
      const { g, w } = gamesOf(pm, s.hero);
      return { hero: s.hero, parts: s.parts, text: g >= MIN_GAMES ? `${count(g, 'gra', 'gry', 'gier')}, ${pct(w / g)} wygranych` : g ? 'prawie nim nie gra, pasuje do roli i mety' : 'pasuje do jego roli i mety' };
    });
  }, [input, pm]);
}
export type Sort = Window | 'chance';
export function usePool(pm: PlayerModel | undefined, sort: Sort, n: number): number[] {
  const { sources } = usePrep();
  return useMemo(() => {
    if (!pm) return [];
    const ids = [...new Set([...pm.p.heroes.keys(), ...[...pm.like.entries()].filter(([, l]) => l > 0.01).map(([h]) => h)])].filter((h) => (pm.like.get(h) ?? 0) > 0);
    const by = (h: number) => (sort === 'chance' ? 0 : gamesOf(pm, h, sort, sources).g) + (pm.like.get(h) ?? 0) * (sort === 'chance' ? 1 : 1e-3);
    return ids.sort((a, b) => by(b) - by(a)).slice(0, n);
  }, [pm, sort, sources, n]);
}

/** The expected draft: from an empty board ("empty"), or on from what has been played ("now"). */
export function usePlan(from: 'empty' | 'now'): Map<number, PlanStep> {
  const { input } = usePrep();
  const d = useDeferredValue(input);
  return useMemo(() => new Map((d ? planDraft(from === 'empty' ? { ...d, steps: d.steps.map(() => null), assign: {} } : d) : []).map((x) => [x.i, x])), [d, from]);
}
export function PlanNote({ x }: { x: PlanStep }) {
  return <TipText title={`${x.i + 1}. ${x.pick ? 'pick' : 'ban'}, ${x.us ? 'my' : 'oni'}: ${heroName(x.hero)}`}>{say(x.reason)}{x.p != null && !x.reason.includes('%') ? ` (${pct(x.p)})` : ''}{!x.pick && x.us && x.player && x.when != null ? `. ${pct(x.when)} szans, że ${x.player.p.name} wybierze przed naszym kolejnym banem i będzie za późno` : ''}</TipText>;
}

/** The engine's reasons in full ("say"), and short enough for a row ("brief"). */
export const say = (label: string) => label.replace(/^odbiera: (.+?) — (\d+)% że wybiera/, 'zabiera bohatera graczowi $1 ($2% szans, że wybierze').replace(/(\(\d+% szans, że wybierze przed naszymi następnymi banami)$/, '$1)').replace(' — ', ', ');
const brief = (label: string) => label.replace(/^odbiera: (.+?) — .*$/, 'przeciw: $1').replace(' — ', ', ');
export interface Idea { hero: number; owner?: string; who?: string; text: string; strength: number; value?: string; note: React.ReactNode }
const ideasOf = (list: Suggestion[], pick: boolean, n: number): Idea[] => {
  const top = list.slice(0, n);
  const [hi, lo] = [top[0]?.score ?? 0, top[top.length - 1]?.score ?? 0];
  return top.map((s) => ({
    hero: s.hero, owner: pick ? s.player?.p.key : undefined, who: s.player?.p.name, strength: hi > lo ? 0.15 + (0.85 * (s.score - lo)) / (hi - lo) : 1,
    text: [...s.parts].sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 2).map((p) => brief(p.label)).join(', '),
    note: <TipText title={heroName(s.hero)}>{s.parts.map((p) => <span key={p.label} className="flex justify-between gap-4"><span>{say(p.label)}</span><b className="tabular-nums">{p.v >= 0 ? '+' : '−'}{Math.abs(p.v * 100).toFixed(1).replace('.', ',')}</b></span>)}</TipText>,
  }));
};
const guessesOf = (list: Guess[], n: number): Idea[] => list.slice(0, n).map((g) => ({ hero: g.hero, who: g.reason.startsWith('banują') ? undefined : g.player?.p.name, text: say(g.reason), strength: g.p / (list[0]?.p || 1), value: pct(g.p), note: <TipText title={heroName(g.hero)}>{g.reason}</TipText> }));

export interface StepAdvice { i: number; done: boolean; ours: boolean; pick: boolean; title: string; ask: string; ideas: Idea[] }
/** What to do, or what to expect, at a step: the next one, or a later one if the plan before it comes true. */
export function useAdvice(n: number, at?: number, plan?: Map<number, PlanStep>): StepAdvice {
  const { input, order } = usePrep();
  return useMemo(() => {
    const next = input ? viewOf(input).next : 0;
    const i = at ?? next;
    if (!input || i >= order.length) return { i, done: !!input, ours: false, pick: false, title: 'Draft gotowy', ask: '', ideas: [] };
    let d = input;
    if (i !== next) {
      const assign = { ...input.assign };
      const steps = input.steps.map((h, k) => { if (k >= i) return null; if (h != null) return h; const x = plan?.get(k); if (x?.pick && x.player) assign[x.hero] = x.player.p.key; return x?.hero ?? null; });
      d = { ...input, steps, assign };
    }
    const v = viewOf(d);
    const [ours, pick] = [isUs(d, i), order[i].pick];
    return {
      i, done: false, ours, pick, title: `${i + 1}. ${pick ? 'pick' : 'ban'}: ${ours ? 'my' : 'oni'}`,
      ask: ours ? (pick ? 'Co wybrać' : 'Co zbanować') : pick ? 'Co pewnie wybiorą' : 'Co pewnie zbanują',
      ideas: ours ? ideasOf(pick ? suggestPick(d, v) : suggestBan(d, v), pick, n) : guessesOf(pick ? predictPick(d, v, 'them') : predictBan(d, v, 'them'), n),
    };
  }, [input, order, at, plan, n]);
}

/** Every hero by one question, for the board's colours: 0 to 1, and what the number says. */
export type Lens = 'step' | 'they' | 'ban' | 'take' | string;
export function useLens(lens: Lens): Map<number, { v: number; text: string }> {
  const { input, players } = usePrep();
  const step = useAdvice(12);
  return useMemo(() => {
    const out = new Map<number, { v: number; text: string }>();
    if (!input) return out;
    const v = viewOf(input);
    const scale = (list: { hero: number; x: number; text: string }[]) => { const hi = list[0]?.x || 1; const lo = Math.min(hi * 0.98, list[list.length - 1]?.x ?? 0); for (const l of list) out.set(l.hero, { v: Math.max(0.06, (l.x - lo) / (hi - lo || 1)), text: l.text }); };
    if (lens === 'step') step.ideas.forEach((x) => out.set(x.hero, { v: x.strength, text: x.value ? `${x.value}, ${x.text}` : x.text }));
    else if (lens === 'they') scale(predictPick(input, v, 'them').slice(0, 40).map((g) => ({ hero: g.hero, x: Math.sqrt(g.p), text: `${pct(g.p)}, ${g.reason}` })));
    else if (lens === 'ban') scale(suggestBan(input, v).filter((s) => s.score > 0).slice(0, 30).map((s) => ({ hero: s.hero, x: s.score, text: say(s.parts[0]?.label ?? '') })));
    else if (lens === 'take') scale(suggestPick(input, v).slice(0, 30).map((s) => ({ hero: s.hero, x: s.score, text: `${s.player?.p.name ?? ''}: ${s.parts.slice(1, 3).map((p) => brief(p.label)).join(', ')}` })));
    else {
      const pm = [...players.them, ...players.us].find((p) => p.p.key === lens);
      if (pm) scale([...pm.like.entries()].filter(([, l]) => l > 0.004).sort((a, b) => b[1] - a[1]).map(([hero, l]) => { const { g, w } = gamesOf(pm, hero); return { hero, x: Math.sqrt(l), text: `${pct(l)} szans, ${g ? `${count(g, 'gra', 'gry', 'gier')}, ${pct(w / g)} wygranych` : 'jeszcze nim nie grał'}` }; }));
    }
    return out;
  }, [input, players, lens, step]);
}

/** Their drafts of this tournament, the newest first, with what they do again and again. */
export function useTheirDrafts() {
  const { them, model } = usePrep();
  return useMemo(() => {
    if (!them || !model) return null;
    const games = model.games.filter((g) => g.radiant === them.id || g.dire === them.id).sort((a, b) => b.start - a.start);
    const [bans, first, picks] = [new Map<number, number>(), new Map<number, number>(), new Map<number, number>()];
    const inc = (m: Map<number, number>, h: number) => m.set(h, (m.get(h) ?? 0) + 1);
    let [started, wins] = [0, 0];
    const rows = games.map((g) => {
      const side = g.radiant === them.id ? 0 : 1;
      const pb = [...g.pb].sort((a, b) => a[3] - b[3]);
      const began = pb.length > 0 && pb[0][2] === side;
      const won = (g.radiantWin ? 0 : 1) === side;
      if (began) started++;
      if (won) wins++;
      for (const x of pb) if (x[2] === side) inc(x[1] ? picks : bans, x[0]);
      const own = pb.find((x) => x[1] && x[2] === side);
      if (own) inc(first, own[0]);
      const who = new Map(g.perfs.map((p) => [p.heroId, p.player?.name ?? '?']));
      return { id: g.id, start: g.start, began, won, opp: model.teamById.get(side === 0 ? g.dire : g.radiant), moves: pb.map((x, k) => ({ k, hero: x[0], pick: !!x[1], theirs: x[2] === side, who: x[1] ? who.get(x[0]) : undefined })) };
    });
    const top = (m: Map<number, number>, n: number) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
    return { rows, started, wins, bans: top(bans, 6), picks: top(picks, 6), first: top(first, 4) };
  }, [them, model]);
}

// -- Small things every version uses -------------------------------------------------------------------------------

export function Words<T extends string>({ items, on, pick, big, className }: { items: readonly (readonly [T, React.ReactNode])[]; on: T; pick: (v: T) => void; big?: boolean; className?: string }) {
  return <div role="group" data-keep="" className={cn('sx-words', big && 'pp-words', className)}>{items.map(([v, text]) => <button key={v} type="button" aria-pressed={v === on} onClick={() => { if (v !== on) mist(() => pick(v)); }}>{text}</button>)}</div>;
}
export function SourcePick({ className }: { className?: string }) {
  const { sources, toggleSource } = usePrep();
  const about: Record<Source, string> = { T: 'Gry w tym turnieju, z pełnym draftem', L: 'Inne mecze ligowe i turniejowe', P: 'Rankedy i zwykłe gry publiczne, razem ze zgłoszonymi smurfami' };
  return <div className={cn('flex flex-wrap items-center gap-x-5 gap-y-1', className)}>{SOURCES.map((s) => <Tip key={s} passive tip={about[s]}><button type="button" aria-pressed={sources.includes(s)} className="pp-src" style={{ ['--c' as string]: SRC[s] }} onClick={() => toggleSource(s)}><i />{SOURCE_LABEL[s]}</button></Tip>)}</div>;
}
export const Undo = ({ children, onClick, off }: { children: React.ReactNode; onClick: () => void; off?: boolean }) => <button type="button" className="sx-quiet !min-h-[32px]" disabled={off} onClick={onClick}>{children}</button>;
export const Restore = ({ children, onClick }: { children: React.ReactNode; onClick: () => void }) => <button type="button" className="sx-quiet !min-h-[28px] text-[13px]" onClick={onClick}><RefreshCw className="w-3.5 h-3.5" />{children}</button>;
export function useStored<T extends string>(key: string, first: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(first);
  useEffect(() => { try { const x = sessionStorage.getItem(`nav-prep-${key}`); if (x) set(x as T); } catch { /* no storage */ } }, [key]);
  return [v, (x) => { set(x); try { sessionStorage.setItem(`nav-prep-${key}`, x); } catch { /* no storage */ } }];
}
