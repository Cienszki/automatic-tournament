// The live state of a tournament (`LiveState`, ADR-16) from its matches. Pure.

import type { LiveMatch, LiveState } from '@/features/site';
import type { SeasonMatch, Side } from './season';
import { nextMatches } from './steps';
import type { ScheduleView } from './view';

/** The game being played: the one after the finished ones. */
export const liveGame = (m: SeasonMatch): number => Math.min(m.bestOf, (m.scoreA ?? 0) + (m.scoreB ?? 0) + 1);

function liveMatch({ season, streamUrl }: ScheduleView, m: SeasonMatch): LiveMatch {
  const team = (side: Side) => {
    const row = season.teams.get(m[side] ?? '');
    return { name: row?.name ?? '', logoUrl: row?.logoUrl ?? null, score: (side === 'a' ? m.scoreA : m.scoreB) ?? 0 };
  };
  return { id: m.slug, teams: [team('a'), team('b')], game: liveGame(m), bestOf: m.bestOf, stream: m.casters.find((c) => c.isMain)?.streamUrl ?? streamUrl };
}

export function liveOf(view: ScheduleView): LiveState {
  const live = view.season.matches.filter((m) => m.status === 'live').sort((a, b) => (a.at ?? 0) - (b.at ?? 0) || (a.id < b.id ? -1 : 1));
  return { matches: live.map((m) => liveMatch(view, m)), next: nextMatches(view.season)[0]?.at ?? null };
}
