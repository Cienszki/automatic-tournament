// What was played before a match: each team's last results, and between them the matches they played
// against each other. Each line leads to that match.

import { useTranslations } from 'next-intl';
import { hrefOf } from '@/features/site';
import { formatDate } from '@/platform/format';
import { matchPlace } from '../../domain/match-place';
import type { MatchWindow } from '../../domain/match-window';
import { meetingsOf, recentOf, resultFor } from '../../domain/past';
import { isWalkover, type SeasonMatch } from '../../domain/season';
import { matchContext } from '../../domain/words';
import { MatchLink } from '../schedule/MatchLink';
import { Crest, Heading } from './parts';

const TONES = { W: ['won', 'lost'], L: ['lost', 'won'], D: [undefined, undefined] } as const;

/** One result, the score from one team's side; a meeting of the two shows both crests. */
function ResultLine({ w: { view }, x, us, meeting }: { w: MatchWindow; x: SeasonMatch; us: string; meeting?: boolean }) {
  const t = useTranslations('schedule');
  const r = useTranslations('rounds');
  const { season, steps } = view;
  const home = x.a === us;
  const [mine, theirs] = home ? [x.scoreA, x.scoreB] : [x.scoreB, x.scoreA];
  const other = season.teams.get((home ? x.b : x.a) ?? '');
  const [ours, their] = TONES[resultFor(x, us)];
  const where = [x.at === null ? null : formatDate(x.at, 'dayNumeric', season), matchContext({ t, r }, season, x, steps), isWalkover(x) ? t('walkover') : null].filter(Boolean).join(' · ');
  return (
    <li>
      <MatchLink href={hrefOf(view.base, matchPlace(x))} className={meeting ? 'mx-res mx-res-met' : 'mx-res'}>
        {meeting ? (
          <><Crest team={season.teams.get(us)} /><span className="mx-res-score"><span data-tone={ours}>{mine}</span><span className="mx-colon">:</span><span data-tone={their}>{theirs}</span></span><Crest team={other} /></>
        ) : (
          <><span className="mx-res-score" data-tone={ours}>{mine}:{theirs}</span><Crest team={other} /><span className="mx-res-name">{other?.name}</span></>
        )}
        <span className="mx-res-when">{where}</span>
      </MatchLink>
    </li>
  );
}

/** A team's last results before this match; the team is named where the two lists stand one under the other. */
export function Recent({ w, team, most }: { w: MatchWindow; team: string; most?: number }) {
  const t = useTranslations('match');
  const list = recentOf(w.view.season, w.m, team, most);
  return (
    <div className="mx-past-col">
      <Heading>{t('recent')}<span className="mx-label-team">{w.view.season.teams.get(team)?.name}</span></Heading>
      {list.length ? <ul>{list.map((x) => <ResultLine key={x.id} w={w} x={x} us={team} />)}</ul> : <p className="mx-none">–</p>}
    </div>
  );
}

export function History({ w }: { w: MatchWindow }) {
  const t = useTranslations('match');
  const { view: { season }, m } = w;
  if (!m.a || !m.b || ![m.a, m.b].some((id) => recentOf(season, m, id, 1).length)) return null;
  const met = meetingsOf(season, m);
  return (
    <div className="mx-past" data-met={met.length ? '' : undefined}>
      <Recent w={w} team={m.a} />
      {met.length > 0 && <div className="mx-past-col mx-past-met"><Heading>{t('met')}</Heading><ul>{met.map((x) => <ResultLine key={x.id} w={w} x={x} us={m.a!} meeting />)}</ul></div>}
      <Recent w={w} team={m.b} />
    </div>
  );
}
