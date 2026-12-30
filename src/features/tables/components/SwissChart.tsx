// The Swiss part of the season as one chart (`drabinka-swiss`): a column per round, the seeded four
// and their final above, the Swiss field and its matches for places below, the matches of a round
// grouped by the record their teams came with. It fits the page: the rows are as tall as the window
// allows, worked out by the style sheet from the chart's own limits (domain/chart.ts). A match under
// the pointer draws the roads of its two teams (Roads.tsx). A chart too wide for its window scrolls
// sideways; on a phone the rounds stand one at a time (Rounds.tsx).

import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { swissOver, type QualifierMatch } from '@/features/formats';
import { matchPlace, type ScheduleView } from '@/features/schedule';
import { hrefOf } from '@/features/site';
import { formatDate, formatDay } from '@/platform/format';
import { ScrollEdges } from '@/ui/scroll-edges';
import { TeamLogo } from '@/ui/TeamLogo';
import { CHART, chartOf, comingOf, labelRoom, movesOf, openRound, rowLimits, showsTeam, spread, type Bucket, type Chart, type ChartInput } from '../domain/chart';
import { TIE } from '../domain/chart-ids';
import { MatchBox, type BoxSide, type BoxStyle } from './MatchBox';
import { Roads } from './Roads';
import { Rounds, RoundsStart } from './Rounds';
import './chart.css';

/** `reached`: the Swiss part is over, so the teams at its cut are the real ones. */
interface Context { view: ScheduleView; chart: Chart; reached: boolean; box: BoxStyle }

function ChartMatch({ view, chart, box, m }: Context & { m: QualifierMatch }) {
  const t = useTranslations('tables');
  const real = view.season.byId.get(m.id);
  const played = m.state === 'played';
  const live = real?.status === 'live' ? real.slug : null;
  const side = (k: 0 | 1): BoxSide => {
    const id = k ? m.b : m.a;
    if (!id) return m.state === 'future' ? { team: null } : { team: null, open: <span className="mb-from">{t('bye')}</span> };
    const won = played && (!m.b || (k ? m.sb > m.sa : m.sa > m.sb));
    const end = played ? chart.ends.get(`${m.id}:${id}`) : undefined;
    return {
      team: showsTeam(m, k) ? view.season.teams.get(id) ?? null : null, won, lost: played && !!m.b && m.sa !== m.sb && !won,
      score: played && m.b ? (k ? m.sb : m.sa) : live ? (real!.a === id ? real!.scoreA : real!.scoreB) : null,
      ...(end ? { end: { lan: end.lan, text: end.lan ? t('lines.lan') : `${end.place}.` } } : {}),
    };
  };
  const at = real?.at ?? null;
  const time = at === null ? null : { day: formatDay(at, 'short', view.season), hour: formatDate(at, 'time', view.season) };
  return <MatchBox {...box} id={m.id} sides={[side(0), side(1)]} time={time} live={live} href={real && real.status !== 'bye' && m.state !== 'future' ? hrefOf(view.base, matchPlace(real)) : null} />;
}

/** The teams level on record for the last places that go on; the organizer decided who went. */
function TieBox({ view, reached, box, bucket }: Context & { bucket: Bucket }) {
  const tie = bucket.tie!;
  const sides = tie.teams.map((id): BoxSide => {
    const on = reached && tie.decided && tie.advanced.includes(id);
    return { team: reached ? view.season.teams.get(id) ?? null : null, won: on, lost: reached && tie.decided && !on };
  });
  return <div className="sw-tie"><MatchBox {...box} id={TIE} sides={sides} live={null} href={null} /></div>;
}

/** The crests of those who can still come to a group nobody has paired yet, beside its record. */
function Coming({ view, teams }: { view: ScheduleView; teams: readonly string[] }) {
  const t = useTranslations('tables');
  return (
    <span className="sw-coming" role="group" aria-label={t('coming')}>
      {teams.map((id) => view.season.teams.get(id)).map((team) => team && <span key={team.id} role="img" aria-label={team.name} data-tip={team.name}><TeamLogo team={team} /></span>)}
    </span>
  );
}

export function SwissChart({ view, input }: { view: ScheduleView; input: ChartInput }) {
  const t = useTranslations('tables');
  const chart = chartOf(input);
  const context: Context = { view, chart, reached: swissOver(input.matches), box: { theme: view.theme, locale: view.season.locale, heading: false } };
  const coming = comingOf(input, chart);
  const start = openRound(input) - 1;
  const rounds = Array.from({ length: chart.cols }, (_, i) => i + 1);
  // A round nobody of which is known yet: on a phone one line says when it will be.
  const later = (col: number) => col > chart.after && !input.matches.some((m) => m.round === col && (showsTeam(m, 0) || showsTeam(m, 1)));
  // Ten pixels stay free for the bar of a chart that scrolls sideways.
  const limits = rowLimits(chart).map((h) => `(100cqh - 10px - ${h.fixed} * var(--u)) / ${h.rows}`);
  const style = { '--cols': chart.cols, '--label': labelRoom(chart), '--limit': limits.length ? `min(${limits.join(', ')})` : '100cqh', '--row-min': CHART.minRow, '--row-max': CHART.maxRow } as CSSProperties;
  return (
    <ScrollEdges className="sw-pane">
      <Rounds pages={rounds.map((n) => ({ name: t('round', { n }) }))} start={start} label={t('rounds')} />
      <Roads style={style} moves={spread(chart, movesOf(input))}>
        {rounds.map((col) => (
          <section key={col} className="sw-round pg-page" data-later={later(col) ? '' : undefined} style={{ '--col': col } as CSSProperties}>
            <h2 className="sw-name" data-now={col === chart.after + 1 ? '' : undefined}>{t('round', { n: col })}</h2>
            {later(col) && <p className="sw-later">{t('later', { n: col - 1 })}</p>}
            {chart.cells.filter((c) => c.col === col).map((cell) => (
              <div key={cell.band} className="sw-cell" data-band={cell.band} data-empty={cell.buckets.length ? undefined : ''}>
                {cell.part && <div className="sw-label font-logik-extended-bold" data-again={cell.label ? undefined : ''}>{t(`sections.${cell.part}`)}</div>}
                <div className="sw-stack">
                  {cell.buckets.map((b) => (
                    <div key={b.id} className="sw-bucket">
                      <h3 className="sw-record font-logik-extended-bold">{col === 1 ? t('recordOf', { record: b.record }) : b.record}{b.tie && <span className="sw-tie-name">{t('tiebreak')}</span>}{coming.has(b.id) && <Coming view={view} teams={coming.get(b.id)!} />}</h3>
                      {b.tie ? <TieBox {...context} bucket={b} /> : <div className="sw-matches">{b.matches.map((m) => <ChartMatch key={m.id} {...context} m={m} />)}</div>}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}
      </Roads>
      <RoundsStart start={start} />
    </ScrollEdges>
  );
}
