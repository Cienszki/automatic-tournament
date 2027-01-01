'use client';

// Start's moment, "Typografia": no card. What matters now is set as type beside the tournament's words: a
// small heading, the two teams with the hour or the score between them, a sentence, and the links. The
// server draws what the data alone says; the hour adds how far it is (domain/moment.ts).

import { Tv } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, type ReactNode } from 'react';
import { CHAMFER_CLIP } from '@/components/ui/chamfer';
import { useFrame } from '@/features/site/frame';
import type { MomentLine } from '../domain/lines';
import { momentNow, NOBODY, timeLeftNow, untilNow, type LiveNow, type Moment as MomentState } from '../domain/moment';
import { Crest, PlaceLink, vars } from './parts';
import { useNow, useStart } from './start-context';
import './moment.css';

type Shown = Exclude<MomentState, { kind: 'champion' }>;
type Of<K extends MomentState['kind']> = Extract<MomentState, { kind: K }>;

function Kicker({ children, live }: { children: ReactNode; live?: boolean }) {
  return <div className="moment-kicker">{live && <span className="moment-dot site-live-dot" aria-hidden />}{children}</div>;
}

const Main = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target={href.startsWith('/') ? undefined : '_blank'} rel={href.startsWith('/') ? undefined : 'noopener noreferrer'} className="moment-main font-logik-extended-bold" style={{ clipPath: CHAMFER_CLIP }}>{children}</a>
);

/** Two crests facing each other with the score or the time between them, and the two names under them at one size that fits both. */
function Pair({ line, middle, label }: { line: MomentLine; middle: ReactNode; label: string }) {
  const { teamOf } = useStart();
  const teams = line.teams.map(teamOf);
  const em = Math.max(...teams.map((team, i) => team?.fit.title ?? line.fits[i]));
  return (
    <div className="moment-pair" role="group" aria-label={label}>
      <div className="moment-faces" aria-hidden>
        <Crest team={teams[0]} size={52} /><span className="moment-mid">{middle}</span><Crest team={teams[1]} size={52} className="justify-self-end" />
      </div>
      <div className="moment-names" aria-hidden style={vars({ '--em': em })}>
        {teams.map((team, i) => {
          const name = <span className="moment-name-in font-logik-extended-bold" data-open={team ? undefined : ''}>{line.names[i]}</span>;
          return <span key={i} className={i ? 'moment-name moment-name-b' : 'moment-name'}>{team ? <PlaceLink to={{ kind: 'team', id: team.slug }} tabIndex={-1}>{name}</PlaceLink> : name}</span>;
        })}
      </div>
    </div>
  );
}

/** The other matches on at the same time, always one line: crests and the score, and how many more there are. */
function AlsoLive({ list }: { list: readonly LiveNow[] }) {
  const t = useTranslations('start');
  const { teamOf } = useStart();
  if (!list.length) return null;
  const shown = list.slice(0, list.length > 3 ? 2 : 3);
  return (
    <div className="moment-also" aria-label={t('alsoLive')} role="group">
      {shown.map(({ line, score }) => (
        <PlaceLink key={line.id} to={{ kind: 'match', id: line.id }} className="moment-also-row" aria-label={`${line.names[0]} ${score.join(':')} ${line.names[1]}`} data-tip={line.names.join(' – ')}>
          <Crest team={teamOf(line.teams[0])} size={26} /><span className="font-logik-extended-bold">{score.join(':')}</span><Crest team={teamOf(line.teams[1])} size={26} />
        </PlaceLink>
      ))}
      {list.length > shown.length && <PlaceLink to={{ kind: 'schedule' }} className="start-link">{t('moreLive', { n: list.length - shown.length })}</PlaceLink>}
    </div>
  );
}

function LiveSaid({ m: { line, score, game } }: { m: Of<'live'> }) {
  const t = useTranslations('start');
  return (
    <>
      <Kicker live>{t('live')}<span className="moment-quiet">{line.context}</span></Kicker>
      <Pair line={line} label={`${line.names[0]} ${score.join(':')} ${line.names[1]}`} middle={<span className="moment-big">{score[0]}<span className="moment-colon">:</span>{score[1]}</span>} />
      <p className="moment-line">{t('game', { n: game })}</p>
    </>
  );
}

function LiveRest({ m: { line, others } }: { m: Of<'live'> }) {
  const t = useTranslations('start');
  return (
    <>
      <div className="moment-links">
        {line.stream && <Main href={line.stream}><Tv className="h-4 w-4" aria-hidden />{t('watch')}</Main>}
        <PlaceLink to={{ kind: 'match', id: line.id }} className="start-link">{t('details')}</PlaceLink>
      </div>
      <AlsoLive list={others} />
    </>
  );
}

