'use client';

// Giełda graczy ("Notowania"): the market's tape, one player's price across the page, everybody's beside.

import { useMemo, type CSSProperties } from 'react';
import type { Stock, StocksView } from '../../domain/views/stocks';
import { mist } from '../mist';
import { useNumbers, useStats, useWords, vars } from '../stats-context';
import { useChoice, usePerson } from '../use-choice';
import { StatsPage, useFormOf } from '../kit/form';
import { Crest, Face, Fit, HeroIcon, Muted, To, usePlaces, Words } from '../kit/parts';
import { usePager } from '../kit/Rows';
import { curve } from '../kit/curve';
import './stocks.css';

const SORTS = ['now', 'up', 'down'] as const;
type Sort = (typeof SORTS)[number];
/** The tape's players; a row of the list and what stands around it, in pixels. */
const [TAPE, ROW, AROUND, LONGEST] = [40, 42, 152, 22];

const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(0)}%`;
const way = (v: number): CSSProperties => ({ color: v >= 0 ? 'var(--win)' : 'var(--loss)' });

export function Stocks({ view }: { view: StocksView }) {
  const ids = useMemo(() => new Set(view.map((x) => x.player)), [view]);
  const [person, pick] = usePerson(view[0]?.player ?? '', ids);
  const x = view.find((s) => s.player === person.id) ?? view[0];
  if (!x) return <StatsPage>{null}</StatsPage>;
  return (
    <StatsPage>
      <Tape list={view.slice(0, TAPE)} pick={pick} />
      <div className="stk">
        <Line key={x.player} stock={x} />
        <Market view={view} on={x.player} pick={pick} />
      </div>
    </StatsPage>
  );
}

function Tape({ list, pick }: { list: StocksView; pick: (id: string) => void }) {
  const { person, clubOf } = useStats();
  const { one } = useNumbers();
  // Twice, so that the tape never ends; the second is only for the eye.
  const half = (second: boolean) => (
    <div className="flex shrink-0" aria-hidden={second || undefined}>
      {list.map((q) => (
        <button key={q.player} type="button" tabIndex={second ? -1 : 0} onClick={() => mist(() => pick(q.player))}>
          <Crest club={clubOf(q.player)} size={20} /><b>{person(q.player)?.name}</b><span>{one(q.now)}</span><b style={way(q.change)}>{q.change > 0 ? '▲' : q.change < 0 ? '▼' : ''} {signed(q.change)}</b>
        </button>
      ))}
    </div>
  );
  return <div data-keep="" className="stk-tape" style={vars({ '--t': `${list.length * 3.2}s` })}><div>{half(false)}{half(true)}</div></div>;
}

function Line({ stock: x }: { stock: Stock }) {
  const t = useWords();
  const at = usePlaces();
  const { one } = useNumbers();
  const { person, clubOf, hero } = useStats();
  const p = person(x.player);
  const all = [...x.prices, ...x.games.map((g) => g.score)];
  const [lo, hi] = [Math.min(...all) * 0.92, Math.max(...all) * 1.04];
  const across = (i: number) => i / Math.max(1, x.prices.length - 1);
  const down = (v: number) => 1 - (v - lo) / (hi - lo);
  const path = curve(x.prices.map((v, i) => [across(i), down(v)]));
  const pc = (v: number) => `${(v * 100).toFixed(2)}%`;
  return (
    <div className="stk-line">
      <To to={at.player(x.player)} className="stk-who">
        <Face person={p} size="var(--face)" large />
        <span className="flex-1 min-w-0"><span className="stk-name"><Fit text={p?.name ?? ''} max="1em" min={16} className="stat-name" /></span><Muted>{clubOf(x.player)?.name}</Muted></span>
        <span className="text-right"><span className="stk-now font-logik-extended-bold">{one(x.now)}</span><b style={way(x.change)}>{signed(x.change)}</b> <Muted>{t('inLastThree')}</Muted></span>
      </To>
      <div className="stk-chart">
        {[0.25, 0.5, 0.75].map((k) => <span key={k} className="stk-grid" style={{ top: `calc(30px + (100% - 74px) * ${1 - k})` }}><i>{(lo + (hi - lo) * k).toFixed(0)}</i></span>)}
        <div className="stk-plot">
          <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none">
            <defs><linearGradient id="stk-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".42" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
            <path d={`${path}L1 1L0 1Z`} fill="url(#stk-fill)" />
            <path d={path} className="stk-price" vectorEffect="non-scaling-stroke" />
          </svg>
          {x.games.map((g, i) => {
            const [a, b] = [down(x.prices[i]), down(g.score)];
            return (
              <span key={i}>
                <span className="stk-gap" style={{ left: pc(across(i)), top: pc(Math.min(a, b)), height: pc(Math.abs(a - b)) }} />
                <span className="stk-dot" data-tip={t('pointsWith', { hero: hero(g.hero), n: one(g.score) })} style={{ left: pc(across(i)), top: pc(b), background: g.win ? 'var(--win)' : 'var(--loss)' }} />
              </span>
            );
          })}
        </div>
        <div className="stk-heroes" style={vars({ '--n': x.games.length })}>{x.games.map((g, i) => <span key={i} style={{ left: pc(across(i)) }}><HeroIcon hero={g.hero} size="var(--icon)" /></span>)}</div>
      </div>
    </div>
  );
}

function Market({ view, on, pick }: { view: StocksView; on: string; pick: (id: string) => void }) {
  const t = useWords();
  const { person } = useStats();
  const { one } = useNumbers();
  const { phone, h } = useFormOf();
  const [sort, setSort] = useChoice<Sort>('sort', 'now', (v) => (SORTS as readonly string[]).includes(v));
  const list = useMemo(() => (sort === 'now' ? view : [...view].sort((a, b) => (sort === 'up' ? b.change - a.change : a.change - b.change))), [view, sort]);
  const { rows, pager } = usePager(list, phone ? 10 : h === null ? LONGEST : Math.max(6, Math.floor((h - AROUND) / ROW)), sort);
  return (
    <div className="stk-list">
      <Words label={t('order')} items={SORTS.map((k) => [k, t(`stocks.${k}`)] as const)} on={sort} pick={setSort} />
      <ol>
        {rows.map((q) => (
          <li key={q.player} className="stat-li" data-on={q.player === on ? '' : undefined}>
            <button type="button" className="stat-row" aria-pressed={q.player === on} onClick={() => mist(() => pick(q.player))}>
              <Face person={person(q.player)} size={32} /><span className="flex-1 min-w-0"><Fit text={person(q.player)?.name ?? ''} max={16} className="!text-[color:var(--ink)]" /></span>
              <Spark prices={q.prices} color={q.change >= 0 ? 'var(--win)' : 'var(--loss)'} /><span className="stk-change" style={way(q.change)}>{signed(q.change)}</span><b className="stk-price-of font-logik-extended-bold">{one(q.now)}</b>
            </button>
          </li>
        ))}
      </ol>
      {pager}
    </div>
  );
}

function Spark({ prices, color }: { prices: readonly number[]; color: string }) {
  const [lo, hi] = [Math.min(...prices), Math.max(...prices)];
  const path = curve(prices.map((v, i) => [i / Math.max(1, prices.length - 1), 1 - (v - lo) / Math.max(1e-6, hi - lo)]));
  return <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none" className="stk-spark"><path d={path} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" /></svg>;
}
