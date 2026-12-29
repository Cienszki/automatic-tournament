// One match of a bracket in its box: its teams, or the crests of those who can still come, its
// result, its time or the day by which it must be played; and a free pass as an empty slot.

import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import { comesDownFrom, isClosedSlot, lanSeed, type Qualifier } from '@/features/formats';
import { matchPlace, momentWords, untilWords, type ScheduleView, type SeasonMatch } from '@/features/schedule';
import { hrefOf } from '@/features/site';
import { formatDate, formatDay } from '@/platform/format';
import { TeamLogo } from '@/ui/TeamLogo';
import { openSlot } from '../domain/bracket';
import { MatchBox, type BoxSide, type BoxStyle } from './MatchBox';

export interface BracketContext {
  view: ScheduleView;
  byId: ReadonlyMap<string, SeasonMatch>;
  /** The qualifier whose places fill the LAN's semifinals. */
  qualifier?: Qualifier | null;
  box: BoxStyle;
}

const Down = () => (
  <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} className="mb-down"><path d="M8 2v11M3.5 8.5 8 13l4.5-4.5" /></svg>
);

/** What a place without a team says; nothing when the tree's own line already shows where the team comes from. */
function useOpen({ view, byId, qualifier }: BracketContext, m: SeasonMatch, side: 'a' | 'b'): Pick<BoxSide, 'open' | 'mark'> {
  const t = useTranslations('tables');
  const r = useTranslations('rounds');
  const slot = openSlot(byId, m, side);
  // Nobody comes down from a free pass.
  if (isClosedSlot(byId, m, side)) return { open: <span className="mb-from">{t('bye')}</span> };
  if (!slot) {
    // The LAN's semifinals wait for places of the qualifier, not for a match of the bracket.
    if (qualifier === undefined || m.feeders[side] || !m.nextWinner) return {};
    const { place } = lanSeed(m.position, side, qualifier);
    return { open: <span className="mb-from">{t(place <= 2 ? 'lan.fromSeeded' : 'lan.fromFinal', { n: place <= 2 ? place : place - 2 })}</span> };
  }
  const mark = slot.down ? <Down /> : undefined;
  const teams = slot.teams.flatMap((id) => view.season.teams.get(id) ?? []);
  if (teams.length) {
    return {
      mark,
      open: (
        <span className="mb-cands">
          {teams.map((team, i) => (
            <Fragment key={team.id}>
              {i > 0 && <span aria-hidden className="mb-slash">/</span>}
              {/* A button, so that a finger and the keyboard can ask for the name too: it stands over the row then (box.css). */}
              <button type="button" className="mb-cand" title={team.name} aria-label={team.name} data-name={team.name}><TeamLogo team={team} /></button>
            </Fragment>
          ))}
        </span>
      ),
    };
  }
  const from = byId.get(slot.from)?.bracket;
  return slot.down && from ? { mark, open: <span className="mb-from">{comesDownFrom(r, from)}</span> } : {};
}

function useSide(context: BracketContext, m: SeasonMatch, side: 'a' | 'b'): BoxSide {
  // A team certain of its place on the LAN stands in its slot before the bracket is drawn up.
  const certain = context.qualifier !== undefined && !m[side] && !m.feeders[side] && m.nextWinner ? lanSeed(m.position, side, context.qualifier).teamId : null;
  const team = context.view.season.teams.get(m[side] ?? certain ?? '') ?? null;
  const open = useOpen(context, m, side);
  const won = !!team && m.winnerId === team.id;
  return { team, won, lost: m.status === 'done' && m.winnerId !== null && !won, score: side === 'a' ? m.scoreA : m.scoreB, ...(team ? {} : open) };
}

/** A free pass: an empty slot in the tree, where its team already stands one column on; in the list with the team's name. */
function Bye({ context, m }: { context: BracketContext; m: SeasonMatch }) {
  const t = useTranslations('tables');
  const team = context.view.season.teams.get(m.a ?? m.b ?? '');
  return (
    <span className="bk-bye">
      {team && <span className="bk-bye-team"><span className="bk-bye-crest"><TeamLogo team={team} /></span>{team.name}</span>}
      {t('bye')}
    </span>
  );
}

export function BracketMatch({ m, final, ...context }: BracketContext & { m: SeasonMatch; final: boolean }) {
  const s = useTranslations('schedule');
  const { season, base } = context.view;
  const [a, b] = [useSide(context, m, 'a'), useSide(context, m, 'b')];
  if (m.status === 'bye') return <Bye context={context} m={m} />;
  const until = m.at === null && m.deadline ? untilWords(s, m, season) : '';
  // Without a head the date stands at the end of the first row and the hour at the end of the second.
  const sides = [{ ...a, when: m.at === null ? until || undefined : formatDay(m.at, 'short', season) }, { ...b, when: m.at === null ? undefined : formatDate(m.at, 'time', season) }];
  return (
    <MatchBox {...context.box} id={m.id} sides={sides} final={final} live={m.status === 'live' ? m.slug : null} href={m.a && m.b ? hrefOf(base, matchPlace(m)) : null}
      head={{ when: m.at === null ? until : momentWords(m.at, season, 'named'), bestOf: s('bestOf', { n: m.bestOf }) }} />
  );
}
