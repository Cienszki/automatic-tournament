'use client';

// Lista tierów, version 2 (the owner's second round): the best tier stands on the page, the rest on open
// shelves, with everything the live page can do: every position, your own list by dragging, where it
// differs from the data and by how much, starting again, and the picture to download.

import { Download, RotateCcw } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Avatar, HeroImg, ImgProxy } from '@/components/stats-lab/kit';
import { useTournament } from '@/context/TournamentContext';
import type { Model, PlayerX } from '@/features/stats/domain/model';
import { pctRank } from '@/features/stats/domain/rank';
import { count } from '@/lib/plural';
import { HeroWide } from '../../pieces/basics';
import { Tip, TipText } from '../../pieces/tip';
import { Big, Face, Figure, heroName, MARK, Muted, Page, pct, ROLE_ITEMS, topHero, Words, type Hub, type S } from './parts';

const TIERS = ['S', 'A', 'B', 'C', 'D'] as const;
type Tier = (typeof TIERS)[number];
const CUT = [0.92, 0.75, 0.5, 0.25];
const MEANS: Record<Tier, string> = { S: 'Najlepsze 8%', A: 'Kolejne 17%', B: 'Górna połowa', C: 'Dolna połowa', D: 'Najsłabsze 25%' };
type Kind = 'heroes' | 'players';
interface Item { id: string; name: string; score: number; tier: Tier; hero: number; player?: PlayerX; note: string }

function itemsOf(model: Model, kind: Kind, role: string): Item[] {
  const tierAt = (r: number): Tier => TIERS[CUT.findIndex((c) => r >= c)] ?? 'D';
  if (kind === 'heroes') {
    const hs = model.heroes.filter((h) => h.contest >= 3);
    const most = Math.max(1, ...hs.map((h) => h.contest));
    const v = hs.map((h) => 0.6 * ((h.wins + 3) / (h.picks + 6)) + 0.24 * (h.contest / most));
    return hs.map((h, i) => ({ id: String(h.heroId), name: heroName(h.heroId), score: v[i], tier: tierAt(pctRank(v, v[i])), hero: h.heroId, note: `${count(h.picks, 'pick', 'picki', 'picków')}, ${count(h.bans, 'ban', 'bany', 'banów')}, ${h.picks ? `${pct(h.wr)} wygranych` : 'nie grany'}` })).sort((a, b) => b.score - a.score);
  }
  const ps = model.players.filter((p) => p.games >= Math.min(model.minGames, 3) && p.agg.score.avg != null && (!role || p.role === role));
  const v = ps.map((p) => p.agg.score.avg!);
  return ps.map((p, i) => ({ id: p.id, name: p.name, score: v[i], tier: tierAt(pctRank(v, v[i])), hero: topHero(p), player: p, note: `${v[i].toFixed(2)} pkt fantasy na grę, ${p.team?.name ?? ''}` })).sort((a, b) => b.score - a.score);
}

/** The list as a picture: drawn off the screen at one size, its images through our own address. */
function Sheet({ rows, kind, title, sub, refOf }: { rows: { tier: Tier; items: Item[] }[]; kind: Kind; title: string; sub: string; refOf: React.Ref<HTMLDivElement> }) {
  return (
    <div aria-hidden style={{ position: 'fixed', left: -20000, top: 0, pointerEvents: 'none' }}><ImgProxy>
      <div ref={refOf} style={{ width: 1600, padding: '44px 56px', background: 'var(--surface)', color: 'var(--ink)' }}>
        <div className="flex items-end justify-between"><span className="font-logik-extended-bold uppercase leading-none" style={{ fontSize: 58, color: 'var(--ink-title)' }}>{title}</span><span className="text-[20px]" style={{ color: 'var(--ink-muted)' }}>{sub}</span></div>
        {rows.map((r) => <div key={r.tier} className="flex items-center gap-8" style={{ borderTop: `${r.tier === 'S' ? 4 : 1}px solid ${r.tier === 'S' ? 'var(--accent)' : 'var(--line-strong)'}`, padding: '20px 0', marginTop: r.tier === 'S' ? 28 : 0, minHeight: 118 }}>
          <span className="font-logik-extended-bold leading-none shrink-0" style={{ fontSize: r.tier === 'S' ? 104 : 72, width: 96, color: r.tier === 'S' ? 'var(--mark)' : 'var(--ink-heading)' }}>{r.tier}</span>
          <span className="flex flex-wrap gap-3">{r.items.map((it) => <span key={it.id} className="block text-center" style={{ width: kind === 'players' ? 98 : 122 }}>{it.player ? <Avatar player={it.player} size={84} className="mx-auto" /> : <HeroImg heroId={it.hero} style={{ width: 122, height: 69 }} />}{it.player && <span className="block mt-1.5 text-[14px] font-semibold truncate">{it.name}</span>}</span>)}</span>
        </div>)}
        <div className="pt-5 text-[18px]" style={{ borderTop: '1px solid var(--line-strong)', color: 'var(--ink-muted)' }}>dota2inhouse.pl</div>
      </div>
    </ImgProxy></div>
  );
}
async function save(node: HTMLElement, file: string) {
  const { toPng } = await import('html-to-image');
  await Promise.all([...node.querySelectorAll('img')].map((x) => (x.complete ? null : new Promise((done) => { x.onload = done; x.onerror = done; }))));
  await document.fonts?.ready;
  const url = await toPng(node, { pixelRatio: 1.25 }).catch(() => toPng(node, { pixelRatio: 1.25, skipFonts: true }));
  const a = document.createElement('a'); a.href = url; a.download = file; a.click();
}

