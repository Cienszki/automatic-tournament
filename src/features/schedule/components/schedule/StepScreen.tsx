// Terminarz: one step of the schedule. The steps are the folder tabs above it (the section's
// layout), so the page never repeats the step's name but for a screen reader. Server component: the
// same page for everybody, stored until a result changes it.

import { useTranslations } from 'next-intl';
import { hrefOf } from '@/features/site';
import { matchPlace } from '../../domain/match-place';
import type { Step } from '../../domain/steps';
import type { ScheduleView } from '../../domain/view';
import { momentWords, stepName } from '../../domain/words';
import { Divisions } from './Divisions';
import { DaysPoster, RoundPoster } from './Poster';
import { MyNextLine, type NextLine } from './visitor';
import '../schedule.css';

/** The next matches that stand on another step, by team: the one visitor who plays in it sees it said here. */
function elsewhere(view: ScheduleView, step: Step): Record<string, NextLine> {
  const { season } = view;
  return Object.fromEntries([...view.nextOf].flatMap(([team, m]) => {
    const other = season.teams.get((m.a === team ? m.b : m.a) ?? '');
    if (!other || m.at === null || step.matches.some((x) => x.id === m.id)) return [];
    return [[team, { href: hrefOf(view.base, matchPlace(m)), opponent: { name: other.name, tag: other.tag, logoUrl: other.logoUrl }, when: momentWords(m.at, season) }]];
  }));
}

/** A step with nothing to list yet: its name for a screen reader and what it waits for. */
function Waiting({ name, title, note }: { name: string; title: string; note?: string }) {
  return (
    <div className="sch-waiting">
      <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold"><span className="sr-only">{name}, </span>{title}</h1>
      {note && <p>{note}</p>}
    </div>
  );
}

function Body({ view, step }: { view: ScheduleView; step: Step }) {
  if (step.days) return <DaysPoster view={view} step={step} />;
  const divisions = view.season.format === 'league' && step.matches.some((m) => m.groupId !== null);
  return divisions ? <Divisions view={view} step={step} /> : <RoundPoster view={view} step={step} />;
}

export function StepScreen({ view, step }: { view: ScheduleView; step: Step }) {
  const t = useTranslations('schedule');
  const { season } = view;
  const name = stepName(t, step.name, season, 'long');
  const byes = step.byes.flatMap((id) => season.teams.get(id)?.name ?? []);
  return (
    <div className="sch">
      {step.pendingAfter !== null ? (
        <Waiting name={name} title={t('pendingTitle')} note={t('pending', { n: step.pendingAfter + 1, previous: step.pendingAfter })} />
      ) : !step.matches.length ? (
        <Waiting name={name} title={step.undated ? t('noTimes') : t('noMatches')} />
      ) : (
        <>
          <h1 data-screen-title tabIndex={-1} className="sr-only">{name}</h1>
          <MyNextLine byTeam={elsewhere(view, step)} />
          <Body view={view} step={step} />
        </>
      )}
      {byes.length > 0 && <p className="sch-byes">{t('byes', { n: byes.length, teams: byes.join(', ') })}</p>}
    </div>
  );
}
