'use client';

// Match preparation: the working parts. All five versions are built from these, so each of them can do
// everything the live tool can; what differs is where they stand and what is seen at once.

import { ArrowLeft, ChevronDown, ChevronUp, CircleHelp, Copy, Check, Plus, Search, Undo2, X } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SheetLines, useCheatSheet } from '@/components/draft-prep/sheet';
import { useDraftView } from '@/components/draft-prep/state';
import { draftOrder, draftPhases, evaluate } from '@/lib/draft-prep/engine';
import { ATTR_COLOR, heroAttr, type HeroAttr } from '@/lib/stats-lab/heroes';
import { PlaceLink } from '../../nav';
import {
  Big, COLOR, Crest, DataDot, Face, Figure, HeroNote, HeroWide, MUTED, Nick, PlanNote, Pop, Restore, RoleIcon, Shares, SourcePick, Tip, TipText, Undo, WINDOWS, WINDOW_LABEL, Why, Words,
  cn, count, gamesOf, say, heroName, mist, pct, roleLabel, topHeroes, useAdvice, useBox, useLens, useLine, useOrder, usePool, usePrep, useRewind, useStops, useTheirDrafts, useThinData, useTurnOf, whenText,
  type DpTeam, type Idea, type Lens, type Man, type PlanStep, type PlayerModel, type SideKey, type Slot, type Sort, type StepAdvice,
} from './base';

const STEAM64 = 76561197960265728n;
const to64 = (sid32: string) => String(BigInt(sid32) + STEAM64);

// -- The match: who plays, when, who starts -----------------------------------------------------------------------

function TeamList({ value, off, pick }: { value: DpTeam | null; off?: string; pick: (id: string) => void }) {
  const { teams, elo } = usePrep();
  return <div className="grid grid-cols-2 gap-x-4">{teams.filter((x) => x.id !== off).map((x) => <button key={x.id} type="button" className="pp-opt" aria-pressed={x.id === value?.id} onClick={() => pick(x.id)}><Crest x={x} size={28} /><span className="flex-1 min-w-0"><Big text={x.name} max={15} min={9} style={{ color: 'var(--ink)' }} /></span><span className="tabular-nums text-[13px]" style={MUTED}>{Math.round(elo.get(x.id) ?? 1500)}</span></button>)}</div>;
}
export function TeamButton({ side, max = 24, size = 42, width, flip }: { side: SideKey; max?: number; size?: number; width?: number; flip?: boolean }) {
  const dp = usePrep();
  const x = side === 'us' ? dp.us : dp.them;
  return (
    <Pop width={520} title={side === 'us' ? 'Zmień naszą drużynę' : 'Zmień rywala'} className={cn('pp-team', flip && 'flex-row-reverse !text-right')} button={<><Crest x={x} size={size} />{width ? <span className="min-w-0 block" style={{ width }}><Big text={x?.name ?? ''} max={max} min={11} style={{ color: COLOR[side] }} /></span> : <b className="font-logik-extended-bold whitespace-nowrap leading-none" style={{ color: COLOR[side], fontSize: Math.min(max, (max * 15) / Math.max(1, x?.name.length ?? 1)) }}>{x?.name}</b>}<ChevronDown className="w-4 h-4 shrink-0" style={MUTED} /></>}>
      {(close) => <TeamList value={x} off={side === 'them' ? dp.us?.id : undefined} pick={(id) => { close(); mist(() => (side === 'us' ? dp.setUs(id) : dp.setThem(id))); }} />}
    </Pop>
  );
}
/** When the match is, and the ways to another one. */
export function MatchInfo({ className }: { className?: string }) {
  const dp = usePrep();
  const nearest = dp.nextOpp && dp.them?.id !== dp.nextOpp ? dp.teams.find((x) => x.id === dp.nextOpp) : null;
  const next = dp.captainNext;
  const mine = dp.captainTeam && next && !(dp.us?.id === dp.captainTeam.id && dp.match?.id === next.id) ? () => dp.setPair(dp.captainTeam!.id, next.teamA === dp.captainTeam!.id ? next.teamB : next.teamA) : null;
  return (
    <span className={cn('block text-[13px] leading-snug whitespace-nowrap', className)}>
      <span className="block" style={MUTED}>{dp.match ? `${whenText(dp.match.scheduledFor)}${dp.match.bestOf ? `, Bo${dp.match.bestOf}` : ''}` : 'bez zaplanowanego meczu'}</span>
      <span className="flex gap-4">
        <button type="button" className="v9-link" onClick={() => mist(dp.clearPair)}>Inny mecz</button>
        {mine ? <button type="button" className="v9-link" onClick={() => mist(mine)}>Twój następny mecz</button> : nearest ? <button type="button" className="v9-link" onClick={() => mist(() => dp.setThem(nearest.id))}>Najbliższy rywal: {nearest.tag || nearest.name}</button> : null}
      </span>
    </span>
  );
}
export function StartPick({ className }: { className?: string }) {
  const { usFirst, setUsFirst } = usePrep();
  return <Tip passive className={className} tip={<TipText title="Kto zaczyna draft">Drużyna, która zaczyna, ma pierwszy ban i pierwszy pick. Ustala się to w poczekalni tuż przed grą, więc przygotuj oba warianty</TipText>}><Words items={[['us', 'Zaczynamy my'], ['them', 'Zaczynają oni']] as const} on={usFirst ? 'us' : 'them'} pick={(v) => setUsFirst(v === 'us')} className="!flex-nowrap" /></Tip>;
}

