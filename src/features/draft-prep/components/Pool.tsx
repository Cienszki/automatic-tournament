'use client';

// What a player plays, by period and by how likely they are to pick it, and the bans that stop them.

import { ChevronDown } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { Fit, mist } from '@/features/stats/view';
import { heroName } from '@/features/stats';
import { WINDOWS, type PlayerModel, type Window } from '@/lib/draft-prep/engine';
import { gamesWith, poolOf, say, type Sort, type Stop } from '../domain/advice';
import { useStops } from './advice-hooks';
import { HeroPic, note, percent, useHeroNote, usePrepWords } from './pieces';

/** In a leaning stripe a row starts where the stripe's edge is: `lean` is the slope, `base` how far the list ends above the stripe's foot. */
export interface Slant { lean: number; base: number }
const at = (slant: Slant, up: number): CSSProperties => ({ transform: `translateX(${slant.lean * (slant.base + up)}px)` });

const HEAD = 28;
/** The least and the most a row may take. */
const [LOW, HIGH] = [40, 60];
const MOST = 12;

/** Under three games a share of wins says nothing. */
const tone = (games: number, share: number) => (games < 3 ? 'var(--ink-muted)' : share >= 0.55 ? 'var(--win)' : share <= 0.45 ? 'var(--loss)' : 'var(--ink-muted)');

function Games({ pm, hero, window }: { pm: PlayerModel; hero: number; window: Window }) {
  const heroNote = useHeroNote();
  const { games, wins } = gamesWith(pm, hero, window);
  return (
    <span className="pp-games" {...heroNote(pm, hero, window)}>
      <span className={games ? undefined : 'stat-muted'}>{games || '–'}</span>
      {games > 0 && <span className="pp-share" style={{ color: tone(games, wins / games) }}>{percent(wins / games)}</span>}
    </span>
  );
}

export function Pool({ pm, h, cols, slant }: { pm: PlayerModel; h: number; cols: number; slant: Slant }) {
  const t = usePrepWords();
  const [sort, setSort] = useState<Sort>('chance');
  const room = h - HEAD;
  const n = Math.max(3, Math.min(MOST, Math.floor(room / LOW)));
  const row = Math.min(HIGH, room / n);
  if (!pm.p.heroes.size) return <p className="pt-4 max-w-[46ch] stat-muted" style={at(slant, h / 2)}>{t('player.noGames')}</p>;
  const grid = { gridTemplateColumns: `minmax(0, 1fr) repeat(4, ${cols}px) 58px` };
  const head = (key: Sort) => (
    <button key={key} type="button" aria-pressed={sort === key} className="pp-sort" data-tip-title={t(`window.${key}Tip`)} onClick={() => mist(() => setSort(key))}>{sort === key && <ChevronDown aria-hidden />}{t(`window.${key}`)}</button>
  );
  return (
    <div className="flex flex-col min-h-0" style={{ height: h }}>
      <div className="pp-pool-head" style={{ ...grid, ...at(slant, room + HEAD / 2) }}><span />{WINDOWS.map(head)}{head('chance')}</div>
      {poolOf(pm, sort, n).map((hero, k) => (
        <div key={hero} className="pp-row pp-pool-row" style={{ ...grid, height: row, ...at(slant, room - row * (k + 0.5)) }}>
          <span className="flex items-center gap-3 min-w-0"><HeroPic hero={hero} width={Math.min(78, (row - 7) * 1.78)} /><span className="flex-1 min-w-0"><Fit text={heroName(hero)} max={16} style={{ color: 'var(--ink)' }} /></span></span>
          {WINDOWS.map((w) => <Games key={w} pm={pm} hero={hero} window={w} />)}
          <b className="font-logik-extended-bold text-right tabular-nums text-[17px]">{percent(pm.like.get(hero) ?? 0)}</b>
        </div>
      ))}
    </div>
  );
}

const KNOWN = 3;
/** Why a ban stops them: what they won with the hero, or that it suits them. */
function useWhy(pm: PlayerModel) {
  const t = usePrepWords();
  return ({ hero }: Stop) => {
    const { games, wins } = gamesWith(pm, hero);
    return games >= KNOWN ? t('player.record', { n: games, wins: percent(wins / games) }) : t(games ? 'player.rare' : 'player.meta');
  };
}

/** The list stands on the stripe's foot; its heading right above it. */
export function Stops({ pm, h, slant }: { pm: PlayerModel; h: number; slant: Slant }) {
  const t = usePrepWords();
  const why = useWhy(pm);
  const stops = useStops(pm);
  const row = Math.min(118, h / Math.max(1, stops.length));
  const full = row * stops.length;
  return (
    <>
      <b style={at(slant, full + 28)}>{t('player.stop')}</b>
      {!stops.length && <p className="pt-2 pb-6 stat-muted" style={at(slant, 28)}>{t('player.noStops')}</p>}
      {stops.map((stop, k) => (
        <div key={stop.hero} className="pp-row flex items-center gap-4" style={{ height: row, ...at(slant, full - row * (k + 0.5)) }} {...note(t('player.ban', { hero: heroName(stop.hero) }), stop.parts.map((p) => say(p.label)).join(', '))}>
          <HeroPic hero={stop.hero} width={`min(150px, ${(row - 16) * 1.78}px, 50%)`} />
          <span className="flex-1 min-w-0"><Fit text={heroName(stop.hero)} max={19} min={10} style={{ color: 'var(--ink)' }} /><span className="block text-[13px] leading-tight mt-1 stat-muted">{why(stop)}</span></span>
        </div>
      ))}
    </>
  );
}
