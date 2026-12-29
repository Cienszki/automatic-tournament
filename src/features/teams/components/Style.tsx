'use client';

// Styl gry: which side the team starts on and how often it picks first, how long and bloody its games
// are among all teams, and the heroes it picks, bans and is denied.

import { useTranslations } from 'next-intl';
import type { HeroFaces } from '../domain/heroes';
import type { TeamStyle } from '../domain/team-page';
import { clock, Hero, Label, percent } from './parts';
import { vars } from './teams-context';

/** A share of the games: two numbers over a bar cut by the band's slant. */
function Split({ n, of, names, tip }: { n: number; of: number; names: [string, string]; tip: string }) {
  const share = n / of;
  // Rounded one by one, 12.5% and 87.5% would add up to 101.
  const first = Math.round(share * 100);
  return (
    <button type="button" className="tm-stat" data-tip={tip}>
      <span className="tm-split-names">
        {[first, 100 - first].map((value, i) => (
          <span key={i} data-lit={(i ? 1 - share : share) >= 0.5 ? '' : undefined}><b className="font-logik-extended-bold">{value}%</b><small>{names[i]}</small></span>
        ))}
      </span>
      <span aria-hidden className="tm-split"><i style={{ width: `calc(${share * 100}% + 4px)` }} /><i /></span>
    </button>
  );
}

/** The team's average on the scale of all teams, the smallest at the left. */
function Scale({ value, all, text, name, ends, tip }: { value: number; all: number[]; text: string; name: string; ends: [string, string]; tip: string }) {
  const [lo, hi] = [Math.min(...all), Math.max(...all)];
  const at = (v: number) => ({ left: `${(hi > lo ? 1 + ((v - lo) / (hi - lo)) * 98 : 50).toFixed(2)}%` });
  return (
    <button type="button" className="tm-stat" data-tip={tip}>
      <span className="tm-scale-names"><b className="font-logik-extended-bold">{text}</b><small>{name}</small></span>
      <span aria-hidden className="tm-scale">{all.map((v, i) => <i key={i} style={at(v)} />)}<i data-on="" style={at(value)} /></span>
      <span aria-hidden className="tm-ends"><small>{ends[0]}</small><small>{ends[1]}</small></span>
    </button>
  );
}

function HeroColumn({ title, items, faces }: { title: string; items: { hero: number; n: number; note: string }[]; faces: HeroFaces }) {
  return (
    <div>
      <p>{title}</p>
      {items.map((h) => <span key={h.hero} className="tm-counted tm-counted-big"><Hero id={h.hero} faces={faces} note={h.note} /><b>{h.n}</b></span>)}
    </div>
  );
}

export function Style({ style, faces }: { style: TeamStyle; faces: HeroFaces }) {
  const t = useTranslations('teamPage');
  const { games, radiant, firstPick, length, kills } = style;
  const lengths = length.won && length.lost ? t('lengthBoth', { won: clock(length.won), lost: clock(length.lost) })
    : length.won ? t('lengthWon', { won: clock(length.won) }) : length.lost ? t('lengthLost', { lost: clock(length.lost) }) : '';
  const bans = (list: TeamStyle['bansBy']) => list.map((h) => ({ hero: h.hero, n: h.games, note: t('banTip', { n: h.games, all: games }) }));
  const columns = [
    { title: t('picks'), items: style.picks.map((h) => ({ hero: h.hero, n: h.games, note: t('heroTip', { n: h.games, wr: percent(h.won / Math.max(1, h.games)) }) })) },
    { title: t('bansAgainst'), items: bans(style.bansAgainst) },
    { title: t('bansBy'), items: bans(style.bansBy) },
  ];
  const most = Math.max(...columns.map((c) => c.items.length));
  return (
    <section className="tm-col tm-style">
      <Label>{t('style')}</Label>
      <div className="tm-room">
        <div className="tm-stats">
          <Split n={radiant} of={games} names={['Radiant', 'Dire']} tip={t('radiantTip', { n: radiant, all: games })} />
          {firstPick.of > 0 ? <Split n={firstPick.n} of={firstPick.of} names={[t('firstPick'), t('secondPick')]} tip={t('firstPickTip', { n: firstPick.n, all: firstPick.of })} /> : <span />}
          <Scale value={length.value} all={length.all} text={clock(length.value)} name={t('length')} ends={[t('shorter'), t('longer')]} tip={`${t('scaleTip')} ${lengths}`.trim()} />
          <Scale value={kills.value} all={kills.all} text={kills.value.toFixed(1)} name={t('kills')} ends={[t('fewer'), t('more')]} tip={`${t('scaleTip')} ${t('killsTip', { them: kills.against.toFixed(1) })}`} />
        </div>
        <div className="tm-heroes" style={vars({ '--most': most })}>{columns.map((c) => <HeroColumn key={c.title} {...c} faces={faces} />)}</div>
      </div>
    </section>
  );
}
