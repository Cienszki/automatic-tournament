'use client';

// Duety i kontry ("Towarzystwo"): one hero in the middle, its best company on the left, its hardest
// rivals on the right; every hero in them opens its own.

import { strength, type Company, type HeroCompany } from '../../domain/views/heroes';
import { mist } from '../mist';
import { useStats, useWords } from '../stats-context';
import { useChoice } from '../use-choice';
import { Slim, StatsPage, useFormOf, Wide } from '../kit/form';
import { Fit, H, HeroIcon, HeroWide, Muted, Num, percent, Stand } from '../kit/parts';
import './matchups.css';

/** Heroes in the row over the page: on a computer, on a phone. */
const [ROW, ROW_SLIM] = [30, 14];

export function Matchups({ view }: { view: HeroCompany[] }) {
  const { hero } = useStats();
  const slug = (id: number) => hero(id).toLowerCase().replace(/[^a-z]+/g, '-');
  const [on, setOn] = useChoice<string>('hero', slug(view[0].id), (v) => view.some((h) => slug(h.id) === v));
  const pick = (id: number) => mist(() => setOn(slug(id)));
  const h = view.find((x) => slug(x.id) === on) ?? view[0];
  return (
    <StatsPage>
      <div className="match-heroes stat-crests" data-keep="">
        {view.slice(0, ROW).map((x, i) => <button key={x.id} type="button" className={i >= ROW_SLIM ? 'match-more' : undefined} aria-label={hero(x.id)} data-tip={hero(x.id)} aria-pressed={x === h} onClick={() => { if (x !== h) pick(x.id); }}><HeroIcon hero={x.id} size={34} /></button>)}
      </div>
      <One key={h.id} hero={h} pick={pick} />
    </StatsPage>
  );
}

function One({ hero: h, pick }: { hero: HeroCompany; pick: (id: number) => void }) {
  const t = useWords();
  const { hero } = useStats();
  const beside = <Column title={t('matchups.beside')} list={h.beside} pick={pick} left />;
  return (
    <div className="match">
      <Wide>{beside}</Wide>
      <div className="match-one">
        <Stand hero={h.id} h="var(--stage)" big wide={1.15} />
        <span className="block mt-5"><Fit text={hero(h.id)} max={46} min={18} /></span>
        <span className="flex justify-center gap-10 mt-2"><Num v={h.picks} label={t('picksWord', { n: h.picks })} max={32} /><Num v={<span className="stat-mark">{percent(h.wins / h.picks)}</span>} label={t('won')} max={32} /></span>
      </div>
      <Slim>{beside}</Slim>
      <Column title={t('matchups.against')} list={h.against} pick={pick} />
    </div>
  );
}

function Column({ title, list, pick, left }: { title: string; list: Company[]; pick: (id: number) => void; left?: boolean }) {
  const t = useWords();
  const { hero } = useStats();
  const { phone, h } = useFormOf();
  const n = phone ? 5 : h === null ? list.length : Math.max(4, Math.min(8, Math.floor((h - 190) / 62)));
  return (
    <div className="match-side" data-left={left ? '' : undefined}>
      <H className="match-title">{title}</H>
      {list.slice(0, n).map(([id, games, wins]) => (
        <button key={id} type="button" onClick={() => pick(id)} className="stat-li match-row">
          <HeroWide hero={id} width={78} />
          <span className="flex-1 min-w-0"><Fit text={hero(id)} max={18} className="!text-[color:var(--ink)]" /><Muted className="text-[13px]">{t('games', { n: games })}</Muted></span>
          <b className="font-logik-extended-bold" style={{ color: strength(games, wins) >= 0.5 ? 'var(--win)' : 'var(--loss)' }}>{wins}:{games - wins}</b>
        </button>
      ))}
    </div>
  );
}
