'use client';

// Match preparation in five versions (the owner's second round of WP-98). Each can do everything the live
// tool can; they differ in what stands beside what, and so in the moment they serve best.

import { ArrowRight } from 'lucide-react';
import React, { useState } from 'react';
import { useDraftView } from '@/components/draft-prep/state';
import {
  Big, COLOR, Crest, DataDot, Face, Figure, HeroNote, HeroWide, MUTED, Nick, PlanNote, RoleIcon, Shares, SourcePick, Tip, TipText, Why, Words, cn, count, heroName, mist, pct, roleLabel, topHeroes,
  useAdvice, useBox, useLine, useOrder, usePlan, usePrep, useStored, useTheirDrafts, useTurnOf, type Idea, type Lens, type Man, type PlanStep, type SideKey,
} from './base';
import { Board, Chance, CmHelp, DraftTools, Facts, Final, Head, Help, Ideas, Likely, Loading, MatchInfo, Move, OrderEdit, PlanColumns, Pool, SheetText, SheetView, SlotPop, Standins, StartPick, StepPop, Stops, Strip, TeamButton, TheirDrafts, Turn, Back, stepColor, useHelp } from './parts';

export interface V { w: number; h: number; color: (id: string | undefined) => string }

/** The rest of the page's height, measured. */
function Body({ children, className }: { children: (h: number, w: number) => React.ReactNode; className?: string }) {
  const [ref, box] = useBox<HTMLDivElement>();
  return <div ref={ref} className={cn('flex-1 min-h-0 relative', className)}>{box.h > 0 && children(box.h, box.w)}</div>;
}
const title = 'font-logik-extended-bold leading-none whitespace-nowrap';
const drafted = (n: number) => (n ? `Ich drafty: ${n}` : 'Ich drafty');

/** A player whole: hero, name, facts, pool, bans. The hero stands on the page, behind nothing. */
function Portrait({ m, w, h, stops = true }: { m: Man; w: number; h: number; stops?: boolean }) {
  const side = Math.min(270, w * 0.25);
  const hero = topHeroes(m.pm, 1)[0] ?? 0;
  const top = Math.min(190, h * 0.27);
  const them = m.side === 'them' && stops;
  return (
    <div className="flex gap-9" style={{ height: h }}>
      <div className="flex-1 min-w-0">
        <div className="relative flex items-center gap-5" style={{ height: top }}>
          <Face p={{ name: m.name, avatar: m.slot.avatar }} size={Math.min(104, top - 40)} />
          <div className="min-w-0" style={{ width: `calc(100% - ${top * 1.9 + 130}px)` }}>
            <Nick m={m} max={44} min={16} />
            <span className="flex flex-wrap items-center gap-x-4 gap-y-0.5 mt-1.5 text-[14.5px]"><span className="inline-flex items-center gap-1.5"><RoleIcon role={m.slot.role ?? null} plain />{roleLabel(m.slot.role)}</span><Turn side={m.side} id={m.slot.key} /></span>
            <span className="flex flex-wrap items-center gap-x-4 mt-1"><Facts m={m} /><DataDot pm={m.pm} words /></span>
            <Tip passive tip={<Why pm={m.pm} />} className="block mt-2.5"><Shares pm={m.pm} w={Math.min(300, w * 0.3)} h={5} /></Tip>
          </div>
          <span key={hero} className="absolute right-0 bottom-0 block ov-up" style={{ width: top * 1.6, height: top }}><Figure heroId={hero} w={640} lead wide={1.2} className="ov-shade ov-melt" /></span>
        </div>
        <Pool pm={m.pm} h={h - top} cols={w < 900 ? 50 : 72} />
      </div>
      {them && <div className="shrink-0" style={{ width: side }}><b className="flex items-center h-[38px]">Jak go wyłączyć</b><Stops pm={m.pm} h={h - 44} w={side} /></div>}
    </div>
  );
}

// == 1. Odprawa: five chapters, one after another ===========================================================================

const CHAPTERS = [['lineups', 'Składy'], ['rivals', 'Rywale'], ['plan', 'Plan draftu'], ['draft', 'Symulacja'], ['sheet', 'Ściąga']] as const;
const HELP_1 = [['Składy', 'Kto zagra po obu stronach. „Zmień” wstawi stand-ina, a nick prowadzi do Dotabuffa.'], ['Rywale', 'Każdy gracz osobno: czym gra, kiedy wybiera i co mu zbanować. Obok ich drafty z turnieju.'], ['Plan draftu', 'Cały draft krok po kroku: nasze najlepsze ruchy i ich najbardziej prawdopodobne.'], ['Symulacja', 'Klikaj bohaterów, a narzędzie podpowie nasz ruch i przewidzi ich.'], ['Ściąga', 'Popraw kolejność i bohaterów, jeśli wiesz lepiej, i skopiuj tekst na Discorda.']] as const;

