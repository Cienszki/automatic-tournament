'use client';

// Etap turnieju on Start: a full-width part of the page. The stages in order with their dates and the current
// one marked; under them what matters now in this format, beside the results.

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useFrame } from '@/features/site/frame';
import { dayKey } from '@/platform/format';
import { resultsNow } from '../domain/lines';
import { shortTable, type Placing, type StageNow } from '../domain/now';
import { stagesNow, type StageName } from '../domain/stages';
import { MatchRow } from './MatchRow';
import { Area, Crest } from './parts';
import { useStart } from './start-context';

type Of<K extends StageNow['kind']> = Extract<StageNow, { kind: K }>;

function Steps() {
  const t = useTranslations('start.stage');
  const words = useTranslations('start');
  const { page, now } = useStart();
  const name = (s: StageName) => (s.kind === 'named' ? s.name : s.kind !== 'swiss' ? t(s.kind) : s.rounds ? t('swiss', { n: s.rounds }) : t('swissOnly'));
  return (
    <ol className="start-steps">
      {stagesNow(page.stages, page.closes, now).map((s) => (
        <li key={s.id} data-state={s.state} className="start-step" aria-current={s.state === 'now' ? 'step' : undefined}>
          <span aria-hidden className="start-step-dot">{s.state === 'done' && <Check className="h-2.5 w-2.5" />}</span>
          <span className="start-step-name font-logik-extended-bold">{name(s.name)}</span>
          <span className="start-step-when">{s.dates && <span>{s.dates}</span>}{s.state === 'now' && <b>{words('now')}</b>}</span>
        </li>
      ))}
    </ol>
  );
}

function ShortTable({ now }: { now: Of<'table'> }) {
  const t = useTranslations('start.stage');
  const { mine, teamOf } = useStart();
  const { slug, name, lines } = shortTable(now.tables, mine?.id ?? null);
  return (
    <Area to={slug && name ? { kind: 'group', id: slug } : { kind: 'tables' }} label={name ?? t('table')}>
      {name && <p className="band-ask band-ask-near font-logik-extended-bold">{name}</p>}
      <ol className="start-short">
        {lines.map((r) => {
          const team = teamOf(r.team);
          return (
            <li key={r.team} data-mine={r.team === mine?.id ? '' : undefined}>
              <span className="start-short-place">{r.place}</span><Crest team={team} size={28} /><span className="start-short-name">{team?.name}</span>
              <span className="start-short-rec">{r.record}</span>{r.points !== null && <b className="font-logik-extended-bold">{r.points}</b>}
            </li>
          );
        })}
      </ol>
    </Area>
  );
}

function Playoffs({ now }: { now: Of<'playoffs'> }) {
  const { data } = useFrame();
  return (
    <Area to={{ kind: data.tables }} label={now.round}>
      <ol className="start-rounds">
        {now.rounds.map((r) => <li key={r.name} data-state={r.state} aria-current={r.state === 'now' ? 'step' : undefined}>{r.state === 'now' && <i aria-hidden />}{r.name}</li>)}
      </ol>
      <div>{now.pairs.map((m) => <MatchRow key={m.id} line={m} />)}</div>
    </Area>
  );
}

function Placings({ places }: { places: readonly Placing[] }) {
  const t = useTranslations('start');
  const { teamOf } = useStart();
  const { data } = useFrame();
  return (
    <Area to={{ kind: data.tables }} label={t(data.tables === 'tables' ? 'stage.table' : 'stage.bracket')}>
      <div className="start-placings">
        {places.map(({ team: id, place: [from, to] }) => {
          const team = teamOf(id);
          return <div key={id}><Crest team={team} size={56} /><span><small>{from === to ? t('place', { n: from }) : t('sharedPlace', { from, to })}</small><b className="font-logik-extended-bold">{team?.name}</b></span></div>;
        })}
      </div>
    </Area>
  );
}

function Results() {
  const t = useTranslations('start');
  const { page, now } = useStart();
  // Etap turnieju shows the pairs of the round being played: they are not listed twice.
  const shown = new Set(page.now?.kind === 'playoffs' ? page.now.pairs.map((m) => m.id) : []);
  const { matchday, lines } = resultsNow(page.results, now === null ? null : dayKey(now, page.zone), shown);
  if (!lines.length) return null;
  return <Area to={{ kind: 'schedule' }} label={matchday ? t('today') : t('results')}><div>{lines.map((m) => <MatchRow key={m.id} line={m} day={!matchday} />)}</div></Area>;
}

export function StagePart() {
  const t = useTranslations('start.stage');
  const { stages, now } = useStart().page;
  if (!stages.length) return null;
  return (
    <section className="start-gutter start-stage" aria-label={t('title')}>
      <Area to={{ kind: 'schedule' }} label={t('title')}><Steps /></Area>
      {now && (
        <div className="start-now">
          {now.kind === 'playoffs' ? <Playoffs now={now} /> : now.kind === 'placings' ? <Placings places={now.places} /> : <ShortTable now={now} />}
          <Results />
        </div>
      )}
    </section>
  );
}
