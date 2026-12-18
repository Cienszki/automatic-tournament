'use client';

// What Start's moment card says, as data, so each redesign (WP-77, `&moment=N`) draws the same
// information in its own form. The order of the states is the card's: sign-ups, the draw, a live
// match, the champion, then the visitor's own next match or the season's.

import { useTournament } from '@/context/TournamentContext';
import { useNow, usePersona, useSeason } from '../../../_shared/context';
import { untilText, useLiveGame } from '../../../_shared/pieces/matches';
import type { Place } from '../../../_shared/places';
import { roundName } from '../../../_shared/screens/BracketScreens';
import { matchContext } from '../../../_shared/screens/MatchScreen';
import type { LiveGame } from '../../../_shared/fixtures/live';
import type { Season, SeasonMatch } from '../../../_shared/season/season';
import { words, type Words } from '../../../_shared/season/time';
import type { Team } from '../../../_shared/season/world';
import { t as shared } from '../../../_shared/text';

/** Where a match stands, in plain words: its round of the playoffs, else its group and round. */
export const contextOf = (season: Season, m: SeasonMatch) => (m.stageKind === 'bracket' ? roundName(m, season) : matchContext(season, m));

export interface Side { team: Team | null; name: string }

export type Moment =
  | { kind: 'registration'; closes: number; closesAt: Words; teams: readonly Team[]; mine: Team | null }
  | { kind: 'draw'; at: number; drawAt: Words; teams: readonly Team[] }
  | { kind: 'live'; match: SeasonMatch; a: Side; b: Side; scoreA: number; scoreB: number; game: LiveGame | null; context: string; watch: string | null; others: SeasonMatch[] }
  | { kind: 'next'; match: SeasonMatch; a: Side; b: Side; at: Words | null; until: string | null; context: string; ours: boolean; prep: Place | null }
  | { kind: 'champion'; team: Team; final: SeasonMatch | null; opponent: Team | null; score: string | null };

/** The moment the card shows now, or null when there is nothing to say. */
export function useMoment(): Moment | null {
  const season = useSeason();
  const persona = usePersona();
  const now = useNow(30_000);
  const { tournament } = useTournament();
  const tbd = shared('common.tbd');
  const live = season.liveMatch;
  const game = useLiveGame(live);
  const side = (id: string | null): Side => { const team = season.team(id); return { team, name: team?.name ?? tbd }; };

  if (season.registrationOpen) {
    return { kind: 'registration', closes: season.registration.closes, closesAt: words(season.registration.closes, season.zone), teams: season.signedUp, mine: persona.team ?? null };
  }
  if (season.phase === 'draw') return { kind: 'draw', at: season.registration.draw, drawAt: words(season.registration.draw, season.zone), teams: season.signedUp };
  if (live) {
    return {
      kind: 'live', match: live, a: side(live.a), b: side(live.b), scoreA: live.scoreA ?? 0, scoreB: live.scoreB ?? 0, game,
      context: contextOf(season, live), watch: tournament?.twitchUrl || null, others: season.live.filter((x) => x.id !== live.id),
    };
  }
  if (season.champion) {
    const team = season.champion;
    const final = [...season.bracket].sort((x, y) => y.end - x.end).find((m) => !m.nextWinner && m.side !== 'third_place' && m.status === 'done') ?? null;
    const score = final ? (final.a === team.id ? `${final.scoreA}:${final.scoreB}` : `${final.scoreB}:${final.scoreA}`) : null;
    return { kind: 'champion', team, final, opponent: final ? season.opponent(final, team.id) : null, score };
  }
  const mine = persona.team ? season.nextOf(persona.team.id) : null;
  const m = mine?.status === 'upcoming' && mine.a && mine.b ? mine : season.nextMatch;
  if (!m) return null;
  const a = side(m.a);
  const b = side(m.b);
  const ours = !!persona.team && (m.a === persona.team.id || m.b === persona.team.id);
  return {
    kind: 'next', match: m, a, b, at: m.at === null ? null : words(m.at, season.zone), until: m.at === null ? null : untilText(m.at, now),
    context: contextOf(season, m), ours, prep: ours && a.team && b.team ? { kind: 'prep', pair: [a.team.slug, b.team.slug] } : null,
  };
}