function Duel({ h, w }: { h: number; w: number }) {
  const [us, them] = [useLine('us'), useLine('them')];
  const row = Math.min(178, h / 5);
  const mid = 118;
  const fig = Math.min(200, w * 0.105);
  const pics = w > 1500 ? 4 : 3;
  const half = (m: Man | undefined, right: boolean) => m && (
    <div className={cn('min-w-0 flex items-center gap-4 h-full', right && 'flex-row-reverse text-right')}>
      <Face p={{ name: m.name, avatar: m.slot.avatar }} size={Math.min(74, row - 34)} />
      <div className="flex-1 min-w-0">
        <span className={cn('flex items-baseline gap-3', right && 'flex-row-reverse')}><span className="min-w-0 flex-1"><Nick m={m} max={25} min={11} className={right ? '[&>span]:text-right' : ''} /></span></span>
        <Facts m={m} right={right} />
        <span className={cn('flex items-center gap-4 mt-1', right && 'flex-row-reverse')}><DataDot pm={m.pm} words /><Shares pm={m.pm} w={84} /><SlotPop m={m}>Zmień</SlotPop></span>
      </div>
      <Likely pm={m.pm} n={pics} w={Math.min(86, w * 0.043)} right={right} />
      <span className="relative block shrink-0 ov-up" style={{ width: fig, height: row * 0.98, ['--i' as string]: m.i }}><Figure heroId={topHeroes(m.pm, 1)[0] ?? 0} w={640} wide={1.15} className="ov-shade ov-melt" /></span>
    </div>
  );
  return (
    <div>{us.map((m, i) => (
      <div key={m.slot.key} className="pp-row grid items-center" style={{ height: row, gridTemplateColumns: `minmax(0, 1fr) ${mid}px minmax(0, 1fr)` }}>
        {half(m, false)}<span className="flex flex-col items-center gap-1.5 text-center text-[13px]" style={MUTED}><RoleIcon role={m.slot.role ?? null} plain className="!w-6 !h-6" />{roleLabel(m.slot.role)}</span>{half(them[i], true)}
      </div>))}</div>
  );
}
function Rivals({ w, h }: { w: number; h: number }) {
  const line = useLine('them');
  const [at, setAt] = useState(0);
  const m = line[at] ?? line[0];
  const row = Math.min(150, h / 5);
  const col = Math.min(330, w * 0.19);
  if (!m) return null;
  return (
    <div className="flex gap-10">
      <div data-keep="" className="shrink-0" style={{ width: col, ['--c' as string]: COLOR.them }}>{line.map((x) => (
        <button key={x.slot.key} type="button" className="pp-side flex items-center gap-3 pl-3" data-on={x.i === m.i ? '' : undefined} style={{ height: row, display: 'flex' }} onClick={() => { if (x.i !== m.i) mist(() => setAt(x.i)); }}>
          <Face p={{ name: x.name, avatar: x.slot.avatar }} size={Math.min(58, row - 30)} /><span className="flex-1 min-w-0"><Big text={x.name} max={20} min={10} /><span className="flex items-center gap-2 mt-1 text-[13px]" style={MUTED}><RoleIcon role={x.slot.role ?? null} /><Turn side="them" id={x.slot.key} /><DataDot pm={x.pm} /></span></span>
        </button>))}</div>
      <div className="flex-1 min-w-0"><Portrait key={m.slot.key} m={m} w={w - col - 40} h={h} /></div>
    </div>
  );
}
function Bench({ w, h, strip = true }: { w: number; h: number; strip?: boolean }) {
  const a = useAdvice(8);
  const plan = usePlan('now');
  const left = w * 0.36;
  const top = strip ? 74 : 0;
  return (
    <div>
      {strip && <div style={{ height: top }}><Strip w={w} plan={plan} max={90} /></div>}
      <div className="flex items-center gap-8 h-[58px]"><span className={cn(title, 'text-[28px]')} style={{ color: stepColor(a) }}>{a.title}</span><Chance className="flex-1" big={24} /><DraftTools /></div>
      <div className="flex gap-9 pt-2"><div style={{ width: left }}><b className="block h-[30px]">{a.done ? 'Składy' : a.ask}</b>{a.done ? <Final h={h - top - 100} /> : <Ideas a={a} h={h - top - 100} />}</div><Board w={w - left - 36} h={h - top - 66} /></div>
    </div>
  );
}
export function Odprawa({ w }: V) {
  const [help, show, hide] = useHelp();
  const [at, setAt] = useStored<(typeof CHAPTERS)[number][0]>('v1', 'lineups');
  const [sub, setSub] = useState<'players' | 'drafts'>('players');
  const plan = usePlan('empty');
  const theirs = useTheirDrafts();
  const k = CHAPTERS.findIndex((c) => c[0] === at);
  return (
    <>
      <Head help={show} /><Loading />
      <div className="flex items-center gap-10 h-[54px] shrink-0">
        <Words big items={CHAPTERS} on={at} pick={setAt} />
        {at === 'rivals' && <Words className="pl-8 border-l border-[color:var(--line-strong)]" items={[['players', 'Gracze'], ['drafts', drafted(theirs?.rows.length ?? 0)]] as const} on={sub} pick={setSub} />}
        {CHAPTERS[k + 1] && <button type="button" className="sx-btn ml-auto !min-h-[38px]" onClick={() => mist(() => setAt(CHAPTERS[k + 1][0]))}>{CHAPTERS[k + 1][1]}<ArrowRight className="w-4 h-4" /></button>}
      </div>
      <Body className="pb-3">{(h) => at === 'lineups' ? <Duel h={h - 12} w={w} /> : at === 'rivals' ? (sub === 'players' ? <Rivals w={w} h={h - 12} /> : <TheirDrafts w={w} h={h - 12} />) : at === 'plan' ? <PlanColumns plan={plan} h={h - 12} /> : at === 'draft' ? <Bench w={w} h={h - 12} /> : <SheetView w={w} h={h - 12} />}</Body>
      {help && <Help close={hide} steps={HELP_1} />}
    </>
  );
}

// == 2. Pulpit: the second monitor. Both fives always in sight, the draft on top ==============================================

const HELP_2 = [['Po bokach', 'Rywale z lewej, my z prawej: co mają jeszcze wolnego i kiedy wybierają. Po picku widać ich bohatera.'], ['Na górze', 'Draft krok po kroku. Blade ruchy to plan od tego miejsca; klik w zagrany krok pozwala wrócić.'], ['Draft', 'Klikaj to, co dzieje się w grze. Obok podpowiedzi na ten krok.'], ['Gracz', 'Kliknij kogokolwiek z boku, by zobaczyć całą jego pulę i bany na niego.'], ['Ściąga', 'Popraw kolejność i bohaterów i skopiuj tekst na Discorda.']] as const;

