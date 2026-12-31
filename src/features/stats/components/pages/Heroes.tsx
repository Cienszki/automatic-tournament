'use client';

// Bohaterowie ("Ściana"): every hero of the season's drafts on a wall, the most wanted first; the one
// pointed at stands whole beside it with its numbers and its players.

import { useMemo, useState } from 'react';
import type { HeroesView, HeroStat } from '../../domain/views/heroes';
import { useStats, useWords, vars } from '../stats-context';
import { useChoice } from '../use-choice';
import { StatsPage, useFormOf } from '../kit/form';
import { Fit, HeroWide, Num, percent, Stand, Words } from '../kit/parts';
import { Rows } from '../kit/Rows';
import { tileOf } from '../kit/tiles';
import './heroes.css';

const ATTRS = ['', 'str', 'agi', 'int', 'all'] as const;
const SORTS = ['contest', 'picks', 'bans', 'wins'] as const;
type Sort = (typeof SORTS)[number];

const rate = (h: HeroStat) => (h.picks ? h.wins / h.picks : 0);
const VALUE: Record<Sort, (h: HeroStat) => number> = { contest: (h) => h.picks + h.bans, picks: (h) => h.picks, bans: (h) => h.bans, wins: rate };

export function Heroes({ view }: { view: HeroesView }) {
  const t = useWords();
  const { hero } = useStats();
  const [sort, setSort] = useChoice<Sort>('sort', 'contest', (v) => (SORTS as readonly string[]).includes(v));
  const [attr, setAttr] = useChoice<string>('attribute', '', (v) => (ATTRS as readonly string[]).includes(v));
  const [id, setId] = useState(0);
  const list = useMemo(() => view.heroes.filter((h) => (!attr || h.attr === attr) && (sort !== 'wins' || h.picks >= view.least)).sort((a, b) => VALUE[sort](b) - VALUE[sort](a) || VALUE.contest(b) - VALUE.contest(a)), [view, sort, attr]);
  const on = view.heroes.find((h) => h.id === id) ?? list[0];
  const shown = (h: HeroStat) => (sort === 'wins' ? percent(rate(h)) : String(VALUE[sort](h)));
  return (
    <StatsPage>
      <div className="wall-head">
        <Words label={t('attributes')} items={ATTRS.map((k) => [k as string, k ? t(`attribute.${k}`) : t('everyone')] as const)} on={attr} pick={setAttr} />
        <Words label={t('order')} items={SORTS.map((k) => [k, t(`heroes.${k}`)] as const)} on={sort} pick={setSort} />
      </div>
      <div className="wall">
        <div className="wall-tiles" style={vars({ '--tile': tileOf([list.length], { gap: 5, least: 40, most: 128 }) })}>
          {list.map((h, i) => (
            <button key={h.id} type="button" className="wall-tile" aria-label={hero(h.id)} data-tip-title={hero(h.id)} aria-pressed={h === on} onMouseEnter={() => setId(h.id)} onFocus={() => setId(h.id)} onClick={() => setId(h.id)}>
              <HeroWide hero={h.id} width="100%" style={h === on ? undefined : { filter: `saturate(${(1 - (i / list.length) * 0.75).toFixed(3)}) brightness(${(1 - (i / list.length) * 0.35).toFixed(3)})` }} />
              <b>{shown(h)}</b>
            </button>
          ))}
        </div>
        {on && <One key={on.id} hero={on} />}
      </div>
    </StatsPage>
  );
}

function One({ hero: h }: { hero: HeroStat }) {
  const t = useWords();
  const { hero } = useStats();
  const { phone, h: height } = useFormOf();
  const rows = phone ? 4 : height === null ? h.players.length : Math.max(2, Math.floor((height * 0.58 - 230) / 40));
  return (
    <div className="wall-one stat-fresh">
      <Stand hero={h.id} h="var(--stage)" big />
      <span className="block mt-5"><Fit text={hero(h.id)} max={42} min={18} /></span>
      <div className="mt-3 flex gap-7"><Num v={h.picks} label={t('picksWord', { n: h.picks })} max={34} /><Num v={h.bans} label={t('bansWord', { n: h.bans })} max={34} /><Num v={<span className="stat-mark">{h.picks ? percent(rate(h)) : '–'}</span>} label={t('won')} max={34} /></div>
      <Rows className="mt-4" h={40} rows={h.players.slice(0, rows).map(([id, games, wins]) => ({ id, player: id, value: `${wins}:${games - wins}` }))} />
    </div>
  );
}