function accountOf(q: string): string | null {
  const s = q.trim();
  const prof = /\/profiles\/(\d{17})/.exec(s); if (prof) return String(BigInt(prof[1]) - STEAM64);
  const site = /(?:opendota|dotabuff|stratz)\.com\/players\/(\d+)/.exec(s); if (site) return site[1];
  if (/^\d{17}$/.test(s)) return String(BigInt(s) - STEAM64);
  return /^\d{4,12}$/.test(s) ? s : null;
}
/** Who plays in this place: back to the roster, a stand-in who was reported, one from earlier, the bench, or anybody. */
export function SlotPop({ m, children, className }: { m: Man; children: React.ReactNode; className?: string }) {
  return <Pop width={380} className={className ?? 'v9-link text-[13px]'} title={`Zmień gracza: ${roleLabel(m.slot.role)}`} button={children}>{(close) => <SlotList m={m} close={close} />}</Pop>;
}
function SlotList({ m, close }: { m: Man; close: () => void }) {
  const dp = usePrep();
  const [q, setQ] = useState('');
  const [found, setFound] = useState<{ account: string; name: string; avatar?: string }[] | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const cur = m.slot;
  const team = m.side === 'us' ? dp.us : dp.them;
  const line = m.side === 'us' ? dp.lineUs : dp.lineThem;
  const pending = m.side === 'us' ? dp.pendingUs : dp.pendingThem;
  const past = (team?.pastStandins ?? []).filter((x) => !line.some((l) => l.sid32 === x.sid32)).slice(0, 6);
  const bench = dp.benchOf(m.side);
  useEffect(() => {
    setLink(null); setFound(null);
    const s = q.trim();
    const steam = /steamcommunity\.com\/id\//.test(s);
    if (!steam && (s.length < 3 || accountOf(s))) return;
    let on = true;
    const timer = setTimeout(() => {
      if (steam) fetch(`/api/draft-prep/resolve?url=${encodeURIComponent(s)}`).then((r) => r.json()).then((x) => on && setLink(x?.account ?? '')).catch(() => on && setLink(''));
      else fetch(`/api/draft-prep/search?q=${encodeURIComponent(s)}`).then((r) => r.json()).then((x) => on && setFound(Array.isArray(x) ? x : [])).catch(() => on && setFound([]));
    }, 400);
    return () => { on = false; clearTimeout(timer); };
  }, [q]);
  const put = (s: Slot | null) => { close(); dp.setSlot(m.side, m.i, s); };
  const instead = cur.origin === 'roster' ? cur.name : cur.replaces;
  const other = (sid32: string, name: string, avatar?: string, origin: Slot['origin'] = 'manual') => put({ key: sid32, sid32, sid64: to64(sid32), name, avatar, role: cur.role, origin, replaces: instead });
  const acc = accountOf(q) ?? (link || null);
  return (
    <>
      <b className="block mb-2">{roleLabel(cur.role)}: zamiast gracza {m.name}</b>
      {cur.origin !== 'roster' && <button type="button" className="pp-opt" onClick={() => put(null)}><Undo2 className="w-4 h-4" />Przywróć skład podstawowy</button>}
      {pending.length > 0 && <span className="pp-cap">Zgłoszeni, czekają na zgodę organizatora</span>}
      {pending.map((x) => <button key={x.sid32} type="button" className="pp-opt" onClick={() => other(x.sid32, x.name, undefined, 'pending')}><span className="flex-1">{x.name}</span><span style={MUTED}>{x.games.length ? `gry ${x.games.join(', ')}` : 'cała seria'}</span></button>)}
      {past.length > 0 && <span className="pp-cap">Grali już jako stand-in dla {team?.name}</span>}
      {past.map((x) => <button key={x.sid32} type="button" className="pp-opt" onClick={() => other(x.sid32, x.name)}><span className="flex-1">{x.name}</span><span style={MUTED}>{count(x.n, 'mecz', 'mecze', 'meczów')}</span></button>)}
      {bench.length > 0 && <span className="pp-cap">Z rezerwy</span>}
      {bench.map((x) => <button key={x.key} type="button" className="pp-opt" onClick={() => put({ ...x, role: cur.role, replaces: instead })}><Face p={x} size={26} /><span className="flex-1">{x.name}</span><span style={MUTED}>{roleLabel(x.role)}</span></button>)}
      <span className="pp-cap">Ktoś inny: nick, albo link do Steama, Dotabuffa, OpenDoty lub Stratza</span>
      <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key !== 'Escape') e.stopPropagation(); }} className="pp-input" aria-label="Nick albo link" />
      {link === '' && <p className="mt-2" style={{ color: 'var(--loss)' }}>Nie udało się odczytać tego linku Steam.</p>}
      {acc && <button type="button" className="pp-opt" onClick={() => other(acc, `Gracz ${acc}`)}><Plus className="w-4 h-4" />Wstaw konto {acc}</button>}
      {found?.slice(0, 8).map((x) => <button key={x.account} type="button" className="pp-opt" onClick={() => other(x.account, x.name, x.avatar)}><Face p={x} size={26} /><span className="flex-1 truncate">{x.name}</span><span className="tabular-nums text-[12.5px]" style={MUTED}>{x.account}</span></button>)}
      {found && !found.length && <p className="mt-2" style={MUTED}>Nikogo takiego nie ma.</p>}
    </>
  );
}
/** Both line-ups with a change for every place. */
export function Standins({ className }: { className?: string }) {
  const dp = usePrep();
  const [us, them] = [useLine('us'), useLine('them')];
  const changed = [...us, ...them].filter((m) => m.origin).length;
  const waiting = dp.pendingUs.length + dp.pendingThem.length;
  return (
    <Pop width={700} className={cn('v9-link whitespace-nowrap', className)} button={<>Stand-iny{changed ? `: ${count(changed, 'zmiana', 'zmiany', 'zmian')}` : ''}{waiting ? `${changed ? ', ' : ': '}${count(waiting, 'zgłoszony', 'zgłoszonych', 'zgłoszonych')}` : ''}</>}>
      {() => <div className="grid grid-cols-2 gap-8">{([us, them]).map((line, k) => <div key={k} className="min-w-0"><Big text={(k ? dp.them : dp.us)?.name ?? ''} max={18} min={10} style={{ color: COLOR[k ? 'them' : 'us'] }} />{line.map((m) => <div key={m.slot.key} className="flex items-center gap-3 h-[52px]" style={{ borderBottom: '1px solid var(--line)' }}><RoleIcon role={m.slot.role ?? null} /><Face p={{ name: m.name, avatar: m.slot.avatar }} size={32} /><span className="flex-1 min-w-0 leading-tight"><Big text={m.name} max={15} min={9} style={{ color: 'var(--ink)' }} />{m.origin && <span className="block truncate text-[12.5px]" style={{ color: 'var(--mark)' }}>{m.origin}</span>}</span><SlotPop m={m}>Zmień</SlotPop></div>)}</div>)}</div>}
    </Pop>
  );
}
/** Counts the ten histories in; until then the predictions are not whole. */
export function Loading() {
  const { progress } = usePrep();
  if (!progress.total || progress.done >= progress.total) return null;
  return <div className="pp-load"><i style={{ width: `${(progress.done / progress.total) * 100}%` }} />Wczytuję historię gier: {progress.done} z {progress.total}. Do tego czasu przewidywania są niepełne.</div>;
}
export const Back = () => <PlaceLink to={{ kind: 'stats' }} className="v9-link inline-flex items-center gap-1.5 shrink-0 max-[1400px]:text-[0px]" aria-label="Statystyki"><ArrowLeft className="w-4 h-4" />Statystyki</PlaceLink>;
/** The match line of a version that keeps it on top. */
export function Head({ help, children, start = true }: { help: () => void; children?: React.ReactNode; start?: boolean }) {
  return (
    <header className="pp-head">
      <Back />
      <TeamButton side="us" /><span style={MUTED}>vs</span><TeamButton side="them" />
      <MatchInfo />
      {children}
      <span className="flex-1" />
      <Standins />{start && <StartPick />}
      <button type="button" onClick={help} className="sx-quiet" aria-label="Jak korzystać" title="Jak korzystać"><CircleHelp className="w-5 h-5" /></button>
    </header>
  );
}

// -- One player ---------------------------------------------------------------------------------------------------------

