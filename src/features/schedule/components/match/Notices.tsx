// What the teams and the viewers must know about a match: that it is a replay or was played again,
// that a captain proposed a new time, a draft penalty, a game given up; and in a bracket, where its
// winner and loser play next.

import { CalendarClock, Flag, Gavel, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { hrefOf } from '@/features/site';
import { formatDate } from '@/platform/format';
import { matchPlace } from '../../domain/match-place';
import type { MatchWindow } from '../../domain/match-window';
import { DRAFT_PENALTY_SECONDS } from '../../domain/penalties';
import { isReplayed, type SeasonMatch } from '../../domain/season';
import { matchContext, momentWords } from '../../domain/words';
import { MatchLink } from '../schedule/MatchLink';

/** The other match of a replay, and the way to it. */
function Replay({ w: { view, m } }: { w: MatchWindow }) {
  const t = useTranslations('match');
  const { season } = view;
  const [first, again] = [season.byId.get(m.replaces ?? ''), season.byId.get(m.replacedBy ?? '')];
  const date = (x: SeasonMatch) => formatDate(x.at ?? x.end, 'dayNumeric', season);
  const link = (x: SeasonMatch, text: string) => <MatchLink href={hrefOf(view.base, matchPlace(x))} className="mx-door"><RotateCcw aria-hidden />{text}</MatchLink>;
  return (
    <>
      {first?.scoreA != null && link(first, t('replayOf', { date: date(first), score: `${first.scoreA}:${first.scoreB}` }))}
      {isReplayed(m) && again && link(again, again.at === null ? t('replayed') : t('replayedBy', { date: date(again) }))}
    </>
  );
}

export function Notices({ w }: { w: MatchWindow }) {
  const { view, m, detail } = w;
  const t = useTranslations('match');
  const { season } = view;
  const name = (id: string | null) => season.teams.get(id ?? '')?.name ?? '';
  const scope = (games: number[]) => (games.length ? t('games', { n: games.length, list: games.join(', ') }) : t('series'));
  // A match given up as a whole says so under its score.
  const given = m.forfeitTeamId ? [] : detail.games.filter((g) => g.forfeit);
  return (
    <div className="mx-notices">
      <Replay w={w} />
      {m.proposedAt !== null && <span className="mx-notice"><CalendarClock aria-hidden />{t('proposed', { when: momentWords(m.proposedAt, season) })}</span>}
      {detail.penalties.map((p, i) => (
        <span key={i} className="mx-notice">
          <Gavel aria-hidden />
          <span>{t('penalty', { team: name(p.teamId), n: DRAFT_PENALTY_SECONDS[p.level], scope: scope(p.games) })}{p.reason && <span className="mx-why">, {p.reason}</span>}</span>
        </span>
      ))}
      {given.map((g) => <span key={g.id} className="mx-notice"><Flag aria-hidden />{t('gaveUp', { n: g.number, team: name(g.winnerTeamId) })}</span>)}
    </div>
  );
}

/** A bracket match that is not over: where its winner and its loser play next. */
export function Onward({ w: { view, m } }: { w: MatchWindow }) {
  const t = useTranslations('match');
  const s = useTranslations('schedule');
  const r = useTranslations('rounds');
  const { season, steps } = view;
  if (m.status === 'done') return null;
  const next = [['winnerNext', m.nextWinner] as const, ['loserNext', m.nextLoser] as const].flatMap(([key, id]) => {
    const match = season.byId.get(id ?? '');
    return match ? [{ key, match }] : [];
  });
  if (!next.length) return null;
  return (
    <p className="mx-onward">
      {next.map(({ key, match }) => (
        <MatchLink key={key} href={hrefOf(view.base, matchPlace(match))}>
          {t(key, { round: [matchContext({ t: s, r }, season, match, steps), match.at === null ? null : momentWords(match.at, season)].filter(Boolean).join(', ') })}
        </MatchLink>
      ))}
    </p>
  );
}
