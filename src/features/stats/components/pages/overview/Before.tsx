'use client';

// Przegląd before the first game, in the overview's look: the all-time records as a list and a stage, a
// hero with its huge number, and the previous edition along the bottom.

import { useEffect, useState } from 'react';
import type { PastPlayer, PastView } from '../../../domain/views/past';
import type { StatsPerson } from '../../../domain/views/directory';
import { useNumbers, useStatistic, useWords } from '../../stats-context';
import { roleKey } from '../../kit/Fan';
import { Slim, StatsPage, useFormOf, Wide } from '../../kit/form';
import { Face, Fit, Muted } from '../../kit/parts';
import { after, Big, reaching, still } from './pieces';
import { Feature } from './StageFeature';
import './overview.css';
import './stages.css';
import './before.css';

const NEXT_MS = 6000;
/** One of another tournament: a name and a picture, no page of their own here. */
const someone = ({ name, avatar }: PastPlayer): StatsPerson => ({ id: '', name, avatar, team: null, role: null, slug: null, hero: 0, games: 0 });

function Records({ view: { records } }: { view: PastView }) {
  const t = useWords();
  const s = useStatistic();
  const { phone } = useFormOf();
  const [on, setOn] = useState(0);
  const [over, setOver] = useState(false);
  const n = records.length;
  useEffect(() => {
    if (over || phone || n < 2 || still()) return;
    const timer = window.setTimeout(() => setOn((i) => (i + 1) % n), NEXT_MS);
    return () => window.clearTimeout(timer);
  }, [on, over, phone, n]);
  const r = records[on];
  return (
    <div className="past" onMouseEnter={() => setOver(true)} onMouseLeave={() => setOver(false)}>
      <div className="past-head"><h2 className="past-title"><Big text={t('past.allTime')} className="!text-[color:var(--ink-heading)]" /></h2><p>{t('none')}</p></div>
      <div className="past-stage">
        <Feature key={r.key} kind="past" hero={r.hero} next={phone ? 0 : after(records, on).hero} title={s(`name.${r.key}`)} value={r.text}>
          <span className="feat-who">
            <Face person={someone(r.player)} size="var(--face)" large />
            <span className="flex-1 min-w-0"><span className="feat-name"><Big text={r.player.name} /></span>{r.team && <span className="block text-[16px]">{r.team}</span>}<Muted className="block text-[15px]">{r.heroName} · {r.edition}</Muted></span>
          </span>
        </Feature>
      </div>
      <ol className="sc-topics past-list" onPointerEnter={reaching(records.map((x) => x.hero), 1080)}>
        {records.map((x, i) => (
          <li key={x.key} data-on={i === on ? '' : undefined}>
            <button type="button" aria-pressed={i === on} onClick={() => setOn(i)} onMouseEnter={() => setOn(i)}>
              <span className="flex-1 min-w-0"><Fit text={s(`name.${x.key}`)} max={15} min={10} font="text" className="font-bold !text-[color:var(--ink)]" /></span><b className="font-logik-extended-bold">{x.text}</b>
            </button>
            {i === on && !over && !phone && <i key={on} aria-hidden className="sc-clock" style={{ animationDuration: `${NEXT_MS}ms` }} />}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Edition({ view: { last } }: { view: PastView }) {
  const t = useWords();
  const s = useStatistic();
  const { one } = useNumbers();
  const top = Math.max(...last.best.map((x) => x.points));
  return (
    <section className="edition">
      <div className="min-w-0">
        <Muted className="block">{t('past.edition')}</Muted>
        <span className="block text-[34px]"><Big text={last.name} lines={2} /></span>
        <p className="mt-1">{t('games', { n: last.games })}, {t('past.teams', { n: last.teams })}</p>
        {last.champion && <p className="edition-won">{t('past.champion', { team: last.champion })}</p>}
      </div>
      <ul>
        {last.best.map(({ role, player, points }) => (
          <li key={role}>
            <Face person={someone(player)} size="var(--face)" ring={points === top ? 'var(--mark)' : undefined} large />
            <span className="flex-1 min-w-0">
              <Muted className="block text-[13px] leading-tight">{s(`role.${roleKey(role)}`)}</Muted>
              <span className="block text-[19px]"><Big text={player.name} min={10} /></span>
              <span className="block text-[28px]"><Big text={one(points)} className={points === top ? '!text-[color:var(--mark)]' : ''} /></span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Before({ view }: { view: PastView }) {
  return (
    <StatsPage>
      <Wide><Records view={view} /><Edition view={view} /></Wide>
      <Slim><div className="past-slim"><Records view={view} /><Edition view={view} /></div></Slim>
    </StatsPage>
  );
}