function NextSaid({ m: { line } }: { m: Of<'next'> }) {
  const t = useTranslations('start');
  return (
    <>
      <Kicker>{t('next')}{line.at !== null && <span className="moment-quiet">{line.context}</span>}</Kicker>
      <Pair line={line} label={[line.names.join(' – '), line.time].filter(Boolean).join(', ')} middle={<span className={line.at === null ? 'moment-big moment-round' : 'moment-big'}>{line.at === null ? line.context : line.time}</span>} />
    </>
  );
}

function NextRest({ m: { line, ours } }: { m: Of<'next'> }) {
  const t = useTranslations('start');
  const { now, mine, teamOf } = useStart();
  const until = line.at !== null && now !== null ? untilNow(line.at, now) : null;
  const rival = ours && mine ? teamOf(line.teams.find((id) => id !== mine.id)) : null;
  return (
    <>
      <p className="moment-line">{line.at === null ? t('noTime') : <><span className="first-letter">{line.longDate}</span>{until && ` · ${t(`until.${until.unit}`, { n: until.n })}`}{now !== null && !until && ` · ${t('now')}`}</>}</p>
      <div className="moment-links">
        {rival && mine && <PlaceLink to={{ kind: 'prep', pair: [mine.slug, rival.slug] }} className="start-link">{t('prep')}</PlaceLink>}
        <PlaceLink to={{ kind: 'match', id: line.id }} className="start-link">{t('details')}</PlaceLink>
      </div>
    </>
  );
}

/** The time left, second by second; an empty line of the same height until the clock is known. */
function Countdown({ to }: { to: number }) {
  const t = useTranslations('start');
  const now = useNow(1000);
  const left = now === null ? null : timeLeftNow(to, now);
  return <span className="moment-big moment-clock" role="timer">{now === null ? '\u00a0' : left === null ? t('now') : 'days' in left ? t('days', { n: left.days }) : left.clock}</span>;
}

/** Sign-ups, and the wait for the draw after them: nobody enters the draw's date, so only the teams are said. */
function SigningUpRest({ m }: { m: Of<'registration'> | Of<'draw'> }) {
  const t = useTranslations('start');
  const { mine, teamOf } = useStart();
  const { data } = useFrame();
  const reg = m.kind === 'registration' ? m : null;
  const inside = m.places ? t('places', { n: m.count, all: m.places }) : t('teamsIn', { n: m.count });
  return (
    <>
      {reg?.closes ? <Countdown to={reg.closes} /> : <span className="moment-big moment-clock">{t('teams', { n: m.count })}</span>}
      {reg && <p className="moment-line">{[reg.closesWords && t('closes', { when: reg.closesWords }), (reg.closes || m.places) && inside].filter(Boolean).join(' · ')}</p>}
      <div className="moment-links">
        {!reg ? <PlaceLink to={{ kind: 'teams' }} className="start-link">{t('signedUp')}</PlaceLink>
          : mine ? <PlaceLink to={{ kind: 'team', id: mine.slug }} className="start-link">{t('yourTeamIn')}</PlaceLink> : <Main href={`${data.base}/register`}>{t('register')}</Main>}
        {m.latest.length > 0 && <PlaceLink to={{ kind: 'teams' }} className="moment-teams" aria-label={t('signedUp')}>{m.latest.map((id) => <Crest key={id} team={teamOf(id)} size={22} />)}</PlaceLink>}
      </div>
    </>
  );
}

/** What a screen reader is told when it changes: what is on, who plays and the score. Nothing the clock changes by itself. */
function Said({ m }: { m: Shown }) {
  const t = useTranslations('start');
  return m.kind === 'live' ? <LiveSaid m={m} /> : m.kind === 'next' ? <NextSaid m={m} /> : <Kicker>{t(m.kind)}</Kicker>;
}

/**
 * The moment as type, the second column of Start's first screen. The champion has the first screen itself (Hero.tsx).
 * One that the server drew and the clock took away (a match nobody started, long after its time) leaves its room empty: on
 * a phone it stands over the words, which would jump up under the visitor's finger.
 */
export function Moment() {
  const { moment, page } = useStart();
  const drawn = useMemo(() => momentNow(page.moments, NOBODY), [page.moments]);
  const m = moment ?? drawn;
  if (!m || m.kind === 'champion') return null;
  return (
    <section className="moment" data-gone={moment ? undefined : ''}>
      <div aria-live="polite"><Said m={m} /></div>
      {m.kind === 'live' ? <LiveRest m={m} /> : m.kind === 'next' ? <NextRest m={m} /> : <SigningUpRest m={m} />}
    </section>
  );
}
