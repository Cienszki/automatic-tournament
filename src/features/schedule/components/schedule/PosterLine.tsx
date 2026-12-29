// One match across the poster: names, crests, the score or the time between them, and under it one
// line of facts. The whole row is one link to the match; "Oglądaj" and "Castuj" stand on it. On a
// phone (a container query, so the first paint is right) the facts stand above the pair and each
// crest above its name.

import { useTranslations } from 'next-intl';
import { TeamLogo } from '@/ui/TeamLogo';
import { hrefOf } from '@/features/site';
import { matchPlace } from '../../domain/match-place';
import { isReplayed, lost, recordBefore, SIDES, won, type SeasonMatch, type Side } from '../../domain/season';
import type { ScheduleView } from '../../domain/view';
import { sideWords, timeWords, untilWords } from '../../domain/words';
import { Facts } from './Facts';
import { MatchLink } from './MatchLink';
import { TeamName } from './TeamName';

/** How a side's name and score are inked: a winner's, a loser's, a live match's, or plain. */
export const toneOf = (m: SeasonMatch, side: Side): 'won' | 'lost' | 'live' | undefined =>
  (won(m, side) ? 'won' : lost(m, side) ? 'lost' : m.status === 'live' ? 'live' : undefined);

/** The score, or the time, or the day by which it must be played. */
export function Middle({ view, m }: { view: ScheduleView; m: SeasonMatch }) {
  const t = useTranslations('schedule');
  if (m.scoreA !== null && m.scoreB !== null) {
    return (
      <span className="pl-score font-logik-extended-bold">
        <span data-tone={toneOf(m, 'a')}>{m.scoreA}</span><span className="pl-colon">:</span><span data-tone={toneOf(m, 'b')}>{m.scoreB}</span>
      </span>
    );
  }
  if (m.at === null) return <span className="pl-score pl-until font-logik-extended-bold">{untilWords(t, m, view.season)}</span>;
  return <span className="pl-score pl-time font-logik-extended-bold">{timeWords(m.at, view.season)}</span>;
}

interface PosterLineProps {
  view: ScheduleView;
  m: SeasonMatch;
  day?: boolean;
  time?: boolean;
  /** The next match, on a band of the theme's colour. */
  lit?: boolean;
}

export function PosterLine({ view, m, day, time, lit }: PosterLineProps) {
  const t = useTranslations('schedule');
  const r = useTranslations('rounds');
  const { season, theme } = view;
  const sides = { a: sideWords({ t, r }, season, m, 'a'), b: sideWords({ t, r }, season, m, 'b') };
  return (
    <div className="pl" data-state={m.status === 'live' ? 'live' : lit ? 'next' : undefined} data-replayed={isReplayed(m) ? '' : undefined}>
      <MatchLink href={hrefOf(view.base, matchPlace(m))} label={`${sides.a.text} – ${sides.b.text}`} className="pl-link" />
      <div className="pl-in">
        {SIDES.map((s) => {
          const { team, text } = sides[s];
          const record = recordBefore(season, m, s);
          return (
            <span key={s} className="contents">
              <span className="pl-name" data-side={s} data-tone={toneOf(m, s)}>
                <TeamName theme={theme} locale={season.locale} text={text} />
                {record && <span className="pl-record">{`${record.won}–${record.lost}`}</span>}
              </span>
              <span className="pl-crest" data-side={s} data-tone={toneOf(m, s)}><TeamLogo name={team?.name ?? '?'} src={team?.logoUrl ?? null} fallbackClassName="pl-initial" /></span>
            </span>
          );
        })}
        <span className="pl-middle"><Middle view={view} m={m} /></span>
        <Facts view={view} m={m} day={day} time={time} className="pl-facts" />
      </div>
    </div>
  );
}
