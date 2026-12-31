'use client';

// Przegląd ("Scena"): the topics stand on the left with their best number; the chosen one fills an open
// stage with a picture of its own, and the list moves on by itself until somebody points at it. On a phone
// every topic is a stage of its own, one under another.

import { ChevronRight } from 'lucide-react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { metric } from '../../../domain/metrics';
import { playsRounds } from '../../../domain/pages';
import type { OverviewView } from '../../../domain/views/overview';
import { useStatistic, useStats, useWords } from '../../stats-context';
import { usePeriods } from '../../use-periods';
import { Slim, StatsPage, useFormOf, Wide } from '../../kit/form';
import { Crest, Face, HeroIcon, To, usePlaces } from '../../kit/parts';
import { Band } from './Band';
import { Big, still, useAverage, type StageProps } from './pieces';
import { StageRankings, StageRecords } from './StageFeature';
import { StageLeaders } from './StageLeaders';
import { StageAchievements, StageElo, StageHeroes, StageWeek } from './StageRest';
import './overview.css';
import './stages.css';

interface Topic { id: string; page: string; title: string; Stage: ComponentType<StageProps>; value: string; line: string; /** In what the best number is the best. */ of?: string; face: ReactNode }
const NEXT_MS = 10000;
const FACE = 44;

/** Every topic the season has something for, with its best number. */
function useTopics(view: OverviewView): Topic[] {
  const t = useWords();
  const s = useStatistic();
  const { format, person, club, hero } = useStats();
  const average = useAverage();
  const words = usePeriods(view.week ? [view.week.key] : []);
  const who = (id: string) => ({ line: person(id)?.name ?? '', face: <Face person={person(id)} size={FACE} /> });
  const topic = (id: string, page: string, Stage: Topic['Stage'], best: Omit<Topic, 'id' | 'page' | 'Stage' | 'title'> | undefined): Topic[] => (best ? [{ id, page, Stage, title: t(`page.${id}`), ...best }] : []);
  const top = view.ranks[view.ranks.length - 1]?.rows[0];
  const [record, leader, contest, rare, elo] = [view.records[0], view.leaders[0], view.heroes[0], view.achievements.rare[0], view.elo.lines[0]];
  const pick = [...(view.week?.positions ?? [])].sort((a, b) => b.best.points - a.best.points)[0];
  return [
    ...topic('rankings', 'rankingi', StageRankings, top && { value: top.points.toFixed(1), line: club(top.id)?.name ?? '', face: <Crest club={club(top.id)} size={FACE} /> }),
    ...topic('records', 'rekordy', StageRecords, record && { value: metric(record.key).fmt(record.best.value), of: s(`name.${record.key}`), ...who(record.best.player) }),
    ...topic('leaders', 'liderzy', StageLeaders, leader && { value: average(leader.key, leader.rows[0].value), of: s(`name.${leader.key}`), ...who(leader.rows[0].player) }),
    ...topic('heroes', 'bohaterowie', StageHeroes, contest && { value: `${contest.picks + contest.bans}×`, line: hero(contest.hero), face: <HeroIcon hero={contest.hero} size={FACE} /> }),
    ...topic(playsRounds(format) ? 'team-of-the-round' : 'team-of-the-week', 'druzyna-tygodnia', StageWeek, pick && { value: pick.best.points.toFixed(1), of: words(view.week!.key).label, ...who(pick.best.player) }),
    ...topic('achievements', 'osiagniecia', StageAchievements, rare && { value: `${view.achievements.lit}/${view.achievements.total}`, of: s(`achievement.${rare.id}.name`), ...who(rare.player) }),
    ...topic('elo', 'elo', StageElo, elo && { value: String(Math.round(elo.rating)), line: club(elo.team)?.name ?? '', face: <Crest club={club(elo.team)} size={FACE} /> }),
  ];
}

function Scene({ view, topics }: { view: OverviewView; topics: Topic[] }) {
  const { phone } = useFormOf();
  const at = usePlaces();
  const [on, setOn] = useState(0);
  const [over, setOver] = useState<'list' | 'stage' | null>(null);
  const n = topics.length;
  useEffect(() => {
    if (over || phone || still()) return;
    const timer = window.setTimeout(() => setOn((i) => (i + 1) % n), NEXT_MS);
    return () => window.clearTimeout(timer);
  }, [on, over, phone, n]);
  const { id, title, Stage } = topics[on];
  return (
    <div className="sc-top">
      <ol className="sc-topics" onMouseEnter={() => setOver('list')} onMouseLeave={() => setOver(null)}>
        {topics.map((x, i) => (
          <li key={x.id} data-on={i === on ? '' : undefined}>
            <To to={at.page(x.page)} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)}>
              <span className="sc-face">{x.face}</span>
              <span className="flex-1 min-w-0">
                <span className="sc-topic"><Big text={x.title} min={10} className="!text-[color:var(--ink-heading)]" /></span>
                <span className="sc-line">{x.of && <span className="sc-of">{x.of}, </span>}{x.line}</span>
              </span>
              <b className="font-logik-extended-bold">{x.value}</b>
            </To>
            {i === on && !over && <i key={on} aria-hidden className="sc-clock" style={{ animationDuration: `${NEXT_MS}ms` }} />}
          </li>
        ))}
      </ol>
      <section key={id} aria-label={title} className="sc-stage" data-stage={id} onMouseEnter={() => setOver('stage')} onMouseLeave={() => setOver(null)}>
        <Stage view={view} held={over === 'stage'} />
      </section>
    </div>
  );
}

export function Overview({ view }: { view: OverviewView }) {
  const at = usePlaces();
  const topics = useTopics(view);
  return (
    <StatsPage>
      <Wide><Scene view={view} topics={topics} /><Band view={view} /></Wide>
      <Slim>
        <div className="sc-slim">
          {topics.map(({ id, page, title, Stage }) => (
            <section key={id}>
              <To to={at.page(page)} className="sc-title-link"><h2 className="sc-title">{title}</h2><ChevronRight aria-hidden /></To>
              <div className="sc-stage" data-stage={id} data-slim=""><Stage view={view} held={false} slim /></div>
            </section>
          ))}
          <Band view={view} slim />
        </div>
      </Slim>
    </StatsPage>
  );
}
