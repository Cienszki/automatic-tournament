// A match in the Swiss chart and in every bracket: two teams one over the other in a box with cut
// corners (top left, bottom right), the owner's choice of 2026-12-30. The box is a link to the
// match; its measures come from the drawing around it as style variables (box.css), so the same box
// stands in a tree of 32 teams and on a phone. `data-m` and `data-team` are what the light over a
// road is lit by (Lit.tsx).

import { useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { MatchLink, TeamName } from '@/features/schedule/view';
import type { Theme } from '@/platform/db/schema/json';
import { TeamLogo } from '@/ui/TeamLogo';
import { LiveScore } from './LiveScore';
import './box.css';

export interface BoxTeam { id: string; name: string; tag: string | null; logoUrl: string | null }

export interface BoxSide {
  team: BoxTeam | null;
  won?: boolean;
  lost?: boolean;
  score?: number | null;
  /** What stands in a place without a team, and in its crest's place. */
  open?: ReactNode;
  mark?: ReactNode;
  /** Where the team's qualifier ended, after its last match. */
  end?: { text: string; lan: boolean };
}

/** How the boxes of one drawing set their names. */
export interface BoxStyle { theme: Theme; locale: string; heading: boolean }

interface Props extends BoxStyle {
  /** The match's id among the drawing's own (`data-m`). */
  id: string;
  sides: readonly BoxSide[];
  /** The match's window; null for a match nobody can open yet. */
  href: string | null;
  /** The match's address among the live ones; null while it is not played. */
  live: string | null;
  final?: boolean;
  head?: { when: string; bestOf: string };
  /** The day over the hour, where the result will stand; shown where the box has no head. */
  time?: { day: string; hour: string | null } | null;
}

function Side({ side, i, live, theme, locale, heading }: BoxStyle & { side: BoxSide; i: 0 | 1; live: string | null }) {
  const t = useTranslations('tables');
  const { team, score = null } = side;
  return (
    <span className="mb-side" data-team={team?.id} data-won={side.won ? '' : undefined} data-lost={side.lost ? '' : undefined}>
      <span className="mb-crest" data-open={team ? undefined : ''}>{team ? <TeamLogo team={team} /> : side.mark}</span>
      <span className="mb-name">{team ? <TeamName theme={theme} locale={locale} text={team.name} plain={!heading} /> : side.open ?? <span className="sr-only">{t('unknown')}</span>}</span>
      {score !== null ? <span className="mb-score font-logik-extended-bold">{live ? <LiveScore match={live} side={i} score={score} /> : score}</span> : null}
      {side.end && <span className="mb-end" data-lan={side.end.lan ? '' : undefined}>{side.end.text}</span>}
    </span>
  );
}

export function MatchBox({ id, sides, href, live, final = false, head, time, ...style }: Props) {
  const t = useTranslations('tables');
  const timed = time && !live && sides.every((s) => (s.score ?? null) === null) ? time : null;
  const inner = (
    <>
      {head && <span className="mb-head">{live ? <span className="mb-live"><span aria-hidden className="site-live-dot" />{t('live')}</span> : <span>{head.when}</span>}<span>{head.bestOf}</span></span>}
      <span className="mb-body" data-timed={timed ? '' : undefined} style={{ '--n': sides.length } as CSSProperties}>
        {sides.map((side, i) => <Side key={i} side={side} i={i as 0 | 1} live={live} {...style} />)}
        {timed && <span className="mb-time"><span>{timed.day}</span>{timed.hour && <b>{timed.hour}</b>}</span>}
        <span aria-hidden className="mb-ring" />
      </span>
    </>
  );
  return (
    <div className="mb" data-m={id} data-live={live ? '' : undefined} data-final={final ? '' : undefined} data-open={sides.every((s) => !s.team) ? '' : undefined}>
      {href ? <MatchLink href={href} className="mb-link">{inner}</MatchLink> : inner}
    </div>
  );
}