function Roster({ side, h, on, pick, w }: { side: SideKey; h: number; on?: string; pick: (key: string) => void; w: number }) {
  const line = useLine(side);
  const view = useDraftView();
  const turn = useTurnOf(side);
  const dp = usePrep();
  const heroOf = (key: string) => [...(view?.owner.entries() ?? [])].find(([, k]) => k === key)?.[0];
  const row = Math.min(176, h / 5);
  const n = row > 128 ? 4 : 4;
  const hw = (w - 24 - (n - 1) * 6) / n;
  return (
    <div className="shrink-0" style={{ width: w, ['--c' as string]: COLOR[side] }}>{line.map((m) => {
      const hero = heroOf(m.slot.key);
      const t = turn(m.slot.key);
      return (
        <div key={m.slot.key} className="pp-side" data-on={on === m.slot.key ? '' : undefined} style={{ height: row }}>
          <button type="button" aria-label={`Pokaż: ${m.name}`} className="absolute inset-0 w-full outline-none focus-visible:outline-2" onClick={() => pick(m.slot.key)} />
          <div className="relative pointer-events-none px-3 h-full flex flex-col justify-center [&_a]:pointer-events-auto [&_.w-tip]:pointer-events-auto">
            <span className="flex items-center gap-2.5"><Face p={{ name: m.name, avatar: m.slot.avatar }} size={36} /><span className="flex-1 min-w-0 leading-tight"><Nick m={m} max={17} min={9} /><span className="flex items-center gap-2 text-[12.5px]" style={m.origin ? { color: 'var(--mark)' } : MUTED}><RoleIcon role={m.slot.role ?? null} plain className="!w-3.5 !h-3.5" /><span className="truncate">{m.origin ?? (hero != null ? heroName(hero) : t ? `${t.n}. pick (${pct(t.p)})` : m.facts[0])}</span></span></span><span className="w-tip"><DataDot pm={m.pm} /></span></span>
            <span className="w-tip block mt-2">{hero != null ? <span className="relative flex items-end gap-3"><HeroWide heroId={hero} width={Math.min(w * 0.62, (row - 62) * 1.78)} className="block" /><Tip passive tip="Ile gier wygrywa tym bohaterem, po uwzględnieniu liczby gier" className="font-logik-extended-bold tabular-nums text-[22px] leading-none">{pct(m.pm.strength(hero))}</Tip></span> : <Likely pm={m.pm} n={n} w={hw} free={new Set(dp.steps.filter((x): x is number => x != null))} />}</span>
          </div>
        </div>
      );
    })}</div>
  );
}
export function Pulpit({ w }: V) {
  const [help, show, hide] = useHelp();
  const [at, setAt] = useStored<'draft' | 'player' | 'plan' | 'drafts' | 'sheet'>('v2', 'draft');
  const [who, setWho] = useState('');
  const a = useAdvice(8);
  const now = usePlan('now');
  const empty = usePlan('empty');
  const theirs = useTheirDrafts();
  const all = [...useLine('them'), ...useLine('us')];
  const m = all.find((x) => x.slot.key === who) ?? all[0];
  const side = Math.min(330, Math.max(216, w * 0.165));
  const mid = w - side * 2 - 64;
  const open = (key: string) => mist(() => { setWho(key); setAt('player'); });
  return (
    <>
      <Head help={show} /><Loading />
      <div className="h-[74px] shrink-0 flex items-center"><Strip w={w} plan={now} max={96} /></div>
      <Body className="pb-3">{(h) => (
        <div className="flex gap-8">
          <Roster side="them" h={h - 12} w={side} on={at === 'player' ? m?.slot.key : undefined} pick={open} />
          <div className="min-w-0" style={{ width: mid }}>
            <div className="flex items-center gap-8 h-[46px]"><Words big items={[['draft', 'Draft'], ['player', 'Gracz'], ['plan', 'Plan'], ['drafts', drafted(theirs?.rows.length ?? 0)], ['sheet', 'Ściąga']] as const} on={at} pick={setAt} /><span className="flex-1" /><DraftTools help={w > 1300} /></div>
            {at === 'draft' ? <div>
              <div className="flex items-center gap-8 h-[54px]"><span className={cn(title, 'text-[27px]')} style={{ color: stepColor(a) }}>{a.title}</span><span className="text-[15px]" style={MUTED}>{a.ask}</span><Chance className="ml-auto" w={Math.min(320, mid * 0.38)} big={22} /></div>
              {a.done ? <Final h={h - 130} /> : <Ideas a={a} cols={2} h={Math.min(272, h * 0.36)} max={68} />}
              {!a.done && <div className="mt-3"><Board w={mid} h={h - 46 - 54 - Math.min(272, h * 0.36) - 24} /></div>}
            </div> : at === 'player' && m ? <Portrait key={m.slot.key} m={m} w={mid} h={h - 58} /> : at === 'plan' ? <PlanColumns plan={empty} h={h - 58} compact /> : at === 'drafts' ? <TheirDrafts w={mid} h={h - 58} /> : <SheetView w={mid} h={h - 58} />}
          </div>
          <Roster side="us" h={h - 12} w={side} on={at === 'player' ? m?.slot.key : undefined} pick={open} />
        </div>)}</Body>
      {help && <Help close={hide} steps={HELP_2} />}
    </>
  );
}

// == 3. Pasy: their five as stripes, the open one tells everything ==============================================================