export function TieryPolki() { return <Page>{(s, hub) => <Shelves s={s} hub={hub} />}</Page>; }
function Shelves({ s, hub }: { s: S; hub: Hub }) {
  const { tournament } = useTournament();
  const [kind, setKind] = useState<Kind>('heroes');
  const [mode, setMode] = useState<'data' | 'mine'>('data');
  const [role, setRole] = useState('');
  const only = kind === 'players' ? role : '';
  const items = useMemo(() => itemsOf(hub.model, kind, only), [hub, kind, only]);
  const key = `nav-tiers-${hub.model.ds.tournamentId}-${kind}-${only || 'all'}`;
  const [mine, setMine] = useState<Record<string, Tier>>({});
  useEffect(() => { try { setMine(JSON.parse(localStorage.getItem(key) || '{}')); } catch { setMine({}); } }, [key]);
  const keep = useCallback((next: Record<string, Tier>) => { setMine(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* no storage */ } }, [key]);
  const own = mode === 'mine';
  const tierOf = (it: Item): Tier => (own ? mine[it.id] ?? it.tier : it.tier);
  const agree = items.length ? items.filter((it) => (mine[it.id] ?? it.tier) === it.tier).length / items.length : 1;
  const rows = TIERS.map((tier) => ({ tier, items: items.filter((it) => tierOf(it) === tier) }));

  // Dragging: the thing follows the pointer and falls on the tier under it.
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; over: Tier | null } | null>(null);
  const dragId = drag?.id;
  useEffect(() => {
    if (!dragId) return;
    const under = (e: PointerEvent) => (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-tier]')?.getAttribute('data-tier') as Tier | null) ?? null;
    const move = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, over: under(e) });
    const up = (e: PointerEvent) => { const t = under(e); if (t) { const it = items.find((x) => x.id === dragId); const next = { ...mine, [dragId]: t }; if (it?.tier === t) delete next[dragId]; keep(next); } setDrag(null); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, [dragId, mine, keep, items]);
  const dragged = drag && items.find((it) => it.id === drag.id);

  const [busy, setBusy] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const file = `tierlista-${tournament?.slug ?? 'turniej'}-${kind}${only ? `-${only.replace(' ', '-').toLowerCase()}` : ''}.png`;
  useEffect(() => { if (!busy || !sheet.current) return; const node = sheet.current; const raf = requestAnimationFrame(() => { save(node, file).finally(() => setBusy(false)); }); return () => cancelAnimationFrame(raf); }, [busy, file]);

  const best = rows[0].items;
  const stand = best.length > 0 && best.length <= (s.phone ? 4 : 9);
  const stage = s.phone ? 150 : s.h * (own ? 0.34 : 0.4);
  const shelf = s.phone ? 0 : (s.h - stage - (s.w < 1500 ? 128 : 100)) / 4;
  const grip = (it: Item) => ({
    onPointerDown: (e: React.PointerEvent) => { if (!own) return; e.preventDefault(); setDrag({ id: it.id, x: e.clientX, y: e.clientY, over: tierOf(it) }); },
    style: { cursor: own ? 'grab' : 'default', opacity: dragId === it.id ? 0.25 : 1, touchAction: own ? 'none' : undefined } as React.CSSProperties,
  });
  const moved = (it: Item) => own && (mine[it.id] ?? it.tier) !== it.tier;
  const badge = (it: Item) => moved(it) && <span className="absolute -top-1 -right-1 z-10 grid place-items-center w-5 h-5 text-[12px] font-bold text-white" style={{ background: 'var(--accent)' }}>{it.tier}</span>;
  const note = (it: Item) => <TipText title={it.name}>{it.note}{moved(it) ? `. Według danych: tier ${it.tier}` : ''}</TipText>;
  const letter = (t: Tier, big?: boolean) => <Tip passive tip={<TipText title={`Tier ${t}`}>{MEANS[t]}</TipText>} className="font-logik-extended-bold leading-none shrink-0" style={big ? { ...MARK, fontSize: s.phone ? 64 : Math.min(150, stage * 0.5), width: s.phone ? 48 : 130 } : { width: s.phone ? 34 : 60, fontSize: 40, color: 'var(--ink-heading)' }}>{t}</Tip>;
  const small = (list: Item[], room: number, tall: number) => {
    const wide = kind === 'players' ? 1 : 1.78;
    let h = s.phone ? 33 : Math.min(tall - 14, 64);
    if (!s.phone) while (h > 20 && Math.ceil((list.length * (h * wide + 8)) / room) * (h + 6) > tall - 8) h -= 1;
    return <span className="flex flex-wrap" style={{ gap: '6px 8px' }}>{list.map((it) => <Tip key={it.id} passive tip={drag ? null : note(it)} className="relative block"><span className="block" {...grip(it)}>{it.player ? <Face p={it.player} size={h} /> : <HeroWide heroId={it.hero} width={h * 1.78} />}</span>{badge(it)}</Tip>)}</span>;
  };
  const lit = (t: Tier): React.CSSProperties => (drag?.over === t ? { background: 'linear-gradient(90deg, var(--accent-wash), transparent)', boxShadow: 'inset 4px 0 0 var(--accent)' } : {});
  return (
    <>
      <div className="pt-3 flex flex-wrap items-center gap-x-9 gap-y-1">
        <Words items={[['heroes', 'Bohaterowie'], ['players', 'Gracze']] as const} on={kind} pick={setKind} />
        <Words items={[['data', 'Według danych'], ['mine', 'Twoja lista']] as const} on={mode} pick={setMode} />
        {kind === 'players' && <Words items={ROLE_ITEMS} on={role} pick={setRole} />}
        <span className="flex items-center gap-6 lg:ml-auto">
          {own && <Muted><b className="tabular-nums" style={{ color: 'var(--ink)' }}>{pct(agree)}</b> zgodności z danymi</Muted>}
          {own && Object.keys(mine).length > 0 && <button type="button" className="sx-quiet" onClick={() => keep({})}><RotateCcw className="w-4 h-4" />Od nowa</button>}
          <button type="button" className="sx-quiet" disabled={busy} onClick={() => setBusy(true)}><Download className="w-4 h-4" />{busy ? 'Zapisuję…' : 'Pobierz obrazek'}</button>
        </span>
      </div>
      <div className="select-none">
        <div data-tier="S" className="flex items-end gap-6 pb-3 mt-1 overflow-visible" style={{ borderBottom: '2px solid var(--accent)', minHeight: s.phone ? undefined : stage + 12, ...lit('S') }}>
          {letter('S', true)}
          {stand ? <div className="flex-1 min-w-0 flex">{best.map((it, i) => (
            <Tip key={it.id} passive tip={drag ? null : note(it)} className="block min-w-0" style={{ flex: '1 1 0', maxWidth: 260 }}>
              <span className="block" {...grip(it)}>
                <span className="relative block ov-up" style={{ height: stage - 40, ['--i' as string]: i }}><span className="ov-floor" style={{ left: '10%', right: '10%', bottom: -10, height: 26 }} /><Figure heroId={it.hero} w={640} wide={1.25} className="ov-shade" />{badge(it)}</span>
                <span className="flex items-center justify-center gap-2 mt-3 px-1">{it.player && !s.phone && <Face p={it.player} size={28} />}<span className={it.player ? 'min-w-0 flex-1' : 'min-w-0 flex-1 text-center'}><Big text={it.name} max={17} min={8} /></span></span>
              </span>
            </Tip>))}</div> : <div className="flex-1 min-w-0 self-center">{small(best, s.w - 180, stage)}</div>}
        </div>
        {rows.slice(1).map((r) => <div key={r.tier} data-tier={r.tier} className="flex items-center gap-6" style={{ height: shelf || undefined, minHeight: 60, borderBottom: '1px solid var(--line)', padding: s.phone ? '10px 0' : undefined, ...lit(r.tier) }}>{letter(r.tier)}{small(r.items, s.w - 110, shelf)}</div>)}
      </div>
      {busy && <Sheet refOf={sheet} rows={rows} kind={kind} title={own ? 'Moja lista tierów' : 'Lista tierów'} sub={`${tournament?.name ?? ''}, ${kind === 'heroes' ? 'bohaterowie' : only ? only.toLowerCase() : 'gracze'}`} />}
      {dragged && drag && createPortal(<div className="fixed z-[9999] pointer-events-none" style={{ left: drag.x, top: drag.y, transform: 'translate(-50%, -50%) rotate(-4deg)', filter: 'drop-shadow(0 10px 14px rgba(0,0,0,.5))' }}>{dragged.player ? <Face p={dragged.player} size={76} /> : <HeroWide heroId={dragged.hero} width={124} />}</div>, document.querySelector('.v9') ?? document.body)}
    </>
  );
}