/** A player's facts: rank, games, accounts, who they stand in for. */
export function Facts({ m, className, right }: { m: Man; className?: string; right?: boolean }) {
  return <span className={cn('block text-[13px] leading-snug', right && 'text-right', className)} style={MUTED}>{m.origin && <span className="block" style={{ color: 'var(--mark)' }}>{m.origin}</span>}{m.facts.join(', ')}{m.hidden && <Tip passive tip="Gracz musi włączyć w Docie „Expose Public Match Data”"> (profil prywatny?)</Tip>}</span>;
}
/** The heroes a player will likely play, still free on the board. */
export function Likely({ pm, n = 4, w = 64, free, className, right }: { pm: PlayerModel; n?: number; w?: number; free?: Set<number>; className?: string; right?: boolean }) {
  const list = topHeroes(pm, n + (free?.size ?? 0)).filter((h) => !free?.has(h)).slice(0, n);
  return <span className={cn('flex gap-1.5', right && 'flex-row-reverse', className)}>{list.map((h) => <Tip key={h} passive tip={<HeroNote pm={pm} hero={h} />} className="block text-center" style={{ width: w }}><HeroWide heroId={h} width={w} className="block" /><span className="block text-[12px] tabular-nums mt-0.5" style={MUTED}>{pct(pm.like.get(h) ?? 0)}</span></Tip>)}</span>;
}
/** In a slanted stripe each row starts where the stripe's edge is: `lean` is the slope, `base` how far the list ends above the stripe's foot. */
export interface Lean { lean: number; base: number }
const at = (l: Lean | undefined, up: number): React.CSSProperties => (l ? { transform: `translateX(${l.lean * (l.base + up)}px)` } : {});
/** Everything a player plays, by period, and how likely they are to pick it. */
export function Pool({ pm, h, cols = 64, sources = true, max = 12, slant }: { pm: PlayerModel; h: number; slant?: Lean; cols?: number; sources?: boolean; max?: number }) {
  const dp = usePrep();
  const [sort, setSort] = useState<Sort>('chance');
  const room = h - (sources ? 38 : 0) - 28;
  const n = Math.max(3, Math.min(max, Math.floor(room / 40)));
  const row = Math.min(60, room / n);
  const list = usePool(pm, sort, n);
  const grid = { gridTemplateColumns: `minmax(0, 1fr) repeat(4, ${cols}px) 58px` };
  const head = (k: Sort, text: string, tip?: React.ReactNode) => <Tip key={k} passive tip={tip} className="flex justify-end"><button type="button" onClick={() => mist(() => setSort(k))} aria-pressed={sort === k} className="text-[13px] whitespace-nowrap tracking-tight outline-none hover:underline underline-offset-4 inline-flex items-center" style={{ color: sort === k ? 'var(--ink)' : 'var(--ink-muted)', fontWeight: sort === k ? 700 : 400 }}>{sort === k && <ChevronDown className="w-3.5 h-3.5" />}{text}</button></Tip>;
  if (!pm.p.heroes.size) return <p className="pt-4 max-w-[46ch]" style={MUTED}>Brak gier tego gracza, więc nie wiemy, czym gra. Bany lepiej wydać na pozostałych.</p>;
  return (
    <div className="flex flex-col min-h-0" style={{ height: h }}>
      {sources && <div className="h-[38px] shrink-0 flex items-center" style={at(slant, h - 19)}><SourcePick /></div>}
      <div className="grid items-center h-[28px] shrink-0 gap-x-2 whitespace-nowrap" style={{ ...grid, ...at(slant, room + 14) }}><span />{WINDOWS.map((w) => head(w, WINDOW_LABEL[w], `Gry i procent wygranych${w === 'all' ? ', cała historia' : w === 'patch' ? ' w obecnym patchu' : `, ostatnie ${w === '6m' ? '6 miesięcy' : '3 miesiące'}`}`))}{head('chance', 'Szansa', 'Jak często wybierze tego bohatera w drafcie. Liczone ze wszystkich gier naraz, z wagami, więc wybór źródeł jej nie zmienia')}</div>
      {list.map((hero, k) => (
        <div key={hero} className="pp-row grid items-center gap-x-2" style={{ ...grid, height: row, ...at(slant, room - row * (k + 0.5)) }}>
          <span className="flex items-center gap-3 min-w-0"><HeroWide heroId={hero} width={Math.min(78, (row - 7) * 1.78)} /><span className="flex-1 min-w-0"><Big text={heroName(hero)} max={16} min={9} style={{ color: 'var(--ink)' }} /></span></span>
          {WINDOWS.map((w) => { const { g, w: won } = gamesOf(pm, hero, w, dp.sources); const wr = g ? won / g : 0; return <Tip key={w} passive tip={<HeroNote pm={pm} hero={hero} window={w} />} className="text-right tabular-nums leading-tight"><span className="text-[15px]" style={g ? undefined : MUTED}>{g || '–'}</span>{g > 0 && <span className="block text-[12px]" style={{ color: g < 3 ? 'var(--ink-muted)' : wr >= 0.55 ? 'var(--win)' : wr <= 0.45 ? 'var(--loss)' : 'var(--ink-muted)' }}>{pct(wr)}</span>}</Tip>; })}
          <b className="font-logik-extended-bold text-right tabular-nums text-[17px]">{pct(pm.like.get(hero) ?? 0)}</b>
        </div>
      ))}
    </div>
  );
}
/** Up to four bans that shut a player down. */
export function Stops({ pm, h, dir = 'col', w, slant }: { pm: PlayerModel; h: number; slant?: Lean; dir?: 'col' | 'row'; w?: number }) {
  const list = useStops(pm);
  if (!list.length) return <p className="pt-2" style={MUTED}>Za mało danych, by celować w niego banami.</p>;
  if (dir === 'row') { const each = (w ?? 600) / 4 - 12; return <div className="flex gap-4">{list.map((s) => <Tip key={s.hero} passive tip={<TipText title={`Zbanuj: ${heroName(s.hero)}`}>{s.parts.map((p) => say(p.label)).join(', ')}</TipText>} className="block min-w-0" style={{ width: each }}><span className="relative block" style={{ height: Math.max(60, h - 84) }}><Figure heroId={s.hero} w={640} wide={1.25} className="ov-shade ov-melt" /></span><span className="block mt-1.5"><Big text={heroName(s.hero)} max={15} min={9} style={{ color: 'inherit' }} /></span><span className="block text-[12.5px] leading-tight" style={MUTED}>{s.text}</span></Tip>)}</div>; }
  const row = Math.min(118, h / list.length);
  return <div>{list.map((s, k) => <Tip key={s.hero} passive tip={<TipText title={`Zbanuj: ${heroName(s.hero)}`}>{s.parts.map((p) => say(p.label)).join(', ')}</TipText>} className="pp-row flex items-center gap-4" style={{ height: row, ...at(slant, h - row * (k + 0.5)) }}><HeroWide heroId={s.hero} width={Math.min(150, (row - 16) * 1.78, (w ?? 320) * 0.5)} /><span className="flex-1 min-w-0"><Big text={heroName(s.hero)} max={19} min={10} style={{ color: 'var(--ink)' }} /><span className="block text-[13px] leading-tight mt-1" style={MUTED}>{s.text}</span></span></Tip>)}</div>;
}
/** When a player usually gets their hero. */
export function Turn({ side, id, big }: { side: SideKey; id: string; big?: boolean }) {
  const t = useTurnOf(side)(id);
  return t ? <Tip passive tip={t.tip} className={big ? 'text-[16px]' : 'text-[13px]'}><b style={{ color: big ? 'inherit' : 'var(--ink)' }}>{t.text}</b> ({pct(t.p)})</Tip> : null;
}

// -- Their drafts ----------------------------------------------------------------------------------------------------------

