'use client';

// The other stages of Przegląd: Bohaterowie the five most contested heroes side by side, Drużyna kolejki
// its five stripes, Osiągnięcia the rarest medal, Elo the strongest teams' lines, drawn as Ranking Elo's.

import { playsRounds } from '../../../domain/pages';
import type { Contest } from '../../../domain/views/heroes';
import { useStatistic, useStats, useWords, vars } from '../../stats-context';
import { usePeriods } from '../../use-periods';
import { Face, Muted, Stand, To, usePlaces } from '../../kit/parts';
import { Stripes } from '../../Stripes';
import { EloChart } from '../elo/EloChart';
import { metal, Ring, useAsked } from '../../kit/medal';
import { after, Big, Kicker, reaching, StageHead, useTurn, type StageProps } from './pieces';

/** Fourth, second, first, third, fifth: where each stands (percent), how wide and tall, how far back. */
const LINEUP = [
  { n: 3, x: 11, w: 27, h: 62, z: 1 }, { n: 1, x: 29, w: 32, h: 76, z: 2 }, { n: 0, x: 50, w: 44, h: 100, z: 3 }, { n: 2, x: 71, w: 32, h: 76, z: 2 }, { n: 4, x: 89, w: 27, h: 62, z: 1 },
] as const;
const times = (c: Contest) => `${c.picks + c.bans}×`;

export function StageHeroes({ view: { heroes }, slim }: StageProps) {
  const t = useWords();
  const at = usePlaces();
  const { hero } = useStats();
  const page = at.page('bohaterowie');
  if (slim) {
    const [top, ...rest] = heroes;
    if (!top) return null;
    return (
      <To to={page} className="block">
        <span className="line-top">
          <span className="line-top-hero"><Stand hero={top.hero} h="100%" wide={1} lazy /></span>
          <span className="line-top-words">
            <span className="block text-[88px]"><Big text={times(top)} className="!text-[color:var(--mark)]" /></span><span className="block text-[26px]"><Big text={hero(top.hero)} lines={2} /></span>
            <Muted className="sc-kicker">{t('inDrafts')}<br />{t('overview.picks', { n: top.picks })}<br />{t('overview.bans', { n: top.bans })}</Muted>
          </span>
        </span>
        <span className="grid grid-cols-4 gap-2 mt-4">
          {rest.map((h) => <span key={h.hero} className="min-w-0"><Stand hero={h.hero} h={110} wide={1} lazy /><span className="block text-[22px]"><Big text={times(h)} /></span><span className="block text-[12px]"><Big text={hero(h.hero)} min={8} lines={2} /></span></span>)}
        </span>
      </To>
    );
  }
  return (
    <>
      <StageHead page="bohaterowie" link={t('overview.to.heroes')}><Kicker>{t('overview.mostContested')}</Kicker></StageHead>
      <To to={page} className="line">
        {LINEUP.map((p, i) => {
          const h = heroes[p.n];
          if (!h) return null;
          return (
            <span key={h.hero} className="contents" data-first={p.n ? undefined : ''}>
              <span className="line-hero" style={vars({ '--x': p.x, '--w': p.w, '--h': p.h, '--z': p.z })}><Stand hero={h.hero} h="100%" wide={1} i={Math.abs(i - 2) * 2} big={!p.n} lazy /></span>
              <span className="line-words stat-up" style={vars({ '--x': p.x })}>
                <span className="line-times"><Big text={times(h)} className={p.n ? '!leading-none' : '!text-[color:var(--mark)] !leading-none'} /></span>
                <span className="line-name"><Big text={hero(h.hero)} /></span>
                <Muted className="block text-[13px]">{t('overview.picks', { n: h.picks })} · {t('overview.bans', { n: h.bans })}</Muted>
              </span>
            </span>
          );
        })}
      </To>
    </>
  );
}

export function StageWeek({ view: { week }, slim }: StageProps) {
  const t = useWords();
  const { format } = useStats();
  const words = usePeriods(week ? [week.key] : []);
  if (!week) return null;
  return (
    <>
      <StageHead page="druzyna-tygodnia" link={t(`overview.to.team-of-the-${playsRounds(format) ? 'round' : 'week'}`)} slim={slim}>
        <span className="week-title"><Big text={words(week.key).label} min={14} /></span>
        <Kicker>{t('overview.bestSeries')}</Kicker>
      </StageHead>
      <Stripes picks={week.positions} form={slim ? 'slim' : 'wide'} />
    </>
  );
}

export function StageAchievements({ view: { achievements: { lit, total, rare } }, held, slim }: StageProps) {
  const t = useWords();
  const s = useStatistic();
  const at = usePlaces();
  const asked = useAsked();
  const { person, clubOf } = useStats();
  const [i, pick] = useTurn('rare', rare.length, held);
  const a = rare[i];
  if (!a) return null;
  return (
    <>
      <StageHead page="osiagniecia" link={t('overview.to.achievements')} slim={slim}>{!slim && <Kicker>{t('overview.reached', { n: lit, all: total })}</Kicker>}</StageHead>
      <div className="rare">
        <div key={`ring ${a.id}`} className="rare-ring stat-pop" style={vars({ '--metal': metal(a.tier) })}>
          <Ring byTier={a.byTier} width={4.4} />
          <Stand hero={a.hero} next={after(rare, i).hero} h="114%" w="106%" wide={1} big lazy />
        </div>
        {/* The list keeps its place whatever is above it, so pointing at a row never moves the rows. */}
        <div className="rare-side">
          <div key={a.id} className="rare-words stat-up">
            <span className="rare-name"><Big text={s(`achievement.${a.id}.name`)} min={18} lines={2} /></span>
            <p className="rare-asked">{asked(a.id, a.thresholds, a.tier)}</p>
            <To to={at.player(a.player)} className="feat-who mt-6">
              <Face person={person(a.player)} size="var(--face)" ring={metal(a.tier)} large />
              <span className="flex-1 min-w-0">
                <span className="feat-name"><Big text={person(a.player)?.name ?? ''} className="stat-name" /></span>
                <span className="block text-[15px]">{clubOf(a.player)?.name}</span>
                <Muted className="block text-[15px]">{t('overview.holders', { n: a.byTier[a.tier], metal: String(a.tier), name: s(`metal.${a.tier}`) })}</Muted>
              </span>
            </To>
          </div>
          {rare.length > 1 && (
            <ul className="rare-list" onPointerEnter={reaching(rare.map((x) => x.hero), 1080)}>
              {rare.map((x, k) => (
                <li key={x.id}>
                  <button type="button" aria-pressed={k === i} onClick={() => pick(k)} onMouseEnter={() => pick(k)} onFocus={() => pick(k)}>
                    <i aria-hidden style={{ background: metal(x.tier) }} /><b>{s(`achievement.${x.id}.name`)}</b><Muted>{person(x.player)?.name}</Muted><Face person={person(x.player)} size="var(--small)" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

/** The chart's height in a window of 1920 px and on a phone; and how many teams a phone shows. */
const [USUAL, SLIM, FEW] = [660, 380, 5];

export function StageElo({ view: { elo }, slim }: StageProps) {
  const t = useWords();
  const lit = elo.lines.slice(0, 1).map((l) => l.team);
  if (slim) return <EloChart view={{ ...elo, lines: elo.lines.slice(0, FEW) }} lit={lit} usual={SLIM} slim className="sc-elo" />;
  return (
    <>
      <StageHead page="elo" link={t('overview.to.elo')}><Kicker>{t('overview.sixTeams')}</Kicker></StageHead>
      <EloChart view={elo} lit={lit} usual={USUAL} className="sc-elo" />
    </>
  );
}
