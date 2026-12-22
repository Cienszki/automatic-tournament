// What the tool prints about a copy: which moment, when it really was, and what the copy holds.

import type { Plan } from './copy';
import type { MatchRow, TournamentRows } from './rows';

const when = (at: number, timeZone: string) =>
  new Intl.DateTimeFormat('pl-PL', { timeZone, dateStyle: 'medium', timeStyle: 'short' }).format(at);

/** "Stage, group: Team A 1:0 Team B" for a match of the copy. */
export function describeMatch(rows: TournamentRows, m: MatchRow): string {
  const team = (id: string | null) => rows.teams.find((t) => t.id === id)?.name ?? 'TBD';
  const stage = rows.stages.find((s) => s.id === m.stageId)?.name ?? m.stageId;
  const group = m.groupId ? rows.groups.find((g) => g.id === m.groupId)?.name : null;
  const place = [stage, group, m.code ? m.code : null].filter(Boolean).join(', ');
  return `${place}: ${team(m.teamAId)} ${m.scoreA ?? '-'}:${m.scoreB ?? '-'} ${team(m.teamBId)} (bo${m.bestOf})`;
}

export function describePlan(source: TournamentRows, plan: Plan): string[] {
  const zone = source.tournament.timeZone;
  const r = plan.rows;
  const count = (status: MatchRow['status']) => r.matches.filter((m) => m.status === status).length;
  const lines = [
    `moment: ${plan.moment.name}, really ${when(plan.moment.at, zone)} (${new Date(plan.moment.at).toISOString()}); times moved by ${Math.round(plan.delta / 60_000)} min`,
    `status ${r.tournament.status}; ${r.teams.length} of ${source.teams.length} teams, ${r.groupTeams.length ? 'drawn' : 'not drawn'}; ` +
      `${r.matches.length} of ${source.matches.length} matches (${count('completed')} played, ${count('live')} live, ${count('scheduled')} to come); ` +
      `${r.games.length} games, ${r.performances.length} player lines`,
  ];
  for (const m of r.matches.filter((x) => x.status === 'live')) {
    const played = (m.scoreA ?? 0) + (m.scoreB ?? 0);
    const live = plan.moment.live;
    lines.push(`live: ${describeMatch(r, m)}${live ? `, game ${played + 1} under way; ${live.before} other matches that day over, ${live.after} to come` : ''}`);
  }
  return lines;
}