const STEPS = [['players', 'Gracze'], ['drafts', 'Ich drafty'], ['plan', 'Plan'], ['draft', 'Draft'], ['sheet', 'Ściąga']] as const;
type Step3 = (typeof STEPS)[number][0];
const HELP_3 = [['Gracze', 'Każdy pas to gracz. Otwarty mówi, czym gra, kiedy wybiera i co mu zbanować. Obok przełączysz na naszych.'], ['Ich drafty', 'Co banują i wybierają najczęściej oraz ich ostatnie gry krok po kroku.'], ['Plan', 'Cały draft, zanim się zacznie: nasze najlepsze ruchy i ich najbardziej prawdopodobne. Sprawdź oba warianty: gdy zaczynamy my i gdy zaczynają oni.'], ['Draft', 'Klikaj bohaterów, a narzędzie podpowie nasz ruch i przewidzi ich. Pasek na dole zostaje na każdym kroku; zagrany ruch można w nim cofnąć albo przypisać innemu graczowi.'], ['Ściąga', 'Popraw kolejność i bohaterów i skopiuj tekst na Discorda.']] as const;
/** The way through the preparation: five bands leaning like the stripes, what is behind you tinted, and the next step always at the right end. */
function Way({ at, go, children }: { at: Step3; go: (x: Step3) => void; children?: React.ReactNode }) {
  const k = STEPS.findIndex((x) => x[0] === at);
  const next = STEPS[k + 1];
  return (
    <nav aria-label="Kroki przygotowania" className="flex items-center gap-7 h-[62px] shrink-0">
      <ol data-keep="" className="pp-way">{STEPS.map(([id, label], i) => <li key={id}><button type="button" aria-current={i === k ? 'step' : undefined} data-past={i < k ? '' : undefined} onClick={() => { if (i !== k) mist(() => go(id)); }}><span>{label}</span></button></li>)}</ol>
      {children}
      {next && <button type="button" className="sx-btn ml-auto shrink-0 !min-h-[40px]" onClick={() => mist(() => go(next[0]))}>Dalej: {next[1]}<ArrowRight className="w-4 h-4" /></button>}
    </nav>
  );
}
const TAN = Math.tan((12 * Math.PI) / 180);
function Stripes({ side, w, h, color }: { side: SideKey; w: number; h: number; color: string }) {
  const line = useLine(side);
  const { list } = useOrder(side);
  const [at, setAt] = useState(0);
  const lean = TAN * h;
  const room = w - lean;
  const wide = Math.min(room * 0.6, side === 'them' ? 1080 : 860);
  const thin = (room - wide - 12) / 4;
  const sheet = wide - 52;
  const bans = side === 'them' ? Math.min(290, sheet * 0.29) : 0;
  const edge = (up: number) => ({ transform: `translateX(${TAN * up}px)` });
  return (
    <div data-keep="" className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: h }}>
      <div className="absolute inset-y-0" style={{ left: lean / 2, width: room, transform: 'skewX(-12deg)' }}>
        {line.map((m, k) => {
          const open = k === at;
          const left = k * (thin + 3) + (k > at ? wide - thin : 0);
          const hero = topHeroes(m.pm, 1)[0] ?? 0;
          const style = { left, width: open ? wide : thin, ['--c' as string]: `color-mix(in srgb, ${color} ${100 - k * 9}%, #000)` } as React.CSSProperties;
          const o = list.find((x) => x.pm.p.key === m.slot.key);
          if (!open) return (
            <button key={m.slot.key} type="button" className="pp-pas" style={style} aria-label={m.name} onClick={() => mist(() => setAt(k))}>
              <span className="absolute inset-y-0" style={{ left: -lean / 2, right: -lean / 2, transform: 'skewX(12deg)' }}>
                <span className="absolute" style={{ left: lean * 0.56 - thin * 0.12, width: thin * 1.24, top: h * 0.16, height: h * 0.52 }}><Figure heroId={hero} w={640} wide={1.1} className="ov-shade" /></span>
                <span className="absolute text-center" style={{ left: lean * 0.12, width: thin, bottom: 18 }}><span className="inline-block"><Face p={{ name: m.name, avatar: m.slot.avatar }} size={46} /></span><span className="block px-2 mt-1.5"><Big text={m.name} max={22} min={7} /></span><span className="flex items-center justify-center gap-2 mt-1 text-[13px]" style={MUTED}><RoleIcon role={m.slot.role ?? null} plain />{o ? `${o.k + 1}. pick` : ''}<DataDot pm={m.pm} /></span></span>
              </span>
            </button>);
          return (
            <div key={m.slot.key} className="pp-pas" style={style}>
              <div className="absolute inset-y-0" style={{ left: -lean / 2, width: wide + lean, transform: 'skewX(12deg)' }}>
                <div className="absolute flex items-center gap-5" style={{ left: 26, top: 14, width: sheet, height: 112, ...edge(h - 70) }}>
                  <Face p={{ name: m.name, avatar: m.slot.avatar }} size={84} />
                  <div className="flex-1 min-w-0"><Nick m={m} max={38} min={14} /><span className="flex flex-wrap items-center gap-x-4 text-[14px] mt-1"><span className="inline-flex items-center gap-1.5"><RoleIcon role={m.slot.role ?? null} plain />{roleLabel(m.slot.role)}</span><Turn side={side} id={m.slot.key} /><DataDot pm={m.pm} words /></span><span className="flex items-center gap-4"><Facts m={m} /><SlotPop m={m}>Zmień</SlotPop></span></div>
                  <span className="relative block shrink-0" style={{ width: 220, height: 190, top: 34 }}><Figure heroId={hero} w={640} lead wide={1.15} className="ov-shade ov-melt" /></span>
                </div>
                <div className="absolute flex gap-9" style={{ left: 26, bottom: 14, width: sheet, height: h - 146 }}>
                  <div className="flex-1 min-w-0"><Pool pm={m.pm} h={h - 146} cols={sheet < 760 ? 42 : 58} slant={{ lean: TAN, base: 14 }} /></div>
                  {side === 'them' && <div className="flex flex-col justify-end" style={{ width: bans }}><b className="block h-[28px]" style={edge(h - 250 + 28)}>Jak go wyłączyć</b><Stops pm={m.pm} h={h - 250} w={bans} slant={{ lean: TAN, base: 14 }} /></div>}
                </div>
              </div>
            </div>);
        })}
      </div>
    </div>
  );
}
/** The ten in one low band: who has already got a hero, and what the rest still have. */
function Heads({ w }: { w: number }) {
  const view = useDraftView();
  const [us, them] = [useLine('us'), useLine('them')];
  const dp = usePrep();
  const free = new Set(dp.steps.filter((x): x is number => x != null));
  const heroOf = (key: string) => [...(view?.owner.entries() ?? [])].find(([, k]) => k === key)?.[0];
  const each = (w - 9 * 14 - 30) / 10;
  return <div className="flex gap-[14px] h-[104px]">{[...them, ...us].map((m, k) => { const hero = heroOf(m.slot.key); return <div key={m.slot.key} className="min-w-0 pt-2" style={{ width: each, marginLeft: k === 5 ? 30 : 0, borderTop: `3px solid ${COLOR[m.side]}` }}><span className="flex items-center gap-1.5"><RoleIcon role={m.slot.role ?? null} className="!w-3.5 !h-3.5 shrink-0" /><span className="flex-1 min-w-0"><Nick m={m} max={14} min={8} style={{ color: 'var(--ink)' }} /></span></span><span className="block mt-1.5">{hero != null ? <Tip passive tip={<HeroNote pm={m.pm} hero={hero} />} className="block"><HeroWide heroId={hero} width={Math.min(each, 100)} className="block" /></Tip> : <Likely pm={m.pm} n={3} w={(each - 12) / 3} free={free} />}</span></div>; })}</div>;
}
export function Pasy({ w, color }: V) {
  const [help, show, hide] = useHelp();
  const [at, setAt] = useStored<Step3>('v3-step', 'players');
  const [side, setSide] = useStored<SideKey>('v3-side', 'them');
  const dp = usePrep();
  const plan = usePlan('now');
  const empty = usePlan('empty');
  const a = useAdvice(6);
  return (
    <>
      <Head help={show} start={false} /><Loading />
      <Way at={at} go={setAt}>
        {at === 'players' && <Words className="!flex-nowrap" items={[['them', dp.them?.name ?? 'Rywale'], ['us', dp.us?.name ?? 'My']] as const} on={side} pick={setSide} />}
        {(at === 'plan' || at === 'draft') && <StartPick className="shrink-0" />}
      </Way>
      <Body>{(h) => at === 'players' ? <Stripes key={side} side={side} w={w} h={h - 10} color={color(side === 'us' ? dp.us?.id : dp.them?.id)} />
        : at === 'draft' ? <div><Heads w={w} /><div className="flex gap-9 mt-2"><div style={{ width: w * 0.32 }}><b className="block h-[34px] pt-1.5">{a.done ? 'Składy' : a.ask}</b>{a.done ? <Final h={h - 160} /> : <Ideas a={a} h={h - 160} max={92} />}</div><Board w={w * 0.68 - 36} h={h - 118} /></div></div>
          : at === 'plan' ? <PlanColumns plan={empty} h={h - 10} /> : at === 'drafts' ? <div className="pt-3"><TheirDrafts w={w} h={h - 22} /></div> : <SheetView w={w} h={h - 10} />}</Body>
      <footer className="shrink-0 h-[122px]" style={{ borderTop: '1px solid var(--line-strong)' }}>
        <div className="flex items-center gap-7 h-[46px]"><button type="button" className={cn(title, 'text-[20px] outline-none hover:underline underline-offset-4')} style={{ color: stepColor(a) }} onClick={() => mist(() => setAt('draft'))}>{a.title}</button>{at !== 'draft' && a.ideas.slice(0, 3).map((x) => <Tip key={x.hero} passive tip={x.note}><button type="button" className="flex items-center gap-2 outline-none hover:underline underline-offset-4" onClick={() => dp.pushHero(x.hero, x.owner)}><HeroWide heroId={x.hero} width={48} /><b className="text-[14px]">{heroName(x.hero)}</b>{x.value && <span className="tabular-nums" style={MUTED}>{x.value}</span>}</button></Tip>)}<Chance className="ml-auto" w={230} big={17} /><DraftTools help={w > 1400} /></div>
        <Strip w={w} plan={plan} max={92} />
      </footer>
      {help && <Help close={hide} steps={HELP_3} />}
    </>
  );
}

