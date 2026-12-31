'use client';

// Quick games of guessing and words (WP-98): all of them on one page, then Połączenia, Słówko,
// Zbliżenie, Kolejność, Krata and Kto wygrał?

import { Check, Plus, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { count } from '@/lib/plural';
import { getHeroData } from '@/lib/hero-mapping';
import type { MetricKey } from '@/features/stats/domain/metrics';
import type { Model, PlayerX } from '@/features/stats/domain/model';
import { ROLES } from '@/features/stats/domain/season';
import { PAGE_BY_ID, GAMES } from '../../../catalog';
import { useSeason } from '../../../context';
import { HeroWide } from '../../../pieces/basics';
import type { Place } from '../../../places';
import { Big, Crest, Face, Figure, heroName, HeroIcon, MARK, metric, Muted, MUTED, Page, ROLE_LABEL, Stand, To, topHero, usePlaces, Words, type Hub, type S } from '../parts';
import { bestKey, decksOf, Field, Hearts, heroItem, heroOf, norm, one, Over, Pic, playerItem, rng, shuffle, Top, useGame, useKeys, type Game, type Item, type Rnd } from './kit';

type P = { s: S; hub: Hub; g: Game };
const shell = (id: string, View: (p: P) => React.ReactNode) => function Shell() { const g = useGame(id); return <Page>{(s, hub) => <View key={g.seed} s={s} hub={hub} g={g} />}</Page>; };

// -- Wszystkie gry -------------------------------------------------------------------------------------

const ART: Record<string, number> = { dotadle: 74, 'kto-to': 86, 'wyzej-nizej': 8, pary: 84, polaczenia: 63, slowko: 75, zblizenie: 35, kolejnosc: 114, krata: 34, 'kto-wygral': 111, awans: 104, miny: 105, 'last-hit': 1, pickem: 5, fantasy: 73 };
const SHORT: Record<string, string> = { dotadle: 'Zgadnij gracza, bohatera albo drużynę', 'kto-to': 'Quiz z liczb sezonu', 'wyzej-nizej': 'Kto ma więcej? Graj na serię' };
export function AllGames() {
  const season = useSeason();
  const [best, setBest] = useState<Record<string, number>>({});
  const list: { id: string; title: string; blurb: string; place: Place }[] = [
    ...['dotadle', 'kto-to', 'wyzej-nizej', ...GAMES.slice(1).map((x) => x.id)].map((id) => { const p = PAGE_BY_ID.get(id)!; return { id, title: p.title, blurb: SHORT[id] ?? p.blurb, place: { kind: 'stats-page', id } as Place }; }),
    ...(season.has.pickem ? [{ id: 'pickem', title: 'Pick’em', blurb: 'Wytypuj cały turniej', place: { kind: 'pickem' } as Place }] : []),
    ...(season.has.fantasy ? [{ id: 'fantasy', title: 'Fantasy', blurb: 'Zbuduj skład i zbieraj punkty', place: { kind: 'fantasy' } as Place }] : []),
  ];
  const tournament = season.world.bundle.id;
  useEffect(() => { const out: Record<string, number> = {}; for (const x of GAMES) { try { const v = Number(localStorage.getItem(bestKey(x.id, tournament))); if (v) out[x.id] = v; } catch { /* no storage */ } } setBest(out); }, [tournament]);
  return (
    <Page>{(s) => {
      const cols = s.phone ? 1 : 5;
      const lines = Math.ceil(list.length / cols);
      const h = s.phone ? 128 : (s.h - 24) / lines;
      return <ul className={s.phone ? '' : 'grid gap-x-10 pt-3'} style={s.phone ? undefined : { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>{list.map((x, i) => (
        <li key={x.id} style={{ height: h, borderBottom: s.phone || i < (lines - 1) * cols ? '1px solid var(--line)' : undefined }}>
          <To to={x.place} className="group relative block h-full">
            <span className="absolute right-0 bottom-2 top-2 transition-transform duration-200 group-hover:scale-105 origin-bottom" style={{ width: s.phone ? '38%' : '50%' }}><Stand heroId={ART[x.id]} w="100%" h="100%" i={i / 2} wide={1.1} /></span>
            <span className="absolute left-0 flex flex-col justify-end inset-y-0 pb-5" style={{ width: s.phone ? '60%' : '48%' }}><Big text={x.title} max={25} min={13} lines={2} className="ov-name" /><span className="block mt-1 leading-snug text-[14px]" style={MUTED}>{x.blurb}</span>{best[x.id] ? <b className="mt-1" style={MARK}>Rekord {best[x.id]}</b> : null}</span>
          </To>
        </li>))}</ul>;
    }}</Page>
  );
}

// -- Połączenia ----------------------------------------------------------------------------------------------

interface Cat { name: string; kind: string; ids: string[] }
const ATTR: Record<string, string> = { str: 'Siła', agi: 'Zręczność', int: 'Inteligencja', all: 'Uniwersalni' };
function heroCats(model: Model): Cat[] {
  const all = model.heroes.filter((h) => h.contest > 0).map((h) => h.heroId);
  const by = (name: string, kind: string, ok: (id: number) => boolean): Cat => ({ name, kind, ids: all.filter(ok).map(String) });
  const letters = [...new Set(all.map((h) => heroName(h)[0]))];
  return [
    ...Object.entries(ATTR).map(([k, l]) => by(`Atrybut: ${l.toLowerCase()}`, 'attr', (h) => getHeroData(h)?.primary_attr === k)),
    ...letters.map((c) => by(`Nazwa na ${c}`, 'letter', (h) => heroName(h).startsWith(c))),
    ...model.teams.map((t) => ({ name: `Ulubieni bohaterowie drużyny ${t.name}`, kind: 'team', ids: t.heroPicks.slice(0, 6).map((h) => String(h.heroId)) })),
    ...model.players.filter((p) => p.heroes.length >= 4).map((p) => ({ name: `Bohaterowie gracza ${p.name}`, kind: 'player', ids: p.heroes.filter((h) => h.heroId).map((h) => String(h.heroId)) })),
    { name: 'Najczęściej banowani', kind: 'top', ids: [...model.heroes].sort((a, b) => b.bans - a.bans).slice(0, 7).map((h) => String(h.heroId)) },
    by('Dwa słowa w nazwie', 'words', (h) => heroName(h).includes(' ')),
  ];
}
function playerCats(model: Model): Cat[] {
  const ps = model.players.filter((p) => p.games);
  const top = (k: MetricKey) => [...ps].filter((p) => p.agg[k].avg != null).sort((a, b) => b.agg[k].avg! - a.agg[k].avg!).slice(0, 6).map((p) => p.id);
  return [
    ...model.teams.map((t) => ({ name: t.name, kind: 'team', ids: t.players.filter((p) => p.games).map((p) => p.id) })),
    ...ROLES.map((r) => ({ name: `Pozycja: ${ROLE_LABEL[r]}`, kind: 'role', ids: ps.filter((p) => p.role === r).map((p) => p.id) })),
    { name: 'Najwięcej zabójstw na grę', kind: 'top', ids: top('kills') }, { name: 'Najwięcej wardów na grę', kind: 'top', ids: top('wards') }, { name: 'Najwięcej złota na minutę', kind: 'top', ids: top('gpm') },
  ];
}
/** Four groups of four that can be told apart: no chosen name fits two of the four. */
function board(cats: Cat[], r: Rnd): (Cat & { four: string[] })[] | null {
  const ok = cats.filter((c) => c.ids.length >= 4);
  for (let k = 0; k < 900; k++) {
    const pick = shuffle(ok, r).filter((c, i, all) => all.slice(0, i).filter((x) => x.kind === c.kind).length < 2).slice(0, 4);
    if (pick.length < 4) continue;
    const own = pick.map((c) => c.ids.filter((id) => pick.every((o) => o === c || !o.ids.includes(id))));
    if (own.every((o) => o.length >= 4)) return pick.map((c, i) => ({ ...c, four: shuffle(own[i], r).slice(0, 4) }));
  }
  return null;
}
const GROUP_BG = ['#8a6d14', '#2f6f4f', '#2b5d8c', '#6d3f8f'];
export const Polaczenia = shell('polaczenia', function Links({ s, hub, g }) {
  const game = useMemo(() => { const r = rng(g.seed); const heroesFirst = r() < 0.5; const try1 = board(heroesFirst ? heroCats(hub.model) : playerCats(hub.model), r); const heroes = try1 ? heroesFirst : !heroesFirst; const groups = try1 ?? board(heroesFirst ? playerCats(hub.model) : heroCats(hub.model), r); return groups && { groups, heroes, order: shuffle(groups.flatMap((x) => x.four), r) }; }, [g.seed, hub]);
  const [on, setOn] = useState<string[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [left, setLeft] = useState(4);
  const [order, setOrder] = useState<string[]>(game?.order ?? []);
  const [say, setSay] = useState('');
  if (!game) return <p className="pt-10" style={MUTED}>Za mało rozegranych gier, żeby ułożyć zagadkę.</p>;
  const item = (id: string): Item => (game.heroes ? heroItem(Number(id)) : playerItem(hub.model.playerById.get(id)!));
  const won = found.length === 4;
  const over = won || left === 0;
  const open = order.filter((id) => !found.some((f) => game.groups[f].four.includes(id)));
  const check = () => {
    const i = game.groups.findIndex((x) => on.every((id) => x.four.includes(id)));
    if (i >= 0) { const f = [...found, i]; setFound(f); setOn([]); setSay(''); if (f.length === 4) g.submit(left); return; }
    setSay(game.groups.some((x) => on.filter((id) => x.four.includes(id)).length === 3) ? 'Prawie, jedna nie pasuje' : 'To nie to');
    setLeft(left - 1);
  };
  const row = s.phone ? 74 : Math.min(150, (s.h - 170) / 4);
  const solved = over ? [...found, ...game.groups.map((_, i) => i).filter((i) => !found.includes(i))] : found;
  return (
    <>
      <Top goal={game.heroes ? 'Znajdź cztery grupy po czterech bohaterów' : 'Znajdź cztery grupy po czterech graczy'} stats={[]} again={g.again}><Hearts left={left} of={4} /></Top>
      <div className="mt-4 flex flex-col gap-2 w-full mx-auto" style={{ maxWidth: s.phone ? undefined : row * 9 }}>
        {solved.map((f) => { const x = game.groups[f]; return <div key={x.name} className="ov-pop flex items-center gap-6 px-6 text-white" style={{ height: row, background: GROUP_BG[f], opacity: found.includes(f) ? 1 : 0.6 }}><span className="flex-1 min-w-0"><Big text={x.name} max={24} min={11} style={{ color: '#fff' }} /><span className="block text-[14px]">{x.four.map((id) => item(id).name).join(', ')}</span></span>{!s.phone && <span className="flex gap-2">{x.four.map((id) => game.heroes ? <HeroWide key={id} heroId={Number(id)} width={100} /> : <Pic key={id} x={item(id)} size={56} />)}</span>}</div>; })}
        {!over && <div className={`grid grid-cols-4 gap-2 ${say ? 'sx-shake' : ''}`} key={`${left}`}>{open.map((id) => { const x = item(id); const sel = on.includes(id); return <button key={id} type="button" aria-pressed={sel} data-on={sel ? '' : undefined} onClick={() => { setSay(''); setOn(sel ? on.filter((z) => z !== id) : on.length < 4 ? [...on, id] : on); }} className="sx-tile flex items-center justify-center gap-4 px-3" style={{ height: row, flexDirection: s.phone ? 'column' : 'row', rowGap: 4 }}>{game.heroes ? <HeroIcon heroId={Number(id)} size={s.phone ? 26 : Math.min(54, row * 0.45)} /> : <Pic x={x} size={s.phone ? 30 : Math.min(60, row * 0.5)} />}<span className="min-w-0" style={{ width: s.phone ? '100%' : '58%', textAlign: s.phone ? 'center' : undefined }}><Big text={x.name} max={s.phone ? 13 : 20} min={8} lines={s.phone ? 1 : 2} style={{ color: sel ? '#fff' : 'var(--ink)' }} /></span></button>; })}</div>}
      </div>
      <div className="mt-5 mx-auto flex flex-wrap items-center gap-6">{over ? <Over title={won ? 'Wszystko połączone' : 'Tym razem nie'} again={g.again} /> : <><button type="button" className="sx-btn" disabled={on.length !== 4} onClick={check}>Sprawdź</button><button type="button" className="sx-quiet" onClick={() => setOrder(shuffle(order, Math.random))}>Przetasuj</button><span role="status" style={MARK} className="font-bold min-w-[180px]">{say}</span></>}</div>
    </>
  );
});

// -- Słówko ---------------------------------------------------------------------------------------------------------

const KEYS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
type M = 'ok' | 'near' | 'no';
function marks(guess: string, word: string): M[] {
  const out: M[] = Array.from(guess, (c, i) => (c === word[i] ? 'ok' : 'no'));
  const rest = Array.from(word).filter((_, i) => out[i] !== 'ok');
  Array.from(guess).forEach((c, i) => { if (out[i] === 'ok') return; const k = rest.indexOf(c); if (k >= 0) { out[i] = 'near'; rest.splice(k, 1); } });
  return out;
}
export function Slowko() {
  const g = useGame('slowko');
  const [kind, setKind] = useState<'hero' | 'player'>('hero');
  return <Page>{(s, hub) => <Word key={`${g.seed}${kind}`} s={s} hub={hub} g={g} kind={kind} setKind={setKind} />}</Page>;
}
function Word({ s, hub, g, kind, setKind }: P & { kind: 'hero' | 'player'; setKind: (k: 'hero' | 'player') => void }) {
  const answer = useMemo(() => { const ok = (x: Item) => /^[a-z]{4,8}$/.test(norm(x.name)); const list = (kind === 'hero' ? hub.model.heroes.filter((h) => h.contest).map((h) => heroItem(h.heroId)) : hub.model.players.filter((p) => p.games).map(playerItem)).filter(ok); return one(list, rng(g.seed)); }, [g.seed, kind, hub]);
  const [rows, setRows] = useState<string[]>([]);
  const [now, setNow] = useState('');
  const word = answer ? norm(answer.name) : '';
  const won = rows.includes(word);
  const over = won || rows.length === 6;
  const press = (k: string) => { if (over) return; if (k === 'Enter') { if (now.length === word.length) { const next = [...rows, now]; setRows(next); setNow(''); if (now === word) g.submit(next.length, true); } } else if (k === 'Backspace') setNow(now.slice(0, -1)); else if (/^[a-z]$/.test(k) && now.length < word.length) setNow(now + k); };
  useKeys((e) => { const k = e.key.length === 1 ? norm(e.key) : e.key; if (k === 'Enter' && e.target instanceof HTMLButtonElement && over) return false; if (/^[a-z]$/.test(k) || k === 'Enter' || k === 'Backspace') { press(k); return true; } });
  if (!answer) return <p className="pt-10" style={MUTED}>Brak pasujących nazw.</p>;
  const known = new Map<string, M>();
  for (const r of rows) marks(r, word).forEach((m, i) => { const c = r[i]; if (m === 'ok' || known.get(c) !== 'ok') if (!(m === 'no' && known.has(c))) known.set(c, m); });
  const cell = s.phone ? Math.min(52, (s.w - 40) / word.length - 6) : Math.min(104, (s.h - 130) / 6 - 8);
  const cls = { ok: 'sx-ok', near: 'sx-near', no: '' };
  return (
    <>
      <Top goal={kind === 'hero' ? 'Jaki to bohater?' : 'Kto to?'} stats={g.best ? [['Rekord prób', g.best]] : []} again={g.again}><Words items={[['hero', 'Bohaterowie'], ['player', 'Gracze']] as const} on={kind} pick={setKind} /></Top>
      <div className={s.phone ? 'mt-6 flex flex-col items-center gap-6' : 'flex-1 min-h-0 grid items-center gap-x-16'} style={s.phone ? undefined : { gridTemplateColumns: '1fr 1fr' }}>
        <div className={s.phone ? '' : 'justify-self-end'} role="grid" aria-label="Próby">{Array.from({ length: 6 }, (_, y) => { const r = rows[y]; const text = r ?? (y === rows.length ? now : ''); const m = r ? marks(r, word) : null; return <div key={y} role="row" className="flex gap-2 mb-2">{Array.from({ length: word.length }, (_, x) => <span role="gridcell" key={`${x}${m ? 'm' : ''}`} className={`sx-tile grid place-items-center font-logik-extended-bold uppercase ${m ? `ov-pop ${cls[m[x]]}` : ''}`} style={{ width: cell, height: cell, fontSize: cell * 0.5, ['--i' as string]: x, opacity: m && m[x] === 'no' ? 0.55 : 1, boxShadow: !m && text[x] ? 'inset 0 0 0 2px var(--ink-muted)' : undefined }}>{text[x] ?? ''}</span>)}</div>; })}</div>
        <div className="min-w-0 w-full">{over ? <div className="flex items-end gap-8"><Stand heroId={heroOf(answer)} w={s.phone ? '45%' : 320} h={s.phone ? 220 : 400} big /><Over title={answer.name} sub={won ? `Trafione za ${rows.length}. razem` : 'Tym razem się nie udało'} again={g.again} /></div>
          : <div className="flex flex-col gap-2" style={{ width: '100%', maxWidth: 560 }}>{KEYS.map((line, i) => <div key={line} className="flex gap-1.5 justify-center">{i === 2 && <button type="button" className="sx-tile px-3 font-bold" onClick={() => press('Enter')}>Enter</button>}{Array.from(line, (c) => { const m = known.get(c); return <button key={c} type="button" onClick={() => press(c)} className={`sx-tile flex-1 uppercase font-bold text-[17px] ${m ? cls[m] : ''}`} style={{ height: 56, maxWidth: 52, opacity: m === 'no' ? 0.3 : 1 }}>{c}</button>; })}{i === 2 && <button type="button" aria-label="Usuń literę" className="sx-tile px-3" onClick={() => press('Backspace')}><X className="w-5 h-5" /></button>}</div>)}</div>}</div>
      </div>
    </>
  );
}

// -- Zbliżenie ------------------------------------------------------------------------------------------------------------

const ZOOM = [11, 7.5, 5, 3.4, 2.2];
const SHOTS = 8;
export const Zblizenie = shell('zblizenie', function Close({ s, hub, g }) {
  const quiz = useMemo(() => { const r = rng(g.seed); const all = hub.model.heroes.filter((h) => h.contest).map((h) => h.heroId); return shuffle(all, r).slice(0, SHOTS).map((h) => ({ h, six: shuffle([h, ...shuffle(all.filter((x) => x !== h), r).slice(0, 5)], r) })); }, [g.seed, hub]);
  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [hit, setHit] = useState(false);
  const [points, setPoints] = useState(0);
  const q = quiz[i];
  const d = s.phone ? Math.min(s.w - 20, 340) : Math.min(s.h - 110, s.w * 0.46);
  const guess = (h: number) => { if (hit || wrong.includes(h)) return; if (h === q.h) { setHit(true); setPoints(points + 5 - step); if (i === quiz.length - 1) g.submit(points + 5 - step); } else { setWrong([...wrong, h]); setStep(Math.min(4, step + 1)); } };
  const next = () => { setI(i + 1); setWrong([]); setStep(0); setHit(false); };
  useKeys((e) => { if (e.key === 'Enter' && hit && i < quiz.length - 1) { next(); return true; } const n = Number(e.key); if (q && n >= 1 && n <= 6) { guess(q.six[n - 1]); return true; } });
  if (!q) return null;
  return (
    <>
      <Top goal="Czyj to fragment?" stats={[['Bohater', `${i + 1}/${quiz.length}`], ['Punkty', points], ...(g.best ? [['Rekord', g.best] as const] : [])]} again={g.again} />
      <div className={s.phone ? 'mt-5 flex flex-col items-center gap-6' : 'flex-1 min-h-0 grid items-center gap-x-16'} style={s.phone ? undefined : { gridTemplateColumns: '1fr 1fr' }}>
        <span key={`${i}${hit}`} className="ov-pop relative block" style={{ width: d, height: d, justifySelf: 'end' }}>
          {hit ? <Stand heroId={q.h} w="100%" h="100%" big /> : <span className="absolute inset-0 rounded-full overflow-hidden" style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--accent) 34%, #15151c), #0c0c11)', boxShadow: '0 0 0 4px var(--accent)' }}><Figure heroId={q.h} face={[0.5, 0.5]} zoom={ZOOM[step]} /></span>}
        </span>
        <div className="w-full" style={{ maxWidth: 560 }}>
          <div className="flex items-baseline gap-3 mb-4 min-h-[54px]">{hit ? <Big text={heroName(q.h)} max={44} min={18} style={MARK} /> : <><b className="font-logik-extended-bold text-[44px] leading-none" style={MARK}>{5 - step}</b><Muted>{count(5 - step, 'punkt', 'punkty', 'punktów').replace(/^\d+\s/, '')} do wzięcia</Muted></>}</div>
          <div className="grid grid-cols-2 gap-2">{q.six.map((h, k) => <button key={h} type="button" disabled={hit || wrong.includes(h)} onClick={() => guess(h)} className={`sx-tile flex items-center gap-3 px-4 ${hit && h === q.h ? 'sx-ok' : wrong.includes(h) ? 'sx-bad' : ''}`} style={{ height: s.phone ? 54 : 68 }}>{!s.phone && <span className="opacity-60 tabular-nums">{k + 1}</span>}<span className="flex-1 min-w-0 text-left"><Big text={heroName(h)} max={19} min={10} style={{ color: 'inherit' }} /></span></button>)}</div>
          <div className="mt-6 min-h-[60px]">{hit ? i < quiz.length - 1 ? <button type="button" className="sx-btn" onClick={next}>Następny</button> : <Over title={`${points} z ${quiz.length * 5} punktów`} again={g.again} /> : step < 4 && <button type="button" className="sx-quiet" onClick={() => setStep(step + 1)}>Oddal za punkt</button>}</div>
        </div>
      </div>
    </>
  );
});

// -- Kolejność ---------------------------------------------------------------------------------------------------------------

export const Kolejnosc = shell('kolejnosc', function Line({ s, hub, g }) {
  const N = s.phone ? 7 : 9;
  const game = useMemo(() => { const r = rng(g.seed); const deck = one(decksOf(hub.model), r); if (!deck) return null; const seen = new Set<string>(); const cards = shuffle(deck.facts, r).filter((f) => { const k = deck.fmt(f.v); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, N); return { deck, cards }; }, [g.seed, hub, N]);
  const [line, setLine] = useState(game ? [game.cards[0]] : []);
  const [at, setAt] = useState(1);
  const [left, setLeft] = useState(3);
  const [last, setLast] = useState<{ id: string; ok: boolean } | null>(null);
  if (!game) return null;
  const now = game.cards[at];
  const over = !now || left === 0;
  const place = (k: number) => { if (over) return; const ok = (!line[k - 1] || line[k - 1].v <= now.v) && (!line[k] || line[k].v >= now.v); const hearts = ok ? left : left - 1; setLine([...line, now].sort((a, b) => a.v - b.v)); setLast({ id: now.x.id, ok }); setLeft(hearts); setAt(at + 1); if (at + 1 >= game.cards.length || !hearts) g.submit(at - (3 - hearts)); };
  const H = s.phone ? 0 : s.h * 0.46;
  const gap = (k: number) => !over && <button key={`g${k}`} type="button" aria-label={k === 0 ? 'Najmniej' : k === line.length ? 'Najwięcej' : `Między ${line[k - 1].x.name} a ${line[k].x.name}`} onClick={() => place(k)} className="sx-tile grid place-items-center self-stretch" style={s.phone ? { height: 42, width: '100%' } : { flex: '0 1 54px', minWidth: 34 }}><Plus className="w-5 h-5" style={{ color: 'var(--mark)' }} /></button>;
  return (
    <>
      <Top goal={`Od najmniej do najwięcej: ${game.deck.ask}`} stats={[['Karty', `${Math.min(at, game.cards.length)}/${game.cards.length}`], ...(g.best ? [['Rekord', g.best] as const] : [])]} again={g.again}><Hearts left={left} of={3} /></Top>
      <div className={s.phone ? 'my-5 flex items-center gap-4' : 'flex items-end justify-center gap-10 mt-2'} style={{ height: H || undefined }}>
        {over ? <div className="self-center"><Over title={left ? 'Wszystko na miejscu' : 'Koniec szans'} sub={`Dobrze ułożone: ${line.length - (3 - left) - 1} z ${game.cards.length - 1}`} again={g.again} /></div>
          : <React.Fragment key={now.x.id}><Stand heroId={heroOf(now.x)} w={s.phone ? 110 : H * 1.1} h={s.phone ? 120 : H - 14} big /><div className="self-center min-w-0 flex items-center gap-5" style={{ width: s.phone ? undefined : '34%', flex: s.phone ? 1 : undefined }}>{!now.x.hero && <Pic x={now.x} size={s.phone ? 52 : 96} />}<span className="flex-1 min-w-0"><Big text={now.x.name} max={48} min={16} /><Muted className="text-[16px]">Gdzie pasuje?</Muted></span></div></React.Fragment>}
      </div>
      <div className={s.phone ? 'flex flex-col gap-1.5' : 'flex-1 min-h-0 flex items-center gap-2 pb-4'}>
        {!s.phone && !over && <Muted className="shrink-0 mr-1">najmniej</Muted>}
        {gap(0)}{line.map((c, k) => { const mark = last?.id === c.x.id ? (last.ok ? 'var(--win)' : 'var(--loss)') : 'var(--line-strong)'; return <React.Fragment key={c.x.id}><div className="ov-pop min-w-0 flex items-center text-center" style={s.phone ? { gap: 12, height: 50, borderLeft: `4px solid ${mark}`, paddingLeft: 10 } : { flex: '1 1 0', flexDirection: 'column', gap: 8, paddingBottom: 10, borderBottom: `4px solid ${mark}` }}><Pic x={c.x} size={s.phone ? 38 : 72} /><span className="min-w-0 w-full" style={{ textAlign: s.phone ? 'left' : 'center' }}><Big text={c.x.name} max={17} min={8} style={{ color: 'var(--ink)' }} /></span><b className="font-logik-extended-bold tabular-nums text-[21px]">{game.deck.fmt(c.v)}</b></div>{gap(k + 1)}</React.Fragment>; })}
        {!s.phone && !over && <Muted className="shrink-0 ml-1">najwięcej</Muted>}
      </div>
    </>
  );
});

// -- Krata -----------------------------------------------------------------------------------------------------------------------

interface Rule { text: string; ok: (p: PlayerX) => boolean }
function rulesOf(model: Model): Rule[] {
  const best = (k: MetricKey, v: number, text: string): Rule => ({ text, ok: (p) => { const b = p.agg[k].best; return !!b && metric(k).get(b) >= v; } });
  const picks = [...model.heroes].sort((a, b) => b.players.length - a.players.length).slice(0, 8);
  return [
    best('kills', 10, '10+ zabójstw w grze'), best('kills', 15, '15+ zabójstw w grze'), best('assists', 20, '20+ asyst w grze'), best('assists', 25, '25+ asyst w grze'), best('gpm', 600, '600+ złota na minutę w grze'), best('lastHits', 300, '300+ last hitów w grze'), best('heroDamage', 30000, '30 tys.+ obrażeń w grze'), best('wards', 15, '15+ wardów w grze'), best('towerDamage', 8000, '8 tys.+ obrażeń budynkom w grze'), best('multi', 3, 'Potrójne zabójstwo'),
    { text: 'Gra bez śmierci', ok: (p: PlayerX) => p.perfs.some((x) => x.deaths === 0) }, { text: '10+ śmierci w grze', ok: (p: PlayerX) => p.perfs.some((x) => x.deaths >= 10) },
    ...(['str', 'agi', 'int', 'all'] as const).map((a): Rule => ({ text: `Grał bohaterem: ${ATTR[a].toLowerCase()}`, ok: (p) => p.heroes.some((h) => getHeroData(h.heroId)?.primary_attr === a) })),
    ...picks.map((h): Rule => ({ text: `Grał ${heroName(h.heroId)}`, ok: (p) => p.heroes.some((x) => x.heroId === h.heroId) })),
  ].filter((r) => { const n = model.players.filter((p) => p.games && r.ok(p)).length; const all = model.players.filter((p) => p.games).length; return n >= 4 && n < all * 0.75; });
}
/** Three players of one team, a different one for each column? */
const fits = (ps: PlayerX[], cols: Rule[]): boolean => ps.some((a) => cols[0].ok(a) && ps.some((b) => b !== a && cols[1].ok(b) && ps.some((c) => c !== a && c !== b && cols[2].ok(c))));
export const Krata = shell('krata', function Grid({ s, hub, g }) {
  const at = usePlaces();
  const game = useMemo(() => { const r = rng(g.seed); const rules = rulesOf(hub.model); const teams = hub.model.teams.filter((t) => t.games.length); for (let k = 0; k < 3000; k++) { const cols = shuffle(rules, r).slice(0, 3); if (cols.length < 3) break; const rows = shuffle(teams.filter((t) => fits(t.players.filter((p) => p.games), cols)), r).slice(0, 3); if (rows.length === 3) return { cols, rows }; } return null; }, [g.seed, hub]);
  const [cells, setCells] = useState<(string | null)[]>(Array(9).fill(null));
  const [on, setOn] = useState(0);
  const [left, setLeft] = useState(12);
  const [bad, setBad] = useState('');
  const items = useMemo(() => hub.model.players.filter((p) => p.games && !cells.includes(p.id)).map(playerItem), [hub, cells]);
  if (!game) return <p className="pt-10" style={MUTED}>Za mało rozegranych gier, żeby ułożyć kratę.</p>;
  const score = cells.filter(Boolean).length;
  const over = score === 9 || left === 0;
  const guess = (id: string) => { const p = hub.model.playerById.get(id)!; const ok = p.team?.id === game.rows[Math.floor(on / 3)].id && game.cols[on % 3].ok(p); const l = left - 1; setLeft(l); if (ok) { const next = [...cells]; next[on] = id; setCells(next); setBad(''); const free = next.findIndex((c) => !c); if (free >= 0) setOn(free); g.submit(next.filter(Boolean).length); } else setBad(p.name); };
  const answers = (k: number) => game.rows[Math.floor(k / 3)].players.filter((p) => p.games && game.cols[k % 3].ok(p));
  const head = s.phone ? 64 : 84;
  const side = s.phone ? 64 : 170;
  const cw = s.phone ? (s.w - side) / 3 : Math.min(230, (s.w * 0.62 - side) / 3);
  const ch = s.phone ? 104 : Math.min(230, (s.h - 90 - head) / 3);
  return (
    <>
      <Top goal="Wpisz gracza, który pasuje do drużyny i do kolumny" stats={[['Próby', left], ['Pola', `${score}/9`]]} again={g.again} />
      <div className={s.phone ? 'mt-5 flex flex-col gap-6' : 'flex-1 min-h-0 flex items-start gap-14 mt-4'}>
        <div className="shrink-0" style={{ display: 'grid', gridTemplateColumns: `${side}px repeat(3, ${cw}px)`, gridTemplateRows: `${head}px repeat(3, ${ch}px)` }}>
          <span />{game.cols.map((c) => <span key={c.text} className="flex items-end justify-center text-center px-2 pb-3 font-bold leading-tight" style={{ fontSize: s.phone ? 13 : 17 }}>{c.text}</span>)}
          {game.rows.map((t, y) => <React.Fragment key={t.id}><span className="flex flex-col items-center justify-center gap-2 pr-3 text-center"><Crest x={t} size={s.phone ? 40 : 74} /><span className="w-full"><Big text={t.name} max={16} min={7} style={{ color: 'var(--ink)' }} /></span></span>
            {[0, 1, 2].map((x) => { const k = y * 3 + x; const p = cells[k] ? hub.model.playerById.get(cells[k]!) : undefined; return <button key={x} type="button" aria-label={`${t.name}, ${game.cols[x].text}`} aria-pressed={on === k} disabled={!!p || over} onClick={() => { setOn(k); setBad(''); }} className="relative outline-none grid place-items-center overflow-hidden" style={{ borderTop: '1px solid var(--line-strong)', borderLeft: '1px solid var(--line-strong)', borderRight: x === 2 ? '1px solid var(--line-strong)' : undefined, borderBottom: y === 2 ? '1px solid var(--line-strong)' : undefined, background: p ? 'color-mix(in srgb, var(--win) 22%, transparent)' : on === k && !over ? 'var(--accent-wash)' : undefined, boxShadow: on === k && !over ? 'inset 0 0 0 3px var(--accent)' : undefined }}>
              {p ? <span className="ov-pop flex flex-col items-center w-full px-2"><Face p={p} size={Math.min(ch * 0.55, 96)} /><span className="w-full text-center mt-2"><Big text={p.name} max={18} min={8} /></span></span> : over ? <span className="px-2 text-center text-[13px]" style={MUTED}>{answers(k).map((q) => q.name).join(', ')}</span> : null}</button>; })}</React.Fragment>)}
        </div>
        <div className="flex-1 min-w-0 w-full self-center">{over ? <Over title={score === 9 ? 'Pełna krata' : `${count(score, 'pole', 'pola', 'pól')} z 9`} again={g.again} /> : <><div className="flex items-center gap-4 mb-5"><Crest x={game.rows[Math.floor(on / 3)]} size={64} /><span className="flex-1 min-w-0"><Big text={game.rows[Math.floor(on / 3)].name} max={26} min={12} /><span className="block text-[17px]">{game.cols[on % 3].text}</span></span></div><Field key={on} items={items} onPick={guess} placeholder="Nick gracza" autoFocus={!s.phone} /><p role="status" className="mt-3 min-h-[24px] font-bold" style={{ color: 'var(--loss)' }}>{bad && `${bad} tu nie pasuje`}</p></>}</div>
      </div>
      {over && score > 0 && s.phone && <To to={at.player(hub.model.playerById.get(cells.find(Boolean)!))}><span /></To>}
    </>
  );
});

// -- Kto wygrał? --------------------------------------------------------------------------------------------------------------------

export const KtoWygral = shell('kto-wygral', function Winner({ s, hub, g }) {
  const at = usePlaces();
  const games = useMemo(() => shuffle(hub.model.games.filter((x) => x.perfs.filter((p) => p.heroId).length === 10), rng(g.seed)), [g.seed, hub]);
  const [i, setI] = useState(0);
  const [guess, setGuess] = useState<boolean | null>(null);
  const [streak, setStreak] = useState(0);
  const [all, setAll] = useState<boolean[]>([]);
  const x = games[i % Math.max(1, games.length)];
  const pick = (radiant: boolean) => { if (guess !== null || !x) return; const ok = radiant === x.radiantWin; setGuess(radiant); setAll([...all, ok]); const n = ok ? streak + 1 : 0; setStreak(n); if (ok) g.submit(n); };
  const next = () => { setI(i + 1); setGuess(null); };
  useKeys((e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { pick(e.key === 'ArrowUp'); return true; } if (e.key === 'Enter' && guess !== null) { next(); return true; } });
  if (!x) return null;
  const h = s.phone ? 150 : (s.h - 214) / 2;
  const side = (radiant: boolean) => { const ps = x.perfs.filter((p) => p.radiant === radiant).sort((a, b) => ROLES.indexOf(a.player?.role as never) - ROLES.indexOf(b.player?.role as never)); const won = x.radiantWin === radiant; const team = radiant ? x.radiantTeam : x.direTeam; const shown = guess !== null; return (
    <button type="button" disabled={shown} onClick={() => pick(radiant)} aria-label={radiant ? 'Wygrał Radiant' : 'Wygrał Dire'} className={`group relative w-full flex items-end outline-none ${s.phone ? 'flex-wrap' : ''}`} style={{ height: h + (s.phone ? 74 : 34), opacity: shown && !won ? 0.35 : 1, transition: 'opacity 300ms', borderBottom: `3px solid ${shown ? (won ? 'var(--win)' : 'var(--line-strong)') : radiant ? '#5b8f3a' : '#a8432f'}` }}>
      <span className="absolute inset-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity" style={{ background: 'linear-gradient(0deg, var(--accent-wash), transparent)' }} />
      <span className="shrink-0 self-center text-left" style={{ width: s.phone ? '100%' : '17%' }}>{shown && team ? <span className={`ov-pop flex ${s.phone ? 'items-center gap-3' : 'flex-col gap-2'}`}><Crest x={team} size={s.phone ? 34 : 76} /><span className="flex-1 min-w-0"><Big text={team.name} max={22} min={9} /></span></span> : <Big text={radiant ? 'Radiant' : 'Dire'} max={30} min={12} style={{ color: radiant ? '#7fb052' : '#d0654f' }} />}</span>
      {ps.map((p, k) => <span key={p.heroId} className="relative min-w-0 pb-2" style={{ flex: s.phone ? '0 0 20%' : '1 1 0' }}><Stand heroId={p.heroId} w="100%" h={h - 14} wide={1.25} i={k} melt={s.phone} /><span className="block text-center mt-2 px-1"><Big text={shown && !s.phone ? p.player?.name ?? '' : heroName(p.heroId)} max={15} min={7} style={{ color: 'var(--ink)' }} /></span></span>)}
    </button>); };
  return (
    <>
      <Top goal="Który draft wygrał?" stats={[['Seria', streak], ['Trafione', `${all.filter(Boolean).length}/${all.length}`], ...(g.best ? [['Rekord serii', g.best] as const] : [])]} />
      <div className="mt-2" key={x.id ?? i}>{side(true)}
        <div className={`flex items-center justify-center h-[62px] whitespace-nowrap ${s.phone ? 'gap-3' : 'gap-8'}`}>{guess === null ? <Muted>Kliknij zwycięzcę</Muted> : <><b className="flex items-center gap-2 text-[18px]" style={{ color: guess === x.radiantWin ? 'var(--win)' : 'var(--loss)' }}>{guess === x.radiantWin ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}{guess === x.radiantWin ? 'Trafione' : 'Pudło'}</b><b className="font-logik-extended-bold text-[26px] tabular-nums">{x.radiantKills}:{x.direKills}</b><Muted>{Math.round(x.duration / 60)} min</Muted><button type="button" className="sx-btn" onClick={next}>Następny</button>{!s.phone && <To to={at.match(x.matchId)} className="sx-quiet">Zobacz mecz</To>}</>}</div>
        {side(false)}</div>
    </>
  );
});
export { topHero };
