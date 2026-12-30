// Everything in the window of one match, as the server draws it into the sheet (MatchSheet.tsx): its
// head with where the match stands and the ways to its neighbours, the fixture, then its games, or,
// before the first one is over, the line-ups and what the teams played before.

import { useTranslations } from 'next-intl';
import { hrefOf } from '@/features/site';
import type { MatchWindow } from '../../domain/match-window';
import { stepOf } from '../../domain/steps';
import { matchContext, matchTitle } from '../../domain/words';
import { CloseMatch } from './MatchSheet';
import { Fixture } from './Fixture';
import { Games, playedGames } from './Games';
import { History } from './History';
import { Lineups } from './Lineups';
import { Notices, Onward } from './Notices';
import { Scroller } from './Scroller';
import { Unknown } from './Unknown';
import { Ways } from './Ways';
import '../schedule.css';
import './match.css';

function Before({ w }: { w: MatchWindow }) {
  const { a, b } = w.m;
  return a && b ? <><Lineups w={w} a={a} b={b} /><History w={w} /></> : <Unknown w={w} />;
}

export function MatchContent({ w }: { w: MatchWindow }) {
  const t = useTranslations('schedule');
  const r = useTranslations('rounds');
  const { view, m } = w;
  const { season, steps, base } = view;
  const step = stepOf(season, steps, m);
  const games = playedGames(w);
  const title = matchTitle({ t, r }, season, m);
  return (
    <>
      <div className="msheet-head">
        <span aria-hidden className="msheet-handle" />
        <Ways w={w} way="prev" />
        <span className="msheet-where">{[matchContext({ t, r }, season, m, steps), t('bestOf', { n: m.bestOf })].filter(Boolean).join(' · ')}</span>
        <Ways w={w} way="next" />
        <CloseMatch home={hrefOf(base, { kind: 'schedule', ...(step ? { step: step.key } : {}) })} title={`${title} – ${view.name}`} />
      </div>
      {/* Its own element for every match: the next one comes out of the mist (sheet.css). */}
      <div key={m.id} className="msheet-body">
        <Scroller>
          <div className="mx-in">
            <h1 id="match-title" data-sheet-title tabIndex={-1} className="sr-only">{title}</h1>
            <Fixture w={w}><Notices w={w} /></Fixture>
            {games.length ? <Games w={w} games={games} /> : <Before w={w} />}
            {games.length === 1 && m.status !== 'live' && <History w={w} />}
            <Onward w={w} />
            <nav className="mx-foot"><Ways w={w} way="prev" foot /><Ways w={w} way="next" foot /></nav>
          </div>
        </Scroller>
      </div>
    </>
  );
}
