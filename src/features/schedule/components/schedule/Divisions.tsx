// A league's matchday: every division side by side in the order of their tiers, each under its name
// in its own colour, its matches as two lines of type each. A division without a match that day keeps
// its place. What belongs to no division (a showmatch) stands under them.

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { hrefOf } from '@/features/site';
import { TeamLogo } from '@/ui/TeamLogo';
import { matchPlace } from '../../domain/match-place';
import { isReplayed, lost, SIDES, type SeasonMatch } from '../../domain/season';
import type { Step } from '../../domain/steps';
import type { ScheduleView } from '../../domain/view';
import { sideWords, timeWords, untilWords } from '../../domain/words';
import { Facts } from './Facts';
import { MatchLink } from './MatchLink';
import { toneOf } from './PosterLine';
import { TeamName } from './TeamName';

/** A match as two lines of type: the result (or the hour) first, then the crests and the names, and under them its facts. */
function Fixture({ view, m, stage }: { view: ScheduleView; m: SeasonMatch; stage: boolean }) {
  const t = useTranslations('schedule');
  const r = useTranslations('rounds');
  const { season, theme } = view;
  const scored = m.scoreA !== null && m.scoreB !== null;
  const sides = { a: sideWords({ t, r }, season, m, 'a'), b: sideWords({ t, r }, season, m, 'b') };
  return (
    <div className="fx" data-state={m.status} data-scored={scored ? '' : undefined} data-replayed={isReplayed(m) ? '' : undefined}>
      <MatchLink href={hrefOf(view.base, matchPlace(m))} label={`${sides.a.text} – ${sides.b.text}`} className="fx-link" />
      <div className="fx-in">
        {!scored && (
          <span className="fx-time font-logik-extended-bold">{m.at !== null ? timeWords(m.at, season) : <span className="fx-until">{untilWords(t, m, season)}</span>}</span>
        )}
        {SIDES.map((s) => (
          <span key={s} className="fx-side" data-lost={lost(m, s) ? '' : undefined} data-tone={toneOf(m, s)}>
            {scored && <span className="fx-digit font-logik-extended-bold">{s === 'a' ? m.scoreA : m.scoreB}</span>}
            <span className="fx-crest"><TeamLogo name={sides[s].team?.name ?? '?'} src={sides[s].team?.logoUrl ?? null} fallbackClassName="pl-initial" /></span>
            <TeamName theme={theme} locale={season.locale} text={sides[s].text} />
          </span>
        ))}
        <Facts view={view} m={m} day time={scored} stage={stage} />
      </div>
    </div>
  );
}

export function Divisions({ view, step }: { view: ScheduleView; step: Step }) {
  const t = useTranslations('schedule');
  const { groups } = view.season;
  const columns = groups.map((group) => ({ group, matches: step.matches.filter((m) => m.groupId === group.id) }));
  const rest = step.matches.filter((m) => !groups.some((g) => g.id === m.groupId));
  const most = Math.max(1, ...columns.map((c) => c.matches.length)) + (rest.length ? 1.3 : 0);
  return (
    <div className="poster" style={{ '--most': most } as CSSProperties}>
      <div className="poster-in">
        <div className="divs" style={{ '--columns': columns.length } as CSSProperties}>
          {columns.map(({ group, matches }) => (
            <section key={group.id} className="div-col" style={{ '--tier': group.color ?? 'var(--site-heading)' } as CSSProperties}>
              <Link href={hrefOf(view.base, { kind: 'group', id: group.slug })} prefetch={false} className="div-head">
                {/* A small mark of the organizer's own. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {group.medalUrl && <img src={group.medalUrl} alt="" width={32} height={32} loading="lazy" />}
                <h2 className="font-logik-extended-bold">{group.name}</h2>
              </Link>
              {matches.map((m) => <Fixture key={m.id} view={view} m={m} stage={false} />)}
              {!matches.length && <p className="div-none">{t('noMatches')}</p>}
            </section>
          ))}
        </div>
        {rest.length > 0 && <div className="div-rest">{rest.map((m) => <Fixture key={m.id} view={view} m={m} stage />)}</div>}
      </div>
    </div>
  );
}
