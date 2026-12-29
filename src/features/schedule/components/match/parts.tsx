// Small pieces the parts of the match window share. Server components.

import Link from 'next/link';
import { hrefOf, type Place } from '@/features/site';
import { TeamLogo } from '@/ui/TeamLogo';
import type { TeamRow } from '../../domain/rows';
import type { ScheduleView } from '../../domain/view';
import type { MatchWindow } from '../../domain/match-window';

/** A heading over a list: the theme's heading font over a hairline that starts in the accent colour. */
export function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="mx-label font-logik-extended-bold">{children}</h2>;
}

/** A team's logo in a box the style sheet sizes by its class. */
export function Crest({ team, className = 'mx-mini' }: { team: Pick<TeamRow, 'name' | 'logoUrl'> | null | undefined; className?: string }) {
  return <span className={`mx-logo ${className}`}><TeamLogo name={team?.name ?? '?'} src={team?.logoUrl ?? null} fallbackClassName="pl-initial" /></span>;
}

/** Around a person: a link to their page, or plain text for one without a page (a stand-in, an unknown account). */
export function ToPlace({ view, to, className, children }: { view: ScheduleView; to: Place | null; className?: string; children: React.ReactNode }) {
  return to ? <Link href={hrefOf(view.base, to)} prefetch={false} className={className}>{children}</Link> : <span className={className}>{children}</span>;
}

/** A player's panel on their team's page; null for one without a page. */
export function playerPlace(w: MatchWindow, teamId: string, slug: string | null): Place | null {
  const team = w.view.season.teams.get(teamId);
  return team && slug ? { kind: 'player', team: team.slug, id: slug } : null;
}
