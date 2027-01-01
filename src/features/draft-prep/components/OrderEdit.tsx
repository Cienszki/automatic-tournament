'use client';

// A team's order of picks and its players' heroes, to be put right by a captain who knows better.

import { ChevronDown, ChevronUp, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { heroName } from '@/features/stats';
import { Face, mist } from '@/features/stats/view';
import { topHeroes } from '../domain/sheet';
import { useOrder } from './advice-hooks';
import { named, useHeroes } from './Board';
import { COLOR, DataDot, HeroPic, HeroWord, Nick, Restore, RoleGlyph, useHeroNote, usePrepWords } from './pieces';
import { Pop } from './Pop';
import type { Side } from './prep-state';

function HeroList({ name, skip, add }: { name: string; skip: number[]; add: (hero: number) => void }) {
  const t = usePrepWords();
  const [q, setQ] = useState('');
  const list = useHeroes().filter((id) => !skip.includes(id) && named(id, q)).slice(0, 40);
  return (
    <>
      <b className="block mb-1">{t('sheet.add', { name })}</b>
      <input value={q} onChange={(e) => setQ(e.target.value)} className="pp-input mb-3" placeholder={t('sheet.hero')} aria-label={t('sheet.hero')} onKeyDown={(e) => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') { /* Else the press goes on to the button the focus returns to. */ e.preventDefault(); if (list[0] != null) add(list[0]); } }} />
      <div className="grid grid-cols-5 gap-2 max-h-[300px] overflow-y-auto">{list.map((id) => <button key={id} type="button" className="pp-hero" onClick={() => add(id)}><HeroPic hero={id} /><HeroWord hero={id} max={12} /></button>)}</div>
    </>
  );
}

function Row({ side, place, height, n, move, last }: { side: Side; place: number; height: number; n: number; move: (by: -1 | 1) => void; last: boolean }) {
  const t = usePrepWords();
  const heroNote = useHeroNote();
  const { list } = useOrder(side.key);
  const pm = list[place].pm;
  const slot = side.line.find((s) => s.key === pm.p.key);
  if (!slot) return null;
  const { name, key } = slot;
  const heroes = topHeroes(pm, n);
  return (
    <div className="pp-row flex items-center gap-3" style={{ height }}>
      <b className="font-logik-extended-bold tabular-nums text-[24px] w-6 text-right" style={{ color: COLOR[side.key] }}>{place + 1}</b>
      <span className="flex flex-col">
        <button type="button" className="pp-num" disabled={!place} aria-label={t('sheet.earlier', { name })} onClick={() => move(-1)}><ChevronUp aria-hidden /></button>
        <button type="button" className="pp-num" disabled={last} aria-label={t('sheet.later', { name })} onClick={() => move(1)}><ChevronDown aria-hidden /></button>
      </span>
      <Face person={slot} size={Math.min(48, height - 18)} />
      <span className="w-[21%] shrink-0 min-w-0"><Nick slot={slot} max={18} style={{ color: 'var(--ink)' }} /><span className="flex items-center gap-2 text-[13px] mt-0.5 stat-muted"><RoleGlyph role={slot.role} /><DataDot pm={pm} /></span></span>
      <span className="flex-1 min-w-0 flex items-center gap-2">
        {heroes.map((hero) => (
          <span key={hero} className="pp-mine" style={{ width: `min(${(height - 28) * 1.78}px, ${100 / (n + 0.7)}%)` }}>
            <span className="block" {...heroNote(pm, hero)}><HeroPic hero={hero} /><span className="block mt-0.5 text-center"><HeroWord hero={hero} max={12.5} min={7} /></span></span>
            <button type="button" className="pp-x" title={t('sheet.wont', { name, hero: heroName(hero) })} aria-label={t('sheet.wont', { name, hero: heroName(hero) })} onClick={() => side.takeOut(key, hero)}><X aria-hidden /></button>
          </span>
        ))}
        <Pop width={390} title={t('sheet.add', { name })} className="pp-plus" style={{ height: Math.min(48, height - 20), width: Math.min(48, height - 20) }} button={<Plus aria-hidden />}>{(close) => <HeroList name={name} skip={heroes} add={(hero) => { close(); side.putIn(key, hero); }} />}</Pop>
      </span>
    </div>
  );
}

const some = (heroes: Record<string, number[]> | undefined) => Object.values(heroes ?? {}).some((x) => x.length > 0);

export function OrderEdit({ side, h, n }: { side: Side; h: number; n: number }) {
  const t = usePrepWords();
  const { list } = useOrder(side.key);
  const height = Math.min(118, (h - 30) / 5);
  const keys = list.map((o) => o.pm.p.key);
  const move = (place: number, by: -1 | 1) => { const next = [...keys]; [next[place], next[place + by]] = [next[place + by], next[place]]; mist(() => side.setOrder(next)); };
  const changed = !!side.edits.order || some(side.edits.out) || some(side.edits.add);
  return (
    <div>
      {keys.map((key, k) => <Row key={key} side={side} place={k} height={height} n={n} move={(by) => move(k, by)} last={k === keys.length - 1} />)}
      <div className="h-[30px] flex items-center">{changed && <Restore onClick={() => mist(side.clearEdits)}>{t('sheet.restore')}</Restore>}</div>
    </div>
  );
}
