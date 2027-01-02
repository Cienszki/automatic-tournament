'use client';

// Liderzy's stage: three heroes on a podium of the accent, their numbers and names on its steps.

import { useStatistic, useStats, useWords, vars } from '../../stats-context';
import { Face, Stand, To, usePlaces } from '../../kit/parts';
import { after, Big, Kicker, reaching, StageHead, Turns, useAverage, useTurn, type StageProps } from './pieces';

/** Second, first, third: their step's height and the hero's room above it (shares of the stage), their colour's strength. */
const STEPS = [{ place: 1, foot: 0.32, up: 0.46, tone: 62 }, { place: 0, foot: 0.4, up: 0.58, tone: 92 }, { place: 2, foot: 0.26, up: 0.42, tone: 44 }] as const;

export function StageLeaders({ view, held, slim }: StageProps) {
  const t = useWords();
  const s = useStatistic();
  const at = usePlaces();
  const { person, clubOf } = useStats();
  const average = useAverage();
  const list = view.leaders;
  const [i, pick] = useTurn('leaders', list.length, held);
  const heroesOf = (x: (typeof list)[number]) => x.rows.map((r) => person(r.player)?.hero ?? 0);
  const l = list[i];
  if (!l) return null;
  return (
    <>
      <StageHead page="liderzy" link={t('overview.to.leaders')} slim={slim}>
        <div key={l.key} className="stat-up"><span className="step-title"><Big text={s(`name.${l.key}`)} min={14} /></span><Kicker>{t('overview.average')}</Kicker></div>
      </StageHead>
      <div className="steps">
        {STEPS.map(({ place, foot, up, tone }) => {
          const r = l.rows[place];
          const p = person(r.player);
          return (
            <To key={`${l.key}${place}`} to={at.player(r.player)} className="step" data-first={place ? undefined : ''}
              style={vars({ '--foot': foot, '--up': up, '--light': `${tone}%`, '--dark': `${Math.round(tone * 0.4)}%` })}>
              {p && p.hero > 0 && <Stand hero={p.hero} next={heroesOf(after(list, i))[place]} h="var(--hero)" i={4 - place} wide={1.2} lazy />}
              <span className="step-block stat-rise" style={vars({ '--i': 2 - place })} />
              <span className="step-words stat-up" style={vars({ '--i': 5 })}>
                <span className="step-value"><Big text={average(l.key, r.value)} className="!text-white" /></span>
                <span className="step-who">
                  <Face person={p} size="var(--face)" ring="rgba(255,255,255,.75)" large />
                  <span className="step-name"><Big text={p?.name ?? ''} min={9} className="stat-name !text-white" />{!slim && <span className="step-team">{clubOf(r.player)?.name}</span>}</span>
                </span>
              </span>
            </To>
          );
        })}
      </div>
      <Turns items={list.map((x) => ({ key: x.key, label: s(`name.${x.key}`) }))} on={i} pick={pick} reach={reaching(list.flatMap(heroesOf), 640)} />
    </>
  );
}
