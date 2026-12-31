'use client';

// Meta tygodnia ("Scena"): the most wanted hero of a round or a week on the page, between those that
// rise and those that fall.

import type { MetaPart, Wave } from '../../domain/views/heroes';
import { useStats, useWords } from '../stats-context';
import { useChoice } from '../use-choice';
import { usePeriods } from '../use-periods';
import { Slim, StatsPage, useFormOf, Wide } from '../kit/form';
import { Fit, H, Num, percent, Stand, Words } from '../kit/parts';
import { Rows, type Row } from '../kit/Rows';
import './meta.css';

export function Meta({ view }: { view: MetaPart[] }) {
  const t = useWords();
  const words = usePeriods(view.map((p) => p.key));
  const [key, setKey] = useChoice<string>('period', view.at(-1)?.key ?? '', (v) => view.some((p) => p.key === v));
  const part = view.find((p) => p.key === key) ?? view[view.length - 1];
  if (!part?.contests[0]) return <StatsPage>{null}</StatsPage>;
  return (
    <StatsPage>
      <Words label={t('periods')} items={view.map((p) => [p.key, words(p.key).label] as const)} on={part.key} pick={setKey} className="pt-3 stat-scroll" />
      <Part key={part.key} part={part} />
    </StatsPage>
  );
}

function Part({ part }: { part: MetaPart }) {
  const t = useWords();
  const { hero } = useStats();
  const { phone, h } = useFormOf();
  const [top, ...rest] = part.contests;
  const n = phone ? 5 : h === null ? 9 : Math.max(5, Math.min(9, Math.floor((h - 130) / 50)));
  const moved = (list: Wave[], good: boolean): Row[] => list.slice(0, n).map(([id, share, change]) => ({
    id: String(id), hero: id, sub: t('meta.ofDrafts', { share: percent(share) }), to: null,
    value: <span style={{ color: good ? 'var(--win)' : 'var(--loss)' }}>{good ? '+' : '−'}{Math.round(Math.abs(change) * 100)}</span>,
  }));
  const wanted = (from: number): Row[] => rest.slice(from, from + n).map((c) => ({ id: String(c.hero), hero: c.hero, value: `${c.picks + c.bans}×`, to: null }));
  const left = <Column title={t(part.up ? 'meta.up' : 'meta.most')} rows={part.up ? moved(part.up, true) : wanted(0)} />;
  return (
    <div className="meta">
      <Wide>{left}</Wide>
      <div className="meta-one">
        <Stand hero={top.hero} h="var(--stage)" big wide={1} />
        <span className="block mt-5"><Fit text={hero(top.hero)} max={52} min={20} /></span>
        <span className="flex justify-center gap-10 mt-3"><Num v={<span className="stat-mark">{top.picks + top.bans}×</span>} label={t('inDrafts')} max={38} /><Num v={top.bans} label={t('bansWord', { n: top.bans })} max={38} /><Num v={`${top.wins}:${top.picks - top.wins}`} label={t('gamesWord')} max={38} /></span>
      </div>
      <Slim>{left}</Slim>
      <Column title={t(part.down ? 'meta.down' : 'meta.next')} rows={part.down ? moved(part.down, false) : wanted(n)} />
    </div>
  );
}

const Column = ({ title, rows }: { title: string; rows: Row[] }) => <div className="meta-side"><H className="meta-title">{title}</H><Rows h={50} rows={rows} /></div>;
