// The head of a match's window: both teams with their records, and between them the score, the hour,
// or the day by which it must be played; under them who casts it and what a visitor can do now.

import { CalendarPlus, ClipboardList, Mic } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatDay } from '@/platform/format';
import { googleCalendarUrl } from '../../domain/calendar-link';
import type { MatchWindow } from '../../domain/match-window';
import { recordOf } from '../../domain/past';
import type { Side } from '../../domain/season';
import { kindWords, momentWords, sideWords, timeWords, untilWords, weekday } from '../../domain/words';
import { isTwitch } from '../../domain/web-address';
import { StreamIcon } from '../icons';
import { LiveLabel } from '../schedule/Facts';
import { toneOf } from '../schedule/PosterLine';
import { TeamName } from '../schedule/TeamName';
import { CastLink } from '../schedule/visitor';
import { Countdown } from './Countdown';
import { Crest, ToPlace } from './parts';
import { Face } from './pictures';

function TeamSide({ w: { view, m }, side }: { w: MatchWindow; side: Side }) {
  const t = useTranslations('schedule');
  const r = useTranslations('rounds');
  const { season } = view;
  const { team, text } = sideWords({ t, r }, season, m, side);
  const record = team && recordOf(season, team.id);
  const played = record && record.won + record.drawn + record.lost > 0;
  return (
    <ToPlace view={view} to={team && { kind: 'team', id: team.slug }} className={side === 'a' ? 'mx-side' : 'mx-side mx-side-b'}>
      <span className="mx-side-text" data-side={side} data-tone={team ? toneOf(m, side) : undefined} data-open={team ? undefined : ''}>
        <TeamName theme={view.theme} locale={season.locale} text={text} />
        {played && <span className="mx-side-record">{[record.won, ...(record.drawn ? [record.drawn] : []), record.lost].join('–')}</span>}
      </span>
      <span className="contents" data-lost={toneOf(m, side) === 'lost' ? '' : undefined}><Crest team={team} className="mx-crest" /></span>
    </ToPlace>
  );
}

function Middle({ w: { view, m } }: { w: MatchWindow }) {
  const t = useTranslations('schedule');
  const { season } = view;
  const scored = m.scoreA !== null && m.scoreB !== null;
  const kind = m.kind === 'tiebreak' || m.kind === 'showmatch' ? kindWords(t, m) : null;
  return (
    <div className="mx-middle">
      {scored ? (
        <div className="mx-score font-logik-extended-bold"><span data-tone={toneOf(m, 'a')}>{m.scoreA}</span><span className="mx-colon">:</span><span data-tone={toneOf(m, 'b')}>{m.scoreB}</span></div>
      ) : (
        <div className={`mx-score font-logik-extended-bold ${m.at === null ? 'mx-score-tbd' : 'mx-score-time'}`}>{m.at === null ? untilWords(t, m, season) : timeWords(m.at, season)}</div>
      )}
      <div className="mx-when">
        {m.status === 'live' ? <LiveLabel m={m} />
          : m.at !== null && <span>{scored ? momentWords(m.at, season) : `${weekday(m.at, season, 'long')}, ${formatDay(m.at, 'long', season)}`}</span>}
        {m.status === 'upcoming' && m.at !== null && <Countdown at={m.at} locale={season.locale} />}
        {m.forfeitTeamId && <span className="mx-odd">{t('walkover')}</span>}
        {kind && <span className="mx-odd">{kind}</span>}
      </div>
    </div>
  );
}

/** Who casts it, each a link to their stream; the one whose stream it is stands first. */
function Casters({ w: { detail } }: { w: MatchWindow }) {
  const t = useTranslations('match');
  const s = useTranslations('schedule');
  if (!detail.casters.length) return null;
  return (
    <ul className="mx-casters" aria-label={t('castedBy')}>
      <li aria-hidden className="mx-mic"><Mic /></li>
      {detail.casters.map((c, i) => {
        const name = c.name ?? s('caster');
        const who = <><Face name={name} src={c.name && c.avatarUrl} className="mx-face-s" /><span className={c.main ? 'font-bold' : undefined}>{name}</span>{c.main && c.streamUrl && <StreamIcon href={c.streamUrl} />}</>;
        return <li key={i}>{c.streamUrl ? <a href={c.streamUrl} target="_blank" rel="noopener noreferrer" title={c.main ? t('leads') : undefined}>{who}</a> : <span>{who}</span>}</li>;
      })}
    </ul>
  );
}

/** One line: the casters, and what a visitor can do now: watch, put it in a calendar, prepare the draft, cast. */
function Doors({ w }: { w: MatchWindow }) {
  const { view, m, detail } = w;
  const t = useTranslations('match');
  const s = useTranslations('schedule');
  const { teams } = view.season;
  const [a, b] = [teams.get(m.a ?? ''), teams.get(m.b ?? '')];
  const stream = detail.casters.find((c) => c.main)?.streamUrl ?? view.streamUrl;
  const title = t('calendarTitle', { tournament: view.name, a: a?.name ?? s('toBeDecided'), b: b?.name ?? s('toBeDecided') });
  return (
    <div className="mx-doors">
      <Casters w={w} />
      {m.status === 'live' && stream && <a href={stream} target="_blank" rel="noopener noreferrer" className="mx-door"><StreamIcon href={stream} size={16} />{t(isTwitch(stream) ? 'watch' : 'watchStream')}</a>}
      {m.status === 'upcoming' && m.at !== null && <a href={googleCalendarUrl(title, m.at, stream)} target="_blank" rel="noopener noreferrer" className="mx-door"><CalendarPlus aria-hidden />{t('calendar')}</a>}
      {a && b && m.status !== 'done' && <ToPlace view={view} to={{ kind: 'prep', pair: [a.id, b.id] }} className="mx-door"><ClipboardList aria-hidden />{t('prep')}</ToPlace>}
      {a && b && m.status === 'upcoming' && !detail.casters.length && <CastLink matchId={m.id} className="mx-door" />}
    </div>
  );
}

export function Fixture({ w, children }: { w: MatchWindow; children?: React.ReactNode }) {
  return (
    <header className="mx-poster">
      <div className="mx-pair"><TeamSide w={w} side="a" /><Middle w={w} /><TeamSide w={w} side="b" /></div>
      <Doors w={w} />
      {children}
    </header>
  );
}