function Tally({ title, items, w }: { title: string; items: [number, number][]; w: number }) {
  return <div><span className="pp-cap !m-0">{title}</span><span className="flex gap-1.5 mt-1.5">{items.length ? items.map(([h, n]) => <Tip key={h} passive tip={`${heroName(h)}: ${n}×`} className="block text-center" style={{ width: w }}><HeroWide heroId={h} width={w} className="block" /><span className="block text-[13px] tabular-nums mt-0.5">{n}×</span></Tip>) : '–'}</span></div>;
}
export function Move({ x, theirs, opp, w, tall, className }: { x: { k: number; hero: number; pick: boolean; theirs: boolean; who?: string }; theirs?: string; opp?: string; w?: number | string; tall?: boolean; className?: string }) {
  return (
    <Tip passive tip={<TipText title={`${x.k + 1}. ${x.pick ? 'pick' : 'ban'}: ${heroName(x.hero)}`}>{x.theirs ? theirs : opp ?? 'rywal'}{x.who ? `, ${x.who}` : ''}</TipText>} className={cn('relative block min-w-0', className)} style={{ width: w, boxShadow: x.theirs ? 'inset 0 -3px 0 var(--them)' : undefined, paddingBottom: 3 }}>
      <span className="relative block overflow-hidden"><HeroWide heroId={x.hero} width="100%" className={cn('block', !x.pick && 'pp-ban')} style={tall ? { aspectRatio: '1 / 1' } : undefined} />{!x.pick && <span className="pp-strike" />}</span>
    </Tip>
  );
}
/** What they do again and again, and their last drafts step by step. */
export function TheirDrafts({ w, h, summary = true, rows = true }: { w: number; h: number; summary?: boolean; rows?: boolean }) {
  const dp = usePrep();
  const x = useTheirDrafts();
  if (!x) return null;
  if (!x.rows.length) return <p className="pt-8 text-[16px] max-w-[60ch]" style={MUTED}>{dp.them?.name} nie zagrali jeszcze w tym turnieju, więc nie ma ich draftów. Przewidywania opierają się na grach poszczególnych graczy.</p>;
  const head = summary ? 118 : 0;
  const two = w < 1400;
  const least = two ? 104 : 62;
  const fit = Math.max(1, Math.min(6, Math.floor((h - head - 26) / least)));
  const list = x.rows.slice(0, fit);
  const row = Math.min(two ? 150 : 104, (h - head - 26) / fit);
  const line = (moves: (typeof list)[number]['moves'], g: (typeof list)[number]) => <span className="flex items-center gap-[3px]">{moves.map((m) => <Move key={m.k} x={m} theirs={dp.them?.name} opp={g.opp?.name} className={cn(m.pick ? 'grow-[1.5]' : 'grow', 'basis-0', !two && (m.theirs ? '-translate-y-1' : 'translate-y-1'))} />)}</span>;
  const tw = Math.min(82, (w - 200 - 120) / 16 - 7);
  return (
    <div>
      {summary && <div className="flex items-start justify-between gap-6" style={{ height: head }}>
        <span className="shrink-0"><span className="block font-logik-extended-bold tabular-nums text-[34px] leading-none">{x.wins}:{x.rows.length - x.wins}</span><span className="block mt-1.5 text-[13px]" style={MUTED}>zaczynali draft w {x.started} z {count(x.rows.length, 'gry', 'gier', 'gier')}</span></span>
        <Tally title="Banują najczęściej" items={x.bans} w={tw} /><Tally title="Wybierają najczęściej" items={x.picks} w={tw} /><Tally title="Pierwszy pick" items={x.first} w={tw} />
      </div>}
      {rows && list.map((g) => (
        <div key={g.id} className="pp-row flex items-center gap-4" style={{ height: row }}>
          <span className="flex items-center gap-3 shrink-0" style={{ width: Math.min(210, w * 0.17) }}><Crest x={g.opp ? { id: g.opp.id, name: g.opp.name, tag: g.opp.tag, logoUrl: g.opp.logoUrl, players: [] } : null} size={34} /><span className="flex-1 min-w-0"><Big text={g.opp?.name ?? '?'} max={16} min={9} style={{ color: 'var(--ink)' }} /><span className="block text-[12.5px]" style={MUTED}><b style={{ color: g.won ? 'var(--win)' : 'var(--loss)' }}>{g.won ? 'wygrana' : 'porażka'}</b>, {g.began ? 'zaczynali' : 'drudzy'}, {new Date(g.start * 1000).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' })}</span></span></span>
          <span className="flex-1 min-w-0 flex flex-col gap-1.5" style={{ maxWidth: two ? ((row / 2 - 14) * 1.78 * 16) / 1.5 : undefined }}>{two ? <>{line(g.moves.slice(0, 12), g)}{line(g.moves.slice(12), g)}</> : line(g.moves, g)}</span>
        </div>
      ))}
      {rows && x.rows.length > fit && <p className="pt-1.5 text-[13px]" style={MUTED}>i {count(x.rows.length - fit, 'starsza gra', 'starsze gry', 'starszych gier')}{summary ? ', policzone wyżej' : ''}</p>}
    </div>
  );
}

// -- The plan ---------------------------------------------------------------------------------------------------------------

/** The whole expected draft in three columns: each phase of bans with the picks after it. */
export function PlanColumns({ plan, h, compact }: { plan: Map<number, PlanStep>; h: number; compact?: boolean }) {
  const groups: { pick: boolean; steps: PlanStep[] }[] = [];
  for (const x of [...plan.values()].sort((a, b) => a.i - b.i)) { const last = groups[groups.length - 1]; if (last?.pick === x.pick) last.steps.push(x); else groups.push({ pick: x.pick, steps: [x] }); }
  const cols: (typeof groups)[] = [];
  groups.forEach((g) => { if (!g.pick || !cols.length) cols.push([g]); else cols[cols.length - 1].push(g); });
  const most = Math.max(1, ...cols.map((c) => c.reduce((a, g) => a + g.steps.length, 0)));
  const row = Math.min(66, (h - 70) / most);
  return (
    <div className="grid grid-cols-3" style={{ columnGap: compact ? 28 : 48 }}>
      {cols.map((c, k) => <div key={k} className="min-w-0">{c.map((g, j) => <React.Fragment key={j}>
        <b className="block h-[34px] pt-3 text-[14px]">{g.pick ? 'Picki' : 'Bany'} <span className="tabular-nums font-normal" style={MUTED}>{g.steps[0].i + 1}–{g.steps[g.steps.length - 1].i + 1}</span></b>
        {g.steps.map((x) => <Tip key={x.i} passive tip={<PlanNote x={x} />} className="pp-row flex items-center gap-3" style={{ height: row, boxShadow: `inset 3px 0 0 ${COLOR[x.us ? 'us' : 'them']}`, paddingLeft: 12 }}>
          <span className="relative block"><HeroWide heroId={x.hero} width={(row - 9) * 1.78} className={cn('block', !x.pick && 'pp-ban')} />{!x.pick && <span className="pp-strike" />}</span>
          <span className="flex-1 min-w-0 leading-tight"><Big text={heroName(x.hero)} max={16} min={9} style={{ color: 'var(--ink)' }} /><span className="block truncate text-[13px]" style={{ color: COLOR[x.us ? 'us' : 'them'] }}>{x.pick ? x.player?.p.name ?? (x.us ? 'my' : 'oni') : `${x.us ? 'banujemy' : 'banują'}${x.player ? `, przeciw: ${x.player.p.name}` : ''}`}</span></span>
          <span className="tabular-nums text-[13px]" style={MUTED}>{x.p != null ? pct(x.p) : x.when != null && !x.pick ? <Tip passive tip="Szansa, że ten gracz wybierze przed naszym kolejnym banem">{pct(x.when)}</Tip> : null}</span>
        </Tip>)}
      </React.Fragment>)}</div>)}
    </div>
  );
}

// -- The draft --------------------------------------------------------------------------------------------------------------

/** All 24 steps; ours a little higher, theirs lower. Empty ones may show what the plan expects there. */
export function Strip({ w, plan, max = 92 }: { w: number; plan?: Map<number, PlanStep>; max?: number }) {
  const dp = usePrep();
  const next = dp.steps.findIndex((x) => x == null);
  const u = Math.min(max / 1.5, (w - 23 * 3) / dp.order.reduce((a, x) => a + (x.pick ? 1.5 : 1), 0));
  return (
    <div className="pp-strip justify-between">
      {dp.order.map((st, i) => {
        const us = st.first === dp.usFirst;
        const h = dp.steps[i];
        const g = h == null ? plan?.get(i) : undefined;
        const box = { width: st.pick ? u * 1.5 : u, height: u * 0.92 };
        const look = { ...box, ['--c' as string]: COLOR[us ? 'us' : 'them'] };
        const pic = (id: number, ghost?: boolean) => <><HeroWide heroId={id} width="100%" className={cn('block !h-full', !st.pick && 'pp-ban', ghost && 'pp-ghost')} />{!st.pick && !ghost && <span className="pp-strike" />}</>;
        if (h != null) return <Tip key={i} passive tip={`${i + 1}. ${st.pick ? 'pick' : 'ban'}: ${heroName(h)}`} className="block shrink-0" style={{ width: box.width }}><StepPop i={i} hero={h} side={us ? 'us' : 'them'} pick={st.pick} look={look}>{pic(h)}</StepPop></Tip>;
        return <Tip key={i} passive tip={g ? <PlanNote x={g} /> : `${i + 1}. ${st.pick ? 'pick' : 'ban'}, ${us ? 'my' : 'oni'}`} className="block shrink-0" style={{ width: box.width }}><span className="pp-step block" data-us={us ? '' : undefined} data-next={i === next ? '' : undefined} style={look}>{g ? pic(g.hero, true) : <span className="grid place-items-center w-full h-full text-[11px]" style={{ color: COLOR[us ? 'us' : 'them'] }}>{st.pick ? 'pick' : 'ban'}</span>}</span></Tip>;
      })}
    </div>
  );
}
/** A step already played: who plays that hero, and going back to this step. */
export function StepPop({ i, hero, side, pick, look, children, className }: { i: number; hero: number; side: SideKey; pick: boolean; look?: React.CSSProperties; children: React.ReactNode; className?: string }) {
  const back = useRewind();
  const view = useDraftView();
  const dp = usePrep();
  const line = useLine(side);
  const owner = view?.owner.get(hero);
  return (
    <Pop width={270} className={className ?? 'pp-step block'} data={{ 'data-us': side === 'us' ? '' : undefined }} style={look} button={children}>
      {(close) => <>
        {pick && <><b className="block mb-1">Kto gra: {heroName(hero)}</b>{line.map((m) => <button key={m.slot.key} type="button" className="pp-opt" aria-pressed={owner === m.slot.key} onClick={() => { close(); dp.setAssign(hero, m.slot.key); }}><Face p={{ name: m.name, avatar: m.slot.avatar }} size={26} /><span className="flex-1 truncate">{m.name}</span><RoleIcon role={m.slot.role ?? null} /></button>)}</>}
        <button type="button" className="pp-opt" onClick={() => { close(); back(i); }}><Undo2 className="w-4 h-4" />Wróć do kroku {i + 1}</button>
      </>}
    </Pop>
  );
}
/** The chance to win with the draft as it stands. */
export function Chance({ w, big = 26, className }: { w?: number | string; big?: number; className?: string }) {
  const { input } = usePrep();
  const v = useDraftView();
  const thin = useThinData();
  if (!input || !v) return null;
  const p = evaluate(input, v).pUs;
  return (
    <Tip passive className={cn('block', className)} style={{ width: w }} tip={<TipText title="Szacowana szansa na wygraną">Elo obu drużyn, bohaterowie w rękach tych graczy i kontry. {thin ? 'O kilku graczach wiemy mało, traktuj ją orientacyjnie' : 'To szacunek, nie pewnik'}</TipText>}>
      <span className="flex items-end justify-between leading-none"><b className="font-logik-extended-bold tabular-nums" style={{ color: COLOR.us, fontSize: big }}>{pct(p)}</b><span className="text-[12.5px]" style={MUTED}>{thin ? 'mało danych' : 'szansa'}</span><b className="font-logik-extended-bold tabular-nums" style={{ color: COLOR.them, fontSize: big }}>{pct(1 - p)}</b></span>
      <span className="flex h-[5px] mt-1.5 gap-[3px]"><span style={{ width: `${p * 100}%`, background: COLOR.us, transition: 'width 400ms' }} /><span className="flex-1" style={{ background: COLOR.them }} /></span>
    </Tip>
  );
}
export function CmHelp() {
  return (
    <Pop width={420} className="v9-link text-[14px] whitespace-nowrap" button="Jak działa draft?">
      {() => <>
        <b className="block mb-1">Captains Mode</b>
        <p className="mb-3">24 ruchy na zmianę: każda drużyna ma 7 banów i 5 picków. Drużyna A zaczyna; ustala się to w poczekalni przed grą.</p>
        {draftPhases(draftOrder()).map((ph) => <div key={ph.from} className="flex items-center gap-3 h-8"><span className="w-14 tabular-nums" style={MUTED}>{ph.from + 1}–{ph.to + 1}</span><b className="w-16">{count(ph.seq.length, ph.pick ? 'pick' : 'ban', ph.pick ? 'picki' : 'bany', ph.pick ? 'picków' : 'banów')}</b><span className="flex gap-1">{ph.seq.map((a, k) => <span key={k} className="grid place-items-center w-6 h-5 text-[12px] font-bold" style={{ color: COLOR[a ? 'us' : 'them'], background: `color-mix(in srgb, ${COLOR[a ? 'us' : 'them']} 22%, transparent)` }}>{a ? 'A' : 'B'}</span>)}</span></div>)}
        <p className="mt-3" style={MUTED}>Picki rywala przed twoją następną fazą banów zablokujesz tylko teraz, dlatego narzędzie celuje banami w graczy, którzy wybierają wcześnie.</p>
      </>}
    </Pop>
  );
}
export function DraftTools({ help = true }: { help?: boolean }) {
  const dp = usePrep();
  const empty = dp.steps.every((x) => x == null);
  return <span className="flex items-center gap-5 shrink-0">{help && <CmHelp />}<Undo onClick={dp.undo} off={empty}><Undo2 className="w-4 h-4" />Cofnij</Undo><Undo onClick={() => mist(dp.reset)} off={empty}>Od nowa</Undo></span>;
}
export const stepColor = (a: StepAdvice) => (a.done ? 'var(--ink-title)' : COLOR[a.ours ? 'us' : 'them']);
/** What to do or to expect now, best first; a click plays it. */
export function Ideas({ a, h, play, cols = 1, max = 84 }: { a: StepAdvice; h: number; play?: (x: Idea) => void; cols?: number; max?: number }) {
  const dp = usePrep();
  const act = play ?? ((x: Idea) => dp.pushHero(x.hero, x.owner));
  const per = Math.ceil(a.ideas.length / cols);
  const row = Math.min(max, h / Math.max(1, per));
  return (
    <div className="grid gap-x-8" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${per}, ${row}px)`, gridAutoFlow: 'column', ['--c' as string]: COLOR[a.ours ? 'us' : 'them'] }}>
      {a.ideas.map((x, k) => (
        <Tip key={x.hero} passive tip={x.note} className="block min-w-0"><button type="button" className="pp-idea h-full" data-first={k ? undefined : ''} onClick={() => act(x)}>
          <HeroWide heroId={x.hero} width={Math.min(126, (row - 10) * 1.78)} className={cn(!a.pick && a.ours && 'saturate-50')} />
          <span className="flex-1 min-w-0 leading-tight"><Big text={heroName(x.hero)} max={row > 56 ? 19 : 16} min={10} style={{ color: 'var(--ink)' }} /><Big text={`${x.who && !x.text.includes(x.who) ? `${x.who}: ` : ''}${x.text}`} max={13} min={9.5} lines={row > 44 ? 2 : 1} style={{ ...MUTED, fontFamily: 'inherit', fontWeight: 400 }} /></span>
          {x.value && <b className="font-logik-extended-bold tabular-nums text-[18px] pr-1">{x.value}</b>}
          <span aria-hidden className="bar" style={{ width: `${x.strength * 100}%` }} />
        </button></Tip>
      ))}
    </div>
  );
}
/** Both finished line-ups: who plays what, and how well. */
export function Final({ h }: { h: number }) {
  const view = useDraftView();
  const [us, them] = [useLine('us'), useLine('them')];
  const row = Math.min(120, h / 5);
  const heroOf = (key: string) => [...(view?.owner.entries() ?? [])].find(([, k]) => k === key)?.[0];
  return <div className="grid grid-cols-2 gap-8">{[us, them].map((line, k) => <div key={k} className="min-w-0">{line.map((m) => { const hero = heroOf(m.slot.key); return <div key={m.slot.key} className="pp-row flex items-center gap-3" style={{ height: row }}>{hero != null && <HeroWide heroId={hero} width={Math.min(120, (row - 14) * 1.78)} />}<span className="flex-1 min-w-0"><Big text={m.name} max={18} min={9} style={{ color: COLOR[m.side] }} /><span className="block text-[13px]" style={MUTED}>{hero != null ? heroName(hero) : '–'}</span></span>{hero != null && <Tip passive tip="Ile gier wygrywa tym bohaterem, po uwzględnieniu liczby gier" className="tabular-nums font-bold">{pct(m.pm.strength(hero))}</Tip>}</div>; })}</div>)}</div>;
}

const ATTR: { a: HeroAttr; label: string; icon: string }[] = [{ a: 'str', label: 'Siła', icon: 'strength' }, { a: 'agi', label: 'Zręczność', icon: 'agility' }, { a: 'int', label: 'Inteligencja', icon: 'intelligence' }, { a: 'all', label: 'Uniwersalni', icon: 'universal' }];
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
/** Every hero, in four columns as in the game. A click plays the next step; typing anywhere searches. */
export function Board({ w, h, lens = 'step', heat }: { w: number; h: number; lens?: Lens; heat?: boolean }) {
  const dp = usePrep();
  const lit = useLens(lens);
  const next = useAdvice(12);
  const [q, setQ] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const heroes = useMemo(() => [...(dp.input?.meta.keys() ?? [])].sort((a, b) => heroName(a).localeCompare(heroName(b))), [dp.input?.meta]);
  const taken = new Set(dp.steps);
  const hit = (id: number) => !q || plain(heroName(id)).includes(plain(q));
  const first = q ? heroes.find((id) => hit(id) && !taken.has(id)) : undefined;
  const play = (id: number) => { dp.pushHero(id, next.ideas.find((x) => x.hero === id)?.owner); setQ(''); };
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey || !/^[a-z]$/i.test(e.key) || (e.target as HTMLElement).closest?.('input, select, textarea, [role="dialog"]')) return; field.current?.focus(); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
  const [gap, side, top] = [3, 16, 30];
  const most = Math.max(1, ...ATTR.map((g) => heroes.filter((id) => heroAttr(id) === g.a).length));
  const col = (w - 3 * side) / 4;
  let per = 4;
  let tw = 40;
  for (; per <= 14; per++) { tw = (col - (per - 1) * gap) / per; if (top + Math.ceil(most / per) * (tw * 1.34 + gap) <= h - 44) break; }
  const rows = Math.ceil(most / per);
  const th = Math.min(tw * 1.62, (h - 44 - top) / rows - gap);
  const color = lens === 'ban' ? 'var(--loss)' : lens === 'take' ? COLOR.us : lens === 'they' ? COLOR.them : lens === 'step' ? COLOR[next.ours ? 'us' : 'them'] : dp.players.us.some((p) => p.p.key === lens) ? COLOR.us : COLOR.them;
  return (
    <div className={cn(heat && 'pp-heat')} style={{ width: w }}>
      <label className="flex items-center gap-2 h-[38px] mb-1.5" style={{ borderBottom: '1px solid var(--line-strong)' }}>
        <Search className="w-4 h-4 shrink-0" style={MUTED} />
        <input ref={field} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Zacznij pisać nazwę bohatera, Enter wybiera" className="flex-1 min-w-0 bg-transparent outline-none text-[15px]" style={{ color: 'var(--ink)' }}
          onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setQ(''); field.current?.blur(); return; } e.stopPropagation(); if (e.key === 'Enter' && first !== undefined) play(first); }} />
        {first !== undefined && <b className="text-[14px]">{heroName(first)}</b>}
      </label>
      <div className="grid grid-cols-4" style={{ columnGap: side }}>
        {ATTR.map((g) => (
          <div key={g.a} className="min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="flex items-center gap-1.5 text-[13px] font-bold" style={{ height: top - 4, color: ATTR_COLOR[g.a] }}><img src={`https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/icons/hero_${g.icon}.png`} alt="" className="w-4 h-4" />{g.label}</span>
            <div className="grid" style={{ gridTemplateColumns: `repeat(${per}, ${tw}px)`, gap }}>
              {heroes.filter((id) => heroAttr(id) === g.a).map((id) => { const off = taken.has(id); const x = off ? undefined : lit.get(id); return (
                <Tip key={id} passive tip={<TipText title={heroName(id)}>{off ? 'już w drafcie' : x?.text}</TipText>} className="block"><button type="button" aria-label={heroName(id)} disabled={off || next.done} className="pp-tile block w-full" data-hot={x ? '' : undefined} data-miss={hit(id) ? undefined : ''} style={{ ['--c' as string]: color, ['--v' as string]: x?.v ?? 0, height: th, outline: id === first ? '3px solid var(--ink)' : undefined }} onClick={() => play(id)}><HeroWide heroId={id} width="100%" />{x && <i />}</button></Tip>
              ); })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// -- The cheat sheet ------------------------------------------------------------------------------------------------------------

function AddHero({ skip, add, h, name }: { skip: number[]; add: (hero: number) => void; h: number; name: string }) {
  const { input } = usePrep();
  const [q, setQ] = useState('');
  const list = [...(input?.meta.keys() ?? [])].filter((id) => !skip.includes(id) && (!q || plain(heroName(id)).includes(plain(q)))).sort((a, b) => heroName(a).localeCompare(heroName(b))).slice(0, 40);
  return (
    <Pop width={390} title={`Dodaj bohatera, którym zagra ${name}`} className="grid place-items-center shrink-0 outline-none hover:text-[color:var(--ink)]" style={{ height: h, width: h, color: 'var(--ink-muted)' }} button={<Plus className="w-6 h-6" />}>
      {(close) => <><b className="block mb-1">Dodaj bohatera, którym zagra {name}</b><input value={q} onChange={(e) => setQ(e.target.value)} className="pp-input mb-3" placeholder="Nazwa bohatera" onKeyDown={(e) => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter' && list[0] != null) { add(list[0]); close(); } }} />
        <div className="grid grid-cols-5 gap-2 max-h-[300px] overflow-y-auto nav-scroll">{list.map((id) => <button key={id} type="button" title={heroName(id)} className="outline-none hover:brightness-125 focus-visible:outline-2" onClick={() => { add(id); close(); }}><HeroWide heroId={id} width="100%" className="block" /><Big text={heroName(id)} max={12} min={7.5} style={{ color: 'var(--ink)', fontFamily: 'inherit', fontWeight: 400 }} /></button>)}</div></>}
    </Pop>
  );
}
/** A team's order of picks and heroes, to be put right by a captain who knows better. */
export function OrderEdit({ side, h, n = 5 }: { side: SideKey; h: number; n?: number }) {
  const dp = usePrep();
  const { list } = useOrder(side);
  const line = useLine(side);
  const edits = dp.editsOf(side);
  const changed = !!(edits.order || Object.values(edits.out ?? {}).some((x) => x.length) || Object.values(edits.add ?? {}).some((x) => x.length));
  const row = Math.min(118, (h - 30) / 5);
  const keys = list.map((o) => o.pm.p.key);
  const move = (k: number, d: -1 | 1) => { const next = [...keys]; [next[k], next[k + d]] = [next[k + d], next[k]]; mist(() => dp.setPickOrder(side, next)); };
  return (
    <div>
      {list.map((o, k) => {
        const m = line.find((x) => x.slot.key === o.pm.p.key);
        const heroes = topHeroes(o.pm, n);
        if (!m) return null;
        const hw = `min(${(row - 28) * 1.78}px, ${100 / (n + 0.7)}%)`;
        return (
          <div key={o.pm.p.key} className="pp-row flex items-center gap-3" style={{ height: row }}>
            <b className="font-logik-extended-bold tabular-nums text-[24px] w-6 text-right" style={{ color: COLOR[side] }}>{k + 1}</b>
            <span className="flex flex-col"><button type="button" className="pp-num" disabled={!k} aria-label={`${m.name} wybiera wcześniej`} onClick={() => move(k, -1)}><ChevronUp className="w-4 h-4" /></button><button type="button" className="pp-num" disabled={k === list.length - 1} aria-label={`${m.name} wybiera później`} onClick={() => move(k, 1)}><ChevronDown className="w-4 h-4" /></button></span>
            <Face p={{ name: m.name, avatar: m.slot.avatar }} size={Math.min(48, row - 18)} />
            <span className="w-[21%] shrink-0 min-w-0"><Nick m={m} max={18} style={{ color: 'var(--ink)' }} /><span className="flex items-center gap-2 text-[13px] mt-0.5" style={MUTED}><RoleIcon role={m.slot.role ?? null} /><DataDot pm={o.pm} /></span></span>
            <span className="flex-1 min-w-0 flex items-center gap-2">{heroes.map((id) => <span key={id} className="relative block min-w-0" style={{ width: hw }}><Tip passive tip={<HeroNote pm={o.pm} hero={id} />} className="block"><HeroWide heroId={id} width="100%" className="block" /><span className="block mt-0.5 text-center"><Big text={heroName(id)} max={12.5} min={7} style={{ color: 'var(--ink)', fontFamily: 'inherit', fontWeight: 400 }} /></span></Tip><button type="button" className="pp-x" title={`${m.name} nie zagra: ${heroName(id)}`} aria-label={`${m.name} nie zagra: ${heroName(id)}`} onClick={() => dp.setHeroOut(side, o.pm.p.key, id)}><X className="w-4 h-4" /></button></span>)}<AddHero skip={heroes} add={(id) => dp.addHero(side, o.pm.p.key, id)} h={Math.min(48, row - 20)} name={m.name} /></span>
          </div>
        );
      })}
      <div className="h-[30px] flex items-center">{changed && <Restore onClick={() => mist(() => dp.resetEdits(side))}>Przywróć przewidywania</Restore>}</div>
    </div>
  );
}
/** The text for the team's Discord, for both ways the draft can start. */
export function SheetText({ h, className }: { h?: number; className?: string }) {
  const sheet = useCheatSheet();
  const [done, setDone] = useState(false);
  if (!sheet) return null;
  const copy = () => { navigator.clipboard?.writeText(sheet.text).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }).catch(() => {}); };
  return (
    <div className={cn('flex flex-col', className)} style={{ height: h }}>
      <div className="pp-sheet flex-1 min-h-0 overflow-y-auto nav-scroll pr-2"><SheetLines lines={sheet.lines} /></div>
      <button type="button" className="sx-btn mt-3 shrink-0" onClick={copy}>{done ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{done ? 'Skopiowano' : 'Kopiuj na Discorda'}</button>
    </div>
  );
}
/** The sheet as a view of its own: a team's order to correct, and the text. */
export function SheetView({ w, h }: { w: number; h: number }) {
  const dp = usePrep();
  const [side, setSide] = useState<SideKey>('them');
  return (
    <div className="grid gap-x-12" style={{ gridTemplateColumns: `minmax(0, 1fr) ${Math.min(620, w * 0.36)}px` }}>
      <div className="min-w-0"><Words className="h-[40px]" items={[['them', dp.them?.name ?? 'Rywale'], ['us', dp.us?.name ?? 'My']] as const} on={side} pick={setSide} /><OrderEdit side={side} h={h - 44} n={w < 1150 ? 4 : 5} /></div>
      <SheetText h={h} />
    </div>
  );
}

// -- Help, the first screen, the phone -----------------------------------------------------------------------------------------------

const SEEN = 'nav-prep-seen';
export function useHelp(): [boolean, () => void, () => void] {
  const [open, setOpen] = useState(false);
  useEffect(() => { try { if (!localStorage.getItem(SEEN)) setOpen(true); } catch { /* no storage */ } }, []);
  return [open, () => setOpen(true), () => { setOpen(false); try { localStorage.setItem(SEEN, '1'); } catch { /* no storage */ } }];
}
export function Help({ close, steps }: { close: () => void; steps: readonly (readonly [string, string])[] }) {
  useEffect(() => { const on = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }; window.addEventListener('keydown', on, true); return () => window.removeEventListener('keydown', on, true); }, [close]);
  return (
    <div className="pp-intro" role="dialog" aria-label="Jak przygotować się do meczu" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="w-full max-w-[920px]">
        <Big text="Jak przygotować się do meczu" max={40} min={20} />
        <dl className="mt-6 grid grid-cols-2 gap-x-12">{steps.map(([a, b]) => <div key={a} className="py-3" style={{ borderTop: '1px solid var(--line-strong)' }}><dt className="font-bold text-[16px]">{a}</dt><dd className="mt-0.5" style={MUTED}>{b}</dd></div>)}
          <div className="py-3" style={{ borderTop: '1px solid var(--line-strong)' }}><dt className="font-bold text-[16px]">Skąd dane</dt><dd className="mt-0.5" style={MUTED}>Gry w tym turnieju, inne mecze ligowe i rankedy. Nowsze gry i gry na pozycji z turnieju ważą więcej. Procenty to szacunki, nie pewniki.</dd></div>
          <div className="py-3" style={{ borderTop: '1px solid var(--line-strong)' }}><dt className="font-bold text-[16px]">Ile wiemy o graczu</dt><dd className="mt-0.5 flex flex-wrap gap-x-5" style={MUTED}>{(['good', 'ok', 'low', 'none'] as const).map((l) => <span key={l} className="pp-data"><i data-level={l} />{{ good: 'dużo', ok: 'średnio', low: 'mało', none: 'nic, np. prywatny profil' }[l]}</span>)}</dd></div>
        </dl>
        <button type="button" autoFocus className="sx-btn mt-6" onClick={close}>Zaczynamy</button>
      </div>
    </div>
  );
}

/** Nothing is chosen until the captain says so: their next match in one click, or any two teams. */
export function Start({ h, w, phone, color }: { h: number; w: number; phone: boolean; color: (id: string) => string }) {
  const dp = usePrep();
  const by = (id: string | undefined) => dp.teams.find((x) => x.id === id) ?? null;
  const next = dp.captainNext;
  const rival = dp.captainTeam && next ? by(next.teamA === dp.captainTeam.id ? next.teamB : next.teamA) : null;
  const ours = dp.us ? dp.nextOf(dp.us.id) : null;
  const near = ours && dp.us ? (ours.teamA === dp.us.id ? ours.teamB : ours.teamA) : undefined;
  if (phone) return (
    <div className="flex flex-col gap-6 pb-8">
      {rival && next && <button type="button" className="sx-btn !min-h-[64px]" onClick={() => mist(() => dp.setPair(dp.captainTeam!.id, rival.id))}><Crest x={rival} size={32} />Twój następny mecz: {rival.name}</button>}
      {(['us', 'them'] as const).map((side) => <div key={side}><b style={{ color: COLOR[side] }}>{side === 'us' ? 'Moja drużyna' : 'Rywal'}</b>{dp.teams.map((x) => <button key={x.id} type="button" className="pp-opt" disabled={x.id === (side === 'us' ? dp.them : dp.us)?.id} aria-pressed={x.id === (side === 'us' ? dp.us : dp.them)?.id} onClick={() => mist(() => (side === 'us' ? dp.setUs(x.id) : dp.setThem(x.id)))}><Crest x={x} size={28} /><span className="flex-1">{x.name}</span><span className="tabular-nums" style={MUTED}>{Math.round(dp.elo.get(x.id) ?? 1500)}</span></button>)}</div>)}
    </div>
  );
  const row = (h - (rival ? 210 : 130)) / 2 - 58;
  const narrow = w / dp.teams.length;
  const band = (side: SideKey) => {
    const [value, other] = side === 'us' ? [dp.us, dp.them] : [dp.them, dp.us];
    return (
      <section>
        <div className="flex items-baseline gap-4 h-[46px]"><b className="text-[15px]" style={{ color: COLOR[side] }}>{side === 'us' ? 'Moja drużyna' : 'Rywal'}</b><span className="font-logik-extended-bold text-[24px] leading-none">{value?.name ?? ''}</span></div>
        <div className="pp-pick" data-some={value ? '' : undefined} style={{ height: row, marginInline: row * 0.106 }}>
          {dp.teams.map((x) => { const note = side === 'us' ? (x.id === dp.captainTeam?.id ? 'twoja' : '') : x.id === near ? 'najbliższy' : ''; return (
            <button key={x.id} type="button" title={x.name} aria-label={x.name} aria-pressed={x.id === value?.id} disabled={x.id === other?.id} style={{ ['--c' as string]: color(x.id) }} onClick={() => mist(() => (side === 'us' ? dp.setUs(x.id) : dp.setThem(x.id)))}>
              <span><Crest x={x} size={Math.min(76, narrow * 0.56, row * 0.42)} /><span className="block w-full px-2 text-center"><Big text={narrow > 105 ? x.name : x.tag || x.name} max={16} min={8} lines={narrow > 105 ? 2 : 1} style={{ color: '#fff' }} /></span><span className="text-[13px] tabular-nums text-white/75">{note ? <b className="text-white">{note}</b> : Math.round(dp.elo.get(x.id) ?? 1500)}</span></span>
            </button>
          ); })}
        </div>
      </section>
    );
  };
  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between pt-3 pb-6">
      <div className="flex items-center gap-8 h-[56px]"><Back /><h2 className="font-logik-extended-bold text-[34px] leading-none">Przygotowanie do meczu</h2>{!dp.loggedIn && <span className="ml-auto" style={MUTED}>Zaloguj się jako kapitan, a swój najbliższy mecz wybierzesz jednym kliknięciem.</span>}</div>
      {rival && next && (
        <button type="button" onClick={() => mist(() => dp.setPair(dp.captainTeam!.id, rival.id))} className="group flex items-center gap-5 h-[70px] px-6 text-left text-white outline-none hover:brightness-125 focus-visible:outline-2" style={{ background: `linear-gradient(90deg, color-mix(in srgb, ${color(dp.captainTeam!.id)} 70%, #0e0e12), color-mix(in srgb, ${color(rival.id)} 70%, #0e0e12))` }}>
          <Crest x={dp.captainTeam} size={46} /><span className="font-logik-extended-bold text-[22px]">{dp.captainTeam!.name}</span><span className="flex-1 text-center"><b className="block text-[16px]">Twój następny mecz</b><span className="text-white/80">{whenText(next.scheduledFor)}{next.bestOf ? `, Bo${next.bestOf}` : ''}</span></span><span className="font-logik-extended-bold text-[22px]">{rival.name}</span><Crest x={rival} size={46} />
        </button>
      )}
      {band('us')}{band('them')}
    </div>
  );
}