// == 4. Oś draftu: the 24 steps from left to right, the whole draft at one look ==================================================

const HELP_4 = [['Oś', 'Cały draft od lewej do prawej: my nad linią, oni pod nią. Blade kroki to plan, liczony od nowa po każdym ruchu.'], ['Krok', 'Kliknij dowolny krok, by zobaczyć inne możliwości i powody. Przyszłe kroki zakładają, że plan do nich się sprawdzi.'], ['Bohaterowie', 'Klikaj to, co dzieje się w grze.'], ['Ich drafty', 'Ich poprzednie gry na tej samej osi, krok pod krokiem.'], ['Ściąga', 'Popraw kolejność i bohaterów i skopiuj tekst na Discorda.']] as const;
const unitsOf = (order: { pick: boolean }[], w: number) => (w - (order.length - 1) * 4) / order.reduce((a, x) => a + (x.pick ? 1.35 : 1), 0);
function Axis({ w, tall, plan, at, pick }: { w: number; tall: number; plan: Map<number, PlanStep>; at: number; pick: (i: number) => void }) {
  const dp = usePrep();
  const view = useDraftView();
  const next = dp.steps.findIndex((x) => x == null);
  const u = unitsOf(dp.order, w);
  const names = new Map([...dp.players.us, ...dp.players.them].map((p) => [p.p.key, p.p.name]));
  return (
    <div className="flex items-stretch gap-[4px]" style={{ height: tall * 2 + 104 }}>
      {dp.order.map((st, i) => {
        const us = st.first === dp.usFirst;
        const hero = dp.steps[i];
        const x = hero == null ? plan.get(i) : undefined;
        const id = hero ?? x?.hero;
        const who = hero != null ? (st.pick ? names.get(view?.owner.get(hero) ?? '') : '') : st.pick ? x?.player?.p.name : '';
        const cell = id != null && <><span className="relative block" style={{ height: tall }}><HeroWide heroId={id} width="100%" className={cn('block', !st.pick && 'pp-ban')} />{!st.pick && <span className="pp-strike" />}</span></>;
        const look = { height: tall, ['--c' as string]: COLOR[us ? 'us' : 'them'] };
        const card = (
          <span className="flex flex-col" style={{ height: tall + 38, justifyContent: us ? 'flex-end' : 'flex-start' }}>
            {us && <span className="block h-[34px] text-center leading-tight overflow-hidden">{id != null && (st.pick ? <><Big text={heroName(id)} max={13} min={8} style={{ color: 'var(--ink)', fontFamily: 'inherit', fontWeight: 700 }} /><Big text={who || ' '} max={12} min={7} style={{ ...MUTED, fontWeight: 400, fontFamily: 'inherit' }} /></> : <Big text={heroName(id)} max={13} min={8} lines={2} style={{ color: 'var(--ink)', fontFamily: 'inherit', fontWeight: 700 }} />)}</span>}
            <Tip passive tip={x ? <PlanNote x={x} /> : id != null ? `${i + 1}. ${st.pick ? 'pick' : 'ban'}: ${heroName(id)}` : null} className="block">
              {hero != null ? <StepPop i={i} hero={hero} side={us ? 'us' : 'them'} pick={st.pick} className="pp-cell" look={look}>{cell}</StepPop> : <button type="button" className="pp-cell" data-plan="" data-on={i === at ? '' : undefined} aria-label={`Krok ${i + 1}`} style={look} onClick={() => mist(() => pick(i))}>{cell}</button>}
            </Tip>
            {!us && <span className="block h-[34px] pt-1 text-center leading-tight overflow-hidden">{id != null && (st.pick ? <><Big text={heroName(id)} max={13} min={8} style={{ color: 'var(--ink)', fontFamily: 'inherit', fontWeight: 700 }} /><Big text={who || ' '} max={12} min={7} style={{ ...MUTED, fontWeight: 400, fontFamily: 'inherit' }} /></> : <Big text={heroName(id)} max={13} min={8} lines={2} style={{ color: 'var(--ink)', fontFamily: 'inherit', fontWeight: 700 }} />)}</span>}
          </span>
        );
        return (
          <div key={i} className="relative min-w-0" style={{ width: st.pick ? u * 1.35 : u }}>
            <span className="absolute inset-x-0 top-0">{us && card}</span>
            <span className="absolute inset-x-0 grid place-items-center text-[13px] tabular-nums" style={{ top: tall + 40, height: 24, background: i === next ? 'var(--accent)' : st.pick ? 'var(--accent-wash)' : 'var(--wash)', color: i === next ? '#fff' : 'var(--ink)', fontWeight: st.pick ? 700 : 400 }}>{i + 1}</span>
            <span className="absolute inset-x-0" style={{ top: tall + 66 }}>{!us && card}</span>
          </div>
        );
      })}
    </div>
  );
}
/** Their last drafts under the same axis, step under step. */
function Aligned({ w, h }: { w: number; h: number }) {
  const dp = usePrep();
  const x = useTheirDrafts();
  if (!x?.rows.length) return <TheirDrafts w={w} h={h} />;
  const u = unitsOf(dp.order, w);
  const row = Math.max(66, u * 0.57 + 34);
  const n = Math.max(1, Math.floor((h - 118) / row));
  return (
    <div>
      <TheirDrafts w={w} h={h} rows={false} />
      {x.rows.slice(0, n).map((g) => (
        <div key={g.id} style={{ height: row }}>
          <span className="flex items-center gap-2 h-[24px] text-[13px]"><Crest x={g.opp ? { id: g.opp.id, name: g.opp.name, tag: g.opp.tag, logoUrl: g.opp.logoUrl, players: [] } : null} size={18} /><b>{g.opp?.name}</b><span style={{ color: g.won ? 'var(--win)' : 'var(--loss)' }}>{g.won ? 'wygrana' : 'porażka'}</span><span style={MUTED}>{g.began ? 'zaczynali' : 'drudzy'}</span></span>
          <span className="flex gap-[4px]">{g.moves.map((m) => <Move key={m.k} x={m} theirs={dp.them?.name} opp={g.opp?.name} className="shrink-0" w={dp.order[m.k]?.pick ? u * 1.35 : u} />)}</span>
        </div>))}
      {x.rows.length > n && <span className="text-[13px]" style={MUTED}>i {count(x.rows.length - n, 'starsza gra', 'starsze gry', 'starszych gier')}, policzone wyżej</span>}
    </div>
  );
}
function StepView({ at, plan, w, h }: { at: number; plan: Map<number, PlanStep>; w: number; h: number }) {
  const dp = usePrep();
  const next = dp.steps.findIndex((x) => x == null);
  const a = useAdvice(w > 1500 ? 7 : 6, at, plan);
  if (a.done && !a.ideas.length) return <Final h={h} />;
  const [first, ...rest] = a.ideas;
  const c = COLOR[a.ours ? 'us' : 'them'];
  const live = a.i === next;
  const each = (w - w * 0.33) / rest.length - 14;
  const play = (x: Idea) => { if (live) dp.pushHero(x.hero, x.owner); };
  if (!first) return null;
  return (
    <div key={a.i} className="flex gap-6 sx-fresh" style={{ height: h }}>
      <div className="relative shrink-0" style={{ width: w * 0.33 }}>
        <span className="absolute bottom-0 right-0 block" style={{ width: '56%', height: h }}><Figure heroId={first.hero} w={1080} lead wide={1.15} className="ov-shade ov-melt" /></span>
        <div className="relative w-[56%] pt-3">
          <span className={cn(title, 'text-[24px]')} style={{ color: c }}>{a.title}</span><span className="block mt-1 text-[14px]" style={MUTED}>{a.ask}{live ? '' : `, za ${count(a.i - next, 'krok', 'kroki', 'kroków')}`}</span>
          <span className="block mt-4"><Big text={heroName(first.hero)} max={38} min={16} lines={2} /></span>
          <span className="block mt-1.5 text-[14.5px]">{first.who && !first.text.includes(first.who) ? `${first.who}: ` : ''}{first.text}{first.value ? ` (${first.value})` : ''}</span>
          {live && <button type="button" className="sx-btn mt-4" onClick={() => play(first)}>{a.ours ? (a.pick ? 'Wybierz' : 'Zbanuj') : a.pick ? 'Wybrali go' : 'Zbanowali go'}</button>}
        </div>
      </div>
      <div className="flex-1 flex justify-between items-end pb-2">{rest.map((x) => (
        <Tip key={x.hero} passive tip={x.note} className="block" style={{ width: each }}>
          <button type="button" disabled={!live} className="block w-full text-left outline-none enabled:hover:brightness-125 focus-visible:outline-2">
            <span className="block" onClick={() => play(x)}><span className="relative block" style={{ height: h - 96 }}><Figure heroId={x.hero} w={640} wide={1.2} className="ov-shade ov-melt" /></span>
              <span className="block pt-2" style={{ borderTop: `3px solid color-mix(in srgb, ${c} ${Math.round(x.strength * 100)}%, var(--line))` }}><Big text={heroName(x.hero)} max={16} min={8} style={{ color: 'var(--ink)' }} /><span className="block text-[12.5px] leading-tight line-clamp-3 h-[48px]" style={MUTED}>{x.value ? `${x.value}, ` : ''}{x.who && !x.text.includes(x.who) ? `${x.who}: ` : ''}{x.text}</span></span></span>
          </button>
        </Tip>))}</div>
    </div>
  );
}
function People({ w, h }: { w: number; h: number }) {
  const all = [...useLine('them'), ...useLine('us')];
  const [who, setWho] = useState('');
  const m = all.find((x) => x.slot.key === who) ?? all[0];
  if (!m) return null;
  return (
    <div>
      <div data-keep="" className="flex h-[52px] gap-1">{all.map((x, k) => <button key={x.slot.key} type="button" className="pp-side !flex items-center gap-2 px-2" data-on={x === m ? '' : undefined} style={{ ['--c' as string]: COLOR[x.side], marginLeft: k === 5 ? 28 : 0 }} onClick={() => mist(() => setWho(x.slot.key))}><Face p={{ name: x.name, avatar: x.slot.avatar }} size={30} /><span className="flex-1 min-w-0"><Big text={x.name} max={14.5} min={8} style={{ color: 'var(--ink)' }} /></span><RoleIcon role={x.slot.role ?? null} className="!w-3.5 !h-3.5" /></button>)}</div>
      <div className="flex gap-10 pt-3">
        <div className="relative shrink-0" style={{ width: w * 0.2, height: h - 66 }}><Nick m={m} max={32} min={13} /><span className="block mt-1.5 text-[14px]">{roleLabel(m.slot.role)}</span><Turn side={m.side} id={m.slot.key} /><Facts m={m} className="mt-1" /><DataDot pm={m.pm} words /><Tip passive tip={<Why pm={m.pm} />} className="block mt-2"><Shares pm={m.pm} w="80%" h={5} /></Tip><SourcePick className="mt-3 !flex-col !items-start !gap-0" /><span className="block mt-1"><SlotPop m={m}>Zmień gracza</SlotPop></span></div>
        <div className="flex-1 min-w-0"><Pool pm={m.pm} h={h - 66} sources={false} cols={76} /></div>
        {m.side === 'them' && <div style={{ width: w * 0.32 }}><b className="block h-[28px]">Jak go wyłączyć</b><Stops pm={m.pm} h={Math.min(300, h - 94)} dir="row" w={w * 0.32} /></div>}
      </div>
    </div>
  );
}
export function Os({ w }: V) {
  const [help, show, hide] = useHelp();
  const [at, setAt] = useStored<'step' | 'heroes' | 'people' | 'drafts' | 'sheet'>('v4', 'step');
  const dp = usePrep();
  const plan = usePlan('now');
  const theirs = useTheirDrafts();
  const next = dp.steps.findIndex((x) => x == null);
  const [picked, setPicked] = useState<number | null>(null);
  const step = picked != null && picked >= next && next >= 0 ? picked : next < 0 ? 24 : next;
  return (
    <>
      <Head help={show} /><Loading />
      <Body>{(h) => {
        const tall = Math.min(at === 'sheet' || at === 'heroes' ? 96 : 150, h * (at === 'sheet' || at === 'heroes' ? 0.11 : 0.165));
        const top = tall * 2 + 104 + 14;
        const rest = h - top - 58;
        return (
          <>
            <div className="pt-3.5" style={{ height: top }}><Axis w={w} tall={tall} plan={plan} at={step} pick={(i) => { setPicked(i); setAt('step'); }} /></div>
            <div className="flex items-center gap-8 h-[50px]"><Words big items={[['step', 'Krok'], ['heroes', 'Bohaterowie'], ['people', 'Gracze'], ['drafts', drafted(theirs?.rows.length ?? 0)], ['sheet', 'Ściąga']] as const} on={at} pick={setAt} /><span className="flex-1" /><Chance w={260} big={20} /><DraftTools help={w > 1300} /></div>
            {at === 'step' ? <StepView at={step} plan={plan} w={w} h={rest} /> : at === 'heroes' ? <Heroes w={w} h={rest} /> : at === 'people' ? <People w={w} h={rest} /> : at === 'drafts' ? <Aligned w={w} h={rest} /> : <SheetView w={w} h={rest} />}
          </>);
      }}</Body>
      {help && <Help close={hide} steps={HELP_4} />}
    </>
  );
}
function Heroes({ w, h }: { w: number; h: number }) {
  const a = useAdvice(6);
  return <div className="flex gap-9"><div style={{ width: w * 0.27 }}><b className="block h-[34px]" style={{ color: stepColor(a) }}>{a.title}</b>{a.done ? <Final h={h - 40} /> : <Ideas a={a} h={h - 40} max={72} />}</div><Board w={w * 0.73 - 36} h={h} /></div>;
}

