// Test helper: a team's matches as the captured documents have them (the score on the match, each game's
// length and winner on the game, the kills on the performances), in the shape of Mecze.

import type { TeamPage } from '@/features/teams';
import type { Data, OldCapture } from './old-capture';

/** A match of a team, theirs first: the score, and each game with its minutes, kills and winner. */
export interface PlayedMatch { match: string; score: string; games: string[] }

const idOf = (side: Data | undefined) => (side && typeof side === 'object' ? (side.id as string) : undefined);

const line = (id: string, minutes: number, kills: [number, number], won: boolean) => `${id} ${minutes} min ${kills.join(':')} ${won ? 'W' : 'L'}`;

export function capturedMatches(capture: OldCapture, teamId: string): PlayedMatch[] {
  const games = capture.docs('matches.games').filter((g) => !g.data.is_forfeit);
  const performances = capture.docs('matches.games.performances');
  return capture.docs('matches').filter((m) => m.data.status === 'completed' && [m.data.teamA?.id, m.data.teamB?.id].includes(teamId)).map((m) => {
    const [us, them] = m.data.teamA.id === teamId ? [m.data.teamA, m.data.teamB] : [m.data.teamB, m.data.teamA];
    return {
      match: m.id, score: `${us.score ?? 0}:${them.score ?? 0}`,
      games: games.filter((g) => g.path.split('/').at(-3) === m.id).map((g) => {
        const kills = (id: string) => performances.filter((p) => p.path.startsWith(`${g.path}/`) && p.data.teamId === id).reduce((sum, p) => sum + (p.data.kills as number), 0);
        return line(g.id, Math.round(g.data.duration / 60), [kills(teamId), kills(them.id)], idOf(g.data.radiant_win ? g.data.radiant_team : g.data.dire_team) === teamId);
      }).sort(),
    };
  }).sort((a, b) => (a.match < b.match ? -1 : 1));
}

export function shownMatches(page: TeamPage): PlayedMatch[] {
  return page.matches.rest.filter((m) => m.status === 'completed').map((m) => ({
    match: m.id, score: (m.score ?? [0, 0]).join(':'), games: m.games.map((g) => line(g.id, g.minutes, g.kills, g.won)).sort(),
  })).sort((a, b) => (a.match < b.match ? -1 : 1));
}

/** In how many of these matches' captured drafts the team picked first, and how many games have a draft. */
export function capturedFirstPicks(capture: OldCapture, teamId: string, matches: TeamPage['matches']['rest']): { n: number; of: number } {
  // By the match too: a game the owner moved to another match has a document under both.
  const played = new Set(matches.flatMap((m) => m.games.map((g) => `${m.id}/games/${g.id}`)));
  const first = capture.docs('matches.games').filter((g) => played.has(g.path.split('/').slice(-3).join('/'))).flatMap(({ data }) => {
    const pick = ((data.picksBans ?? []) as Data[]).filter((x) => x.is_pick).sort((a, b) => a.order - b.order)[0];
    return pick ? [idOf(pick.team === 0 ? data.radiant_team : data.dire_team) === teamId] : [];
  });
  return { n: first.filter(Boolean).length, of: first.length };
}
