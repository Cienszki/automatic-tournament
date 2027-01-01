'use client';

// A match as one line: when, the two teams, the score between them. On a phone the teams stand one above the
// other, so that no name is broken by letters.

import { useTranslations } from 'next-intl';
import type { MatchLine } from '../domain/lines';
import { Crest, PlaceLink, vars } from './parts';
import { useStart } from './start-context';
import './match-row.css';

function Side({ line, i, size }: { line: MatchLine; i: 0 | 1; size: number }) {
  const team = useStart().teamOf(line.teams[i]);
  const state = line.won === null ? undefined : line.won === i ? 'won' : 'lost';
  return (
    <span className="mrow-side" data-state={state} data-side={i ? 'b' : 'a'} data-open={team ? undefined : ''}>
      <Crest team={team} size={size} />
      <span className="mrow-name font-logik-extended-bold"><span style={vars({ '--em': team?.fit.title ?? line.fits[i] })}>{line.names[i]}</span></span>
    </span>
  );
}

function When({ line, day }: { line: MatchLine; day: boolean }) {
  const t = useTranslations('start');
  if (line.status === 'live') return <span className="mrow-live">{t('live')}</span>;
  if (line.time) return <><span className="mrow-time" data-done={line.status === 'done' ? '' : undefined}>{line.time}</span>{day && <span className="mrow-day">{line.date}</span>}</>;
  return <span className="mrow-day">{line.date}</span>;
}

export function MatchRow({ line, day = true }: { line: MatchLine; /** The date under the time. */ day?: boolean }) {
  const t = useTranslations('start');
  const { score, won } = line;
  const bestOf = t('bestOf', { n: line.bestOf });
  const points = (i: 0 | 1) => <span data-won={won === i ? '' : undefined}>{score?.[i]}</span>;
  return (
    <PlaceLink to={{ kind: 'match', id: line.id }} className="mrow band-door" data-status={line.status} aria-label={`${line.names[0]} ${score ? score.join(':') : '–'} ${line.names[1]}`}>
      <span className="mrow-bar" />
      <span className="mrow-when"><When line={line} day={day} /></span>
      <span className="mrow-body">
        {line.notes.length > 0 && <span className="mrow-notes">{line.notes.map((n) => <span key={n}>{n}</span>)}</span>}
        <span className="mrow-wide">
          <Side line={line} i={0} size={28} />
          <span className="mrow-score font-logik-extended-bold">{score ? <>{points(0)}<i>:</i>{points(1)}</> : <small>{bestOf}</small>}</span>
          <Side line={line} i={1} size={28} />
        </span>
        <span className="mrow-tall">
          {([0, 1] as const).map((i) => <span key={i}><Side line={line} i={i} size={22} /><span className="mrow-score font-logik-extended-bold">{score ? points(i) : i === 0 ? <small>{bestOf}</small> : null}</span></span>)}
        </span>
      </span>
    </PlaceLink>
  );
}