// == 5. Ekran draftu: the game's own pick screen, with a board that answers questions =============================================

const HELP_5 = [['Góra', 'Jak w grze: picki i bany obu drużyn. Blade miejsca to plan od tego kroku.'], ['Plansza', 'Zapytaj, co pewnie wybiorą, co zbanować albo co wziąć, a bohaterowie zaświecą się tym mocniej, im ważniejsi. Klik zagrywa krok.'], ['Gracze po bokach', 'Klik podświetla na planszy pulę gracza. „Pula” pokazuje jego gry i bany na niego.'], ['Plan i drafty', 'Cały przewidywany draft i ich poprzednie gry.'], ['Ściąga', 'Popraw kolejność i bohaterów i skopiuj tekst na Discorda.']] as const;
function Slots({ side, w, plan, flip }: { side: SideKey; w: number; plan: Map<number, PlanStep>; flip?: boolean }) {
  const dp = usePrep();
  const view = useDraftView();
  const names = new Map(dp.players[side].map((p) => [p.p.key, p.p.name]));
  const next = dp.steps.findIndex((x) => x == null);
  const mine = dp.order.map((st, i) => ({ st, i })).filter((x) => (x.st.first === dp.usFirst) === (side === 'us'));
  const one = (i: number, pick: boolean, width: number) => {
    const hero = dp.steps[i];
    const x = hero == null ? plan.get(i) : undefined;
    const id = hero ?? x?.hero;
    const look = { width, height: width * 0.5625, ['--c' as string]: COLOR[side], borderWidth: 0 };
    const pic = id != null ? <><HeroWide heroId={id} width="100%" className={cn('block !h-full', !pick && 'pp-ban', hero == null && 'pp-ghost')} />{!pick && hero != null && <span className="pp-strike" />}</> : null;
    return (
      <span key={i} className="block min-w-0" style={{ width }}>
        {hero != null ? <Tip passive tip={`${i + 1}. ${pick ? 'pick' : 'ban'}: ${heroName(hero)}`} className="block"><StepPop i={i} hero={hero} side={side} pick={pick} look={look} className="pp-step block !m-0">{pic}</StepPop></Tip> : <Tip passive tip={x ? <PlanNote x={x} /> : `${i + 1}. ${pick ? 'pick' : 'ban'}`} className="block"><span className="pp-step block !m-0" data-next={i === next ? '' : undefined} style={look}>{pic}</span></Tip>}
        {pick && <span className="block mt-1 text-center"><Big text={(hero != null ? names.get(view?.owner.get(hero) ?? '') : x?.player?.p.name) ?? ' '} max={13} min={7} style={{ color: hero != null ? 'var(--ink)' : 'var(--ink-muted)' }} /></span>}
      </span>
    );
  };
  const [picks, bans] = [mine.filter((x) => x.st.pick), mine.filter((x) => !x.st.pick)];
  return <div style={{ width: w }}><div className={cn('flex gap-1.5', flip && 'flex-row-reverse')}>{picks.map((x) => one(x.i, true, (w - 24) / 5))}</div><div className={cn('flex gap-1.5 mt-1.5', flip && 'flex-row-reverse')}>{bans.map((x) => one(x.i, false, (w * 0.8 - 36) / 7))}</div></div>;
}
function Bench5({ side, h, w, on, pick }: { side: SideKey; h: number; w: number; on: string; pick: (k: string) => void }) {
  const line = useLine(side);
  const view = useDraftView();
  const turn = useTurnOf(side);
  const dp = usePrep();
  const got = new Map([...(view?.owner.entries() ?? [])].map(([hero, key]) => [key, hero]));
  const free = new Set(dp.steps.filter((x): x is number => x != null));
  const row = Math.min(168, h / 5);
  const pics = row > 132;
  return (
    <div data-keep="" className="shrink-0" style={{ width: w, ['--c' as string]: COLOR[side] }}>{line.map((m) => { const t = turn(m.slot.key); return (
      <div key={m.slot.key} className="pp-side" data-on={on === m.slot.key ? '' : undefined} style={{ height: row }}>
        <button type="button" aria-pressed={on === m.slot.key} aria-label={`Podświetl pulę: ${m.name}`} className="absolute inset-0 w-full outline-none focus-visible:outline-2" onClick={() => pick(m.slot.key)} />
        <span className="relative pointer-events-none flex flex-col justify-center h-full px-3 [&_a]:pointer-events-auto"><span className="flex items-center gap-3"><Face p={{ name: m.name, avatar: m.slot.avatar }} size={pics ? 40 : Math.min(50, row - 24)} /><span className="flex-1 min-w-0 leading-tight"><Nick m={m} max={17} min={9} /><span className="flex items-center gap-2 mt-0.5 text-[13px]" style={MUTED}><RoleIcon role={m.slot.role ?? null} plain className="!w-3.5 !h-3.5" />{t ? `${t.n}. pick (${pct(t.p)})` : ''}</span>{m.origin && <span className="block truncate text-[12.5px]" style={{ color: 'var(--mark)' }}>{m.origin}</span>}</span><span className="pointer-events-auto"><DataDot pm={m.pm} /></span></span>{got.has(m.slot.key) ? <span className="flex items-center gap-3 mt-2"><HeroWide heroId={got.get(m.slot.key)!} width={Math.min(112, (row - 70) * 1.78)} /><span className="flex-1 min-w-0"><Big text={heroName(got.get(m.slot.key)!)} max={16} min={8} style={{ color: COLOR[side] }} /></span></span> : pics && <Likely pm={m.pm} n={4} w={(w - 42) / 4} free={free} className="mt-2 [&>*]:pointer-events-auto" />}</span>
      </div>); })}</div>
  );
}
export function Ekran({ w }: V) {
  const [help, show, hide] = useHelp();
  const [at, setAt] = useStored<'board' | 'player' | 'plan' | 'drafts' | 'sheet'>('v5', 'board');
  const [lens, setLens] = useState<Lens>('step');
  const dp = usePrep();
  const plan = usePlan('now');
  const empty = usePlan('empty');
  const theirs = useTheirDrafts();
  const a = useAdvice(6);
  const all = [...useLine('us'), ...useLine('them')];
  const m = all.find((x) => x.slot.key === lens);
  const slots = Math.min(700, (w - 330) / 2);
  const side = Math.min(290, Math.max(196, w * 0.145));
  const mid = w - side * 2 - 56;
  const top = slots * 0.2 * 0.5625 + 24 + slots * 0.112 * 0.5625 + 10;
  const person = (key: string) => mist(() => { setLens(at === 'board' && lens === key ? 'step' : key); if (at !== 'player') setAt('board'); });
  return (
    <>
      <div className="flex items-center gap-6 h-[54px] shrink-0">
        <Back /><TeamButton side="us" max={22} size={36} /><span className="flex-1" /><MatchInfo /><StartPick /><Standins /><button type="button" className="v9-link whitespace-nowrap" onClick={show}>Jak korzystać</button><span className="flex-1" /><TeamButton side="them" max={22} size={36} flip />
      </div>
      <div className="flex items-start justify-between shrink-0" style={{ height: top + 8 }}>
        <Slots side="us" w={slots} plan={plan} />
        <div className="text-center" style={{ width: 290 }}><span className={cn(title, 'block text-[25px]')} style={{ color: stepColor(a) }}>{a.title}</span><Chance className="mt-3" big={21} /><span className="flex justify-center mt-1"><DraftTools help={false} /></span></div>
        <Slots side="them" w={slots} plan={plan} flip />
      </div>
      <Loading />
      <Body className="pb-3">{(h) => { const ideas = h > 760 ? 164 : 122; return (
        <div className="flex gap-7">
          <Bench5 side="us" h={h - 12} w={side} on={lens} pick={person} />
          <div style={{ width: mid }}>
            <div className="flex items-center gap-7 h-[42px]"><Words big items={[['board', 'Plansza'], ['player', 'Pula'], ['plan', 'Plan'], ['drafts', drafted(theirs?.rows.length ?? 0)], ['sheet', 'Ściąga']] as const} on={at} pick={(v) => { if (v === 'player' && !m) setLens(dp.players.them[0]?.p.key ?? ''); setAt(v); }} /><span className="flex-1" />{at === 'board' && <CmHelp />}</div>
            {at === 'board' ? <>
              <div className="flex items-center h-[38px]"><Words items={[['step', 'Ten krok'], ['they', 'Co wybiorą'], ['ban', 'Co zbanować'], ['take', 'Co wziąć'], ...(m ? [[m.slot.key, `Pula: ${m.name}`] as const] : [])] as readonly (readonly [string, string])[]} on={lens} pick={setLens} /></div>
              {a.done ? <Final h={h - 100} /> : <><Board heat lens={lens} w={mid} h={h - 92 - ideas - 12} /><div className="absolute" style={{ bottom: 12, width: mid }}><Ideas a={a} cols={3} h={ideas} max={84} /></div></>}
            </> : at === 'player' && m ? <Portrait key={m.slot.key} m={m} w={mid} h={h - 54} /> : at === 'plan' ? <PlanColumns plan={empty} h={h - 54} compact /> : at === 'drafts' ? <TheirDrafts w={mid} h={h - 54} /> : <SheetView w={mid} h={h - 54} />}
          </div>
          <Bench5 side="them" h={h - 12} w={side} on={lens} pick={person} />
        </div>); }}</Body>
      {help && <Help close={hide} steps={HELP_5} />}
    </>
  );
}
