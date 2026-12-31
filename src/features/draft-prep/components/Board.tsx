'use client';

// Every hero, in four columns as in the game. A press plays the next step; typing anywhere searches.

import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { heroAttr, heroName, type HeroAttr } from '@/features/stats';
import { vars } from '@/features/stats/view';
import { useAdvice, useLit, type Lit } from './advice-hooks';
import { HeroPic, note, sideColor, usePrepWords } from './pieces';
import { usePrep } from './prep-state';

const ATTRIBUTES: { of: HeroAttr; icon: string }[] = [{ of: 'str', icon: 'strength' }, { of: 'agi', icon: 'agility' }, { of: 'int', icon: 'intelligence' }, { of: 'all', icon: 'universal' }];
const ICONS = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/icons';

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
/** A hero's name holds what was typed, whatever the marks and spaces. */
export const named = (hero: number, typed: string) => !typed || plain(heroName(hero)).includes(plain(typed));
export function useHeroes(): number[] {
  const { input } = usePrep();
  return useMemo(() => [...(input?.meta.keys() ?? [])].sort((a, b) => heroName(a).localeCompare(heroName(b))), [input?.meta]);
}

const [GAP, SIDE, HEAD, FIELD] = [3, 16, 30, 44];
/** As many tiles in a row as let the longest column fit; the tiles as large as that allows. */
function tilesOf(w: number, h: number, most: number): { per: number; tw: number; th: number } {
  const column = (w - 3 * SIDE) / 4;
  const wide = (per: number) => (column - (per - 1) * GAP) / per;
  let per = 4;
  while (per < 14 && HEAD + Math.ceil(most / per) * (wide(per) * 1.34 + GAP) > h - FIELD) per++;
  return { per, tw: wide(per), th: Math.min(wide(per) * 1.62, (h - FIELD - HEAD) / Math.ceil(most / per) - GAP) };
}

/** A letter typed anywhere on the page goes to the search. */
function useTyping(field: React.RefObject<HTMLInputElement>): void {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !/^[a-z]$/i.test(e.key) || (e.target as HTMLElement).closest?.('input, select, textarea, [role="dialog"]')) return;
      field.current?.focus();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [field]);
}

function Tile({ hero, taken, off, lit, miss, first, height, play }: { hero: number; taken: boolean; off: boolean; lit: Lit | undefined; miss: boolean; first: boolean; height: number; play: () => void }) {
  const t = usePrepWords();
  return (
    <button type="button" aria-label={heroName(hero)} disabled={taken || off} className="pp-tile" data-miss={miss ? '' : undefined} data-first={first ? '' : undefined} onClick={play}
      style={{ ...vars({ '--v': lit?.value ?? 0 }), height }} {...note(heroName(hero), taken ? t('draft.taken') : lit?.text)}><HeroPic hero={hero} />{lit && !taken && <i />}</button>
  );
}

export function Board({ w, h }: { w: number; h: number }) {
  const t = usePrepWords();
  const { draft } = usePrep();
  const lit = useLit();
  const next = useAdvice(12);
  const heroes = useHeroes();
  const [q, setQ] = useState('');
  const field = useRef<HTMLInputElement>(null);
  useTyping(field);
  const taken = new Set(draft.steps);
  const first = q ? heroes.find((id) => named(id, q) && !taken.has(id)) : undefined;
  const play = (hero: number) => { draft.push(hero, next?.ideas.find((x) => x.hero === hero)?.owner); setQ(''); };
  const columns = ATTRIBUTES.map((a) => ({ ...a, heroes: heroes.filter((id) => heroAttr(id) === a.of) }));
  const { per, tw, th } = tilesOf(w, h, Math.max(1, ...columns.map((c) => c.heroes.length)));
  const typed = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); setQ(''); field.current?.blur(); }
    if (e.key === 'Enter' && first !== undefined) play(first);
  };
  return (
    <div style={{ ...vars({ '--c': sideColor(!!next?.ours) }), width: w }}>
      <label className="pp-search"><Search aria-hidden /><input ref={field} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('draft.search')} aria-label={t('draft.search')} onKeyDown={typed} />{first !== undefined && <b className="text-[14px]">{heroName(first)}</b>}</label>
      <div className="grid grid-cols-4" style={{ columnGap: SIDE }}>
        {columns.map((c) => (
          <div key={c.of} className="min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- the game's own icon, from Valve's server as every hero's picture */}
            <span className="pp-attr" data-attr={c.of}><img src={`${ICONS}/hero_${c.icon}.png`} alt="" width={16} height={16} />{t(`attribute.${c.of}`)}</span>
            <div className="grid" style={{ gridTemplateColumns: `repeat(${per}, ${tw}px)`, gap: GAP }}>
              {c.heroes.map((id) => <Tile key={id} hero={id} taken={taken.has(id)} off={!!next?.done} lit={lit.get(id)} miss={!named(id, q)} first={id === first} height={th} play={() => play(id)} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