/** On a phone: who they are and the cheat sheet, to read on the go; the draft needs a computer. */
export function Phone() {
  const dp = usePrep();
  const [view, setView] = useState<'rivals' | 'drafts' | 'sheet'>('rivals');
  const { list } = useOrder('them');
  const line = useLine('them');
  return (
    <div className="pb-8">
      <div className="flex items-center gap-3"><TeamButton side="us" size={34} width={96} max={17} /><span style={MUTED}>vs</span><TeamButton side="them" size={34} width={96} max={17} /></div>
      <MatchInfo className="mt-2" />
      <Loading />
      <Words big className="my-3" items={[['rivals', 'Rywale'], ['drafts', 'Drafty'], ['sheet', 'Ściąga']] as const} on={view} pick={setView} />
      {view === 'rivals' && list.map((o) => { const m = line.find((x) => x.slot.key === o.pm.p.key); return m && (
        <div key={o.pm.p.key} className="py-3" style={{ borderBottom: '1px solid var(--line)' }}>
          <div className="flex items-center gap-3"><Face p={{ name: m.name, avatar: m.slot.avatar }} size={44} /><span className="flex-1 min-w-0"><Nick m={m} max={18} style={{ color: 'var(--ink)' }} /><span className="flex items-center gap-2 text-[13px]" style={MUTED}><RoleIcon role={m.slot.role ?? null} />{m.facts.join(', ')}<DataDot pm={o.pm} /></span></span><span className="text-right text-[13px]" style={MUTED}>{o.k + 1}. pick</span></div>
          <div className="mt-2 grid grid-cols-5 gap-1.5">{topHeroes(o.pm, 5).map((id) => { const { g } = gamesOf(o.pm, id); return <span key={id} className="min-w-0"><HeroWide heroId={id} width="100%" className="block" /><Big text={heroName(id)} max={12} min={7.5} style={{ color: 'var(--ink)', fontFamily: 'inherit', fontWeight: 400 }} /><span className="block text-[12px]" style={MUTED}>{g ? count(g, 'gra', 'gry', 'gier') : 'meta'}</span></span>; })}</div>
        </div>); })}
      {view === 'drafts' && <PhoneDrafts />}
      {view === 'sheet' && <SheetText />}
      <p className="mt-5 text-[13px]" style={MUTED}>Plan banów i symulacja draftu czekają na komputerze.</p>
      {!dp.loggedIn && <p className="mt-1 text-[13px]" style={MUTED}>Zaloguj się jako kapitan, a narzędzie samo wybierze twój mecz.</p>}
    </div>
  );
}
function PhoneDrafts() {
  const x = useTheirDrafts();
  if (!x?.rows.length) return <p style={MUTED}>Nie zagrali jeszcze w tym turnieju.</p>;
  return <div className="flex flex-col gap-5"><Tally title="Banują najczęściej" items={x.bans.slice(0, 5)} w={62} /><Tally title="Wybierają najczęściej" items={x.picks.slice(0, 5)} w={62} /><Tally title="Pierwszy pick" items={x.first} w={62} /></div>;
}
export { Figure, Shares, Why };
